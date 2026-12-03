// Keeps GitHub Pages behavior on Cloudflare:
// /page.html and /page both return 200 (no redirect), so existing .html links,
// canonical tags and the sitemap keep working. Everything else is served as-is.
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;
    // Data file used by the homepage script: keep it out of search results.
    if (path === "/site.json") {
      const r = await env.ASSETS.fetch(request);
      const h = new Headers(r.headers);
      h.set("X-Robots-Tag", "noindex");
      return new Response(r.body, { status: r.status, statusText: r.statusText, headers: h });
    }
    if (path.endsWith(".html")) {
      const target = new URL(url);
      target.pathname = path.endsWith("/index.html")
        ? path.slice(0, -"index.html".length)
        : path.slice(0, -".html".length);
      const res = await env.ASSETS.fetch(new Request(target, request));
      if (res.status >= 300 && res.status < 400) return env.ASSETS.fetch(request);
      return res;
    }
    return env.ASSETS.fetch(request);
  },
};
