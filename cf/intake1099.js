// 1099 e-file intake for taxnpaypro.com
// The browser encrypts every submission with BIZLEX's public key before sending it.
// This Worker only ever stores ciphertext plus a short, non-sensitive label
// (company name, form type, number of forms). Only the admin page, after the
// owner types the passphrase, can decrypt. SSNs/EINs never reach the server in clear text.
//
// Bindings (wrangler.jsonc): INTAKE (KV), EMAIL (send_email, optional)
// Vars: NOTIFY_TO, NOTIFY_FROM, INTAKE_TTL_DAYS   Secret: SETUP_CODE (one-time key registration)

const MAX_BODY = 2 * 1024 * 1024;
const SUBMIT_PER_HOUR = 20;
const FAIL_LIMIT = 10;

const json = (obj, status = 200) =>
  new Response(JSON.stringify(obj), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex" },
  });

async function sha256hex(s) {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
function safeEqual(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}
const ip = (req) => req.headers.get("cf-connecting-ip") || "0.0.0.0";
const isB64 = (s, max) => typeof s === "string" && s.length > 0 && s.length <= max && /^[A-Za-z0-9+/=]+$/.test(s);
const clip = (s, n) => String(s == null ? "" : s).replace(/[\u0000-\u001f<>]/g, "").trim().slice(0, n);

async function bumpCounter(env, key, ttl) {
  const n = Number((await env.INTAKE.get(key)) || 0) + 1;
  await env.INTAKE.put(key, String(n), { expirationTtl: ttl });
  return n;
}

async function readJson(req) {
  const len = Number(req.headers.get("content-length") || 0);
  if (len > MAX_BODY) throw new Error("too_large");
  const text = await req.text();
  if (text.length > MAX_BODY) throw new Error("too_large");
  return JSON.parse(text);
}

async function requireAdmin(req, env) {
  const fk = "fail:" + ip(req);
  if (Number((await env.INTAKE.get(fk)) || 0) >= FAIL_LIMIT) return json({ ok: false, error: "locked" }, 429);
  const cfg = await env.INTAKE.get("cfg:key", "json");
  if (!cfg) return json({ ok: false, error: "not_setup" }, 409);
  const auth = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (!auth || !safeEqual(await sha256hex(auth), cfg.authHash)) {
    await bumpCounter(env, fk, 900);
    return json({ ok: false, error: "denied" }, 401);
  }
  return cfg;
}

async function notify(env, meta, id) {
  if (!env.EMAIL || !env.NOTIFY_TO || !env.NOTIFY_FROM) return;
  const form = meta.form === "misc" ? "1099-MISC" : "1099-NEC";
  const text =
    `새 1099 e-file 요청이 접수되었습니다.\n\n` +
    `회사: ${meta.company}\n양식: ${form} ${meta.count}건\n참조번호: ${id}\n\n` +
    `관리 페이지에서 암호를 입력해 여세요: https://taxnpaypro.com/1099-admin\n` +
    `(이 메일에는 SSN·EIN이 들어 있지 않습니다)`;
  try {
    await env.EMAIL.send({
      from: { email: env.NOTIFY_FROM, name: "taxnpaypro 1099" },
      to: env.NOTIFY_TO,
      subject: `[1099 접수] ${meta.company} · ${form} ${meta.count}건`,
      text,
    });
  } catch (e) {
    console.log("notify failed", e && (e.code || e.message));
  }
}

export async function handle1099(request, env, ctx) {
  const url = new URL(request.url);
  const p = url.pathname;
  const m = request.method;
  if (!env.INTAKE) return json({ ok: false, error: "unavailable" }, 503);

  // public key for the 1099 tool
  if (p === "/api/1099/key" && m === "GET") {
    const cfg = await env.INTAKE.get("cfg:key", "json");
    if (!cfg) return json({ ok: false, error: "not_setup" }, 404);
    return json({ ok: true, kid: cfg.kid, pub: cfg.pub });
  }

  // customer submission (ciphertext only)
  if (p === "/api/1099/submit" && m === "POST") {
    const rk = "rate:" + ip(request) + ":" + new Date().toISOString().slice(0, 13);
    if ((await bumpCounter(env, rk, 3700)) > SUBMIT_PER_HOUR) return json({ ok: false, error: "rate_limited" }, 429);
    let b;
    try { b = await readJson(request); } catch (e) { return json({ ok: false, error: e.message === "too_large" ? "too_large" : "bad_request" }, 400); }
    const cfg = await env.INTAKE.get("cfg:key", "json");
    const s = b && b.sealed;
    if (!cfg || !s || s.kid !== cfg.kid || !isB64(s.wk, 2048) || !isB64(s.iv, 64) || !isB64(s.ct, MAX_BODY)) return json({ ok: false, error: "bad_request" }, 400);
    const meta = {
      company: clip(b.meta && b.meta.company, 80) || "(이름 없음)",
      form: b.meta && b.meta.form === "misc" ? "misc" : "nec",
      count: Math.max(0, Math.min(5000, parseInt(b.meta && b.meta.count, 10) || 0)),
      at: new Date().toISOString(),
    };
    const id = meta.at.replace(/[-:T]/g, "").slice(0, 14) + "-" + crypto.randomUUID().slice(0, 8);
    const ttl = Math.max(1, Number(env.INTAKE_TTL_DAYS || 60)) * 86400;
    await env.INTAKE.put("sub:" + id, JSON.stringify({ v: 1, sealed: { v: s.v || 1, kid: s.kid, wk: s.wk, iv: s.iv, ct: s.ct } }), { expirationTtl: ttl, metadata: meta });
    ctx.waitUntil(notify(env, meta, id));
    return json({ ok: true, ref: id });
  }

  // ---- admin ----
  if (p === "/api/1099/admin/salt" && m === "GET") {
    const cfg = await env.INTAKE.get("cfg:key", "json");
    return json(cfg ? { ok: true, setup: true, salt: cfg.salt, kid: cfg.kid } : { ok: true, setup: false });
  }

  // one-time key registration, guarded by the SETUP_CODE secret
  if (p === "/api/1099/admin/setup" && m === "POST") {
    const fk = "fail:" + ip(request);
    if (Number((await env.INTAKE.get(fk)) || 0) >= FAIL_LIMIT) return json({ ok: false, error: "locked" }, 429);
    if (await env.INTAKE.get("cfg:key")) return json({ ok: false, error: "already_setup" }, 409);
    let b;
    try { b = await readJson(request); } catch { return json({ ok: false, error: "bad_request" }, 400); }
    if (!env.SETUP_CODE || !safeEqual(String(b.setupCode || ""), env.SETUP_CODE)) {
      await bumpCounter(env, fk, 900);
      return json({ ok: false, error: "denied" }, 401);
    }
    const ok = b.pub && b.pub.kty === "RSA" && isB64(b.salt, 64) && b.priv && isB64(b.priv.iv, 64) && isB64(b.priv.ct, 8192) && isB64(b.auth, 128) && /^[0-9a-f]{16}$/.test(b.kid || "");
    if (!ok) return json({ ok: false, error: "bad_request" }, 400);
    const pub = { kty: "RSA", n: b.pub.n, e: b.pub.e, alg: "RSA-OAEP-256", ext: true, key_ops: ["encrypt"] };
    await env.INTAKE.put("cfg:key", JSON.stringify({ kid: b.kid, pub, salt: b.salt, priv: b.priv, authHash: await sha256hex(b.auth), created: new Date().toISOString() }));
    return json({ ok: true, kid: b.kid });
  }

  if (p.startsWith("/api/1099/admin/")) {
    const cfg = await requireAdmin(request, env);
    if (cfg instanceof Response) return cfg;
    if (p === "/api/1099/admin/unlock" && m === "POST") return json({ ok: true, priv: cfg.priv, kid: cfg.kid });
    if (p === "/api/1099/admin/list" && m === "GET") {
      const out = [];
      let cursor;
      do {
        const r = await env.INTAKE.list({ prefix: "sub:", cursor });
        for (const k of r.keys) out.push({ id: k.name.slice(4), meta: k.metadata || {}, expires: k.expiration || null });
        cursor = r.list_complete ? null : r.cursor;
      } while (cursor);
      out.sort((a, b) => (a.id < b.id ? 1 : -1));
      return json({ ok: true, items: out });
    }
    if (p === "/api/1099/admin/item" && m === "GET") {
      const id = url.searchParams.get("id") || "";
      if (!/^[0-9]{14}-[0-9a-f]{8}$/.test(id)) return json({ ok: false, error: "bad_request" }, 400);
      const v = await env.INTAKE.get("sub:" + id, "json");
      return v ? json({ ok: true, item: v }) : json({ ok: false, error: "not_found" }, 404);
    }
    if (p === "/api/1099/admin/delete" && m === "POST") {
      let b;
      try { b = await readJson(request); } catch { return json({ ok: false, error: "bad_request" }, 400); }
      if (!/^[0-9]{14}-[0-9a-f]{8}$/.test(b.id || "")) return json({ ok: false, error: "bad_request" }, 400);
      await env.INTAKE.delete("sub:" + b.id);
      return json({ ok: true });
    }
  }
  return json({ ok: false, error: "not_found" }, 404);
}
