// Keeps GitHub Pages behavior on Cloudflare:
// /page.html and /page both return 200 (no redirect), so existing .html links,
// canonical tags and the sitemap keep working. Everything else is served as-is.
// Merged 2026-12: the 16 per-bank CSV->QBO posts now live in one guide per language.
const MOVED = {
  "/blog/american-express-csv-to-qbo-korean": "/blog/bank-csv-to-qbo-korean-guide#amex",
  "/blog/american-express-csv-to-qbo-quickbooks-desktop": "/blog/bank-csv-to-qbo-quickbooks-desktop-guide#amex",
  "/blog/bank-of-america-csv-to-qbo-korean": "/blog/bank-csv-to-qbo-korean-guide#bank-of-america",
  "/blog/bank-of-america-csv-to-qbo-quickbooks-desktop": "/blog/bank-csv-to-qbo-quickbooks-desktop-guide#bank-of-america",
  "/blog/capital-one-csv-to-qbo-korean": "/blog/bank-csv-to-qbo-korean-guide#capital-one",
  "/blog/capital-one-csv-to-qbo-quickbooks-desktop": "/blog/bank-csv-to-qbo-quickbooks-desktop-guide#capital-one",
  "/blog/chase-csv-to-qbo-korean": "/blog/bank-csv-to-qbo-korean-guide#chase",
  "/blog/chase-csv-to-qbo-quickbooks-desktop": "/blog/bank-csv-to-qbo-quickbooks-desktop-guide#chase",
  "/blog/citi-csv-to-qbo-korean": "/blog/bank-csv-to-qbo-korean-guide#citi",
  "/blog/citi-csv-to-qbo-quickbooks-desktop": "/blog/bank-csv-to-qbo-quickbooks-desktop-guide#citi",
  "/blog/discover-csv-to-qbo-korean": "/blog/bank-csv-to-qbo-korean-guide#discover",
  "/blog/discover-csv-to-qbo-quickbooks-desktop": "/blog/bank-csv-to-qbo-quickbooks-desktop-guide#discover",
  "/blog/us-bank-csv-to-qbo-korean": "/blog/bank-csv-to-qbo-korean-guide#us-bank",
  "/blog/us-bank-csv-to-qbo-quickbooks-desktop": "/blog/bank-csv-to-qbo-quickbooks-desktop-guide#us-bank",
  "/blog/wells-fargo-csv-to-qbo-korean": "/blog/bank-csv-to-qbo-korean-guide#wells-fargo",
  "/blog/wells-fargo-csv-to-qbo-quickbooks-desktop": "/blog/bank-csv-to-qbo-quickbooks-desktop-guide#wells-fargo"
};

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;
    const moved = MOVED[path.replace(/\.html$/, "")];
    if (moved) {
      const [p, hash] = moved.split("#");
      return Response.redirect(url.origin + p + ".html" + (hash ? "#" + hash : ""), 301);
    }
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
