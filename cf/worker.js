// Keeps GitHub Pages behavior on Cloudflare:
// /page.html and /page both return 200 (no redirect), so existing .html links,
// canonical tags and the sitemap keep working. Everything else is served as-is.
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;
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
