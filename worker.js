// html_handling is "none" (see wrangler.jsonc) so the .html addresses never redirect: the app opens
// /auth-callback.html and /privacy.html directly. This adds the friendly addresses and the 404 page.
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    // Set the path on a copy: resolving "//evil.example" as a relative address would change the host.
    const get = (path) => {
      const to = new URL(url);
      to.pathname = path;
      return env.ASSETS.fetch(new Request(to, request));
    };
    const path = url.pathname;
    // Built on our own origin, so a path like //evil.example cannot redirect off the site.
    const redirect = (to) => {
      const dest = new URL(url.origin);
      dest.pathname = to.replace(/^\/+/, "/");
      dest.search = url.search;
      return Response.redirect(dest.toString(), 301);
    };

    if (path.endsWith("/")) {
      const index = await get(path + "index.html");
      if (index.status !== 404) return index;
    } else {
      const asset = await env.ASSETS.fetch(request);
      if (asset.status !== 404) return path.endsWith("/index.html") ? redirect(path.slice(0, -10)) : asset;
      if (!path.split("/").pop().includes(".")) {
        for (const target of [path + ".html", path + "/index.html"]) {
          if ((await get(target)).status !== 404) {
            return redirect(target.replace(/\/index\.html$/, "/"));
          }
        }
      }
    }
    const file = path.split("/").pop();
    if (file.includes(".") && !file.endsWith(".html")) {
      return new Response("Not found", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8" } });
    }
    const missing = await env.ASSETS.fetch(new Request(new URL("/404.html", url)));
    return new Response(request.method === "HEAD" ? null : missing.body, {
      status: 404,
      headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-cache" },
    });
  },
};
