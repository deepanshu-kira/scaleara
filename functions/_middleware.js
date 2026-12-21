// Security headers for every Function response (admin pages, APIs, media). Static pages get theirs from public/_headers.
// One address per page: www, the pages.dev address and /index.html all 301 to the main domain, so Google
// sees a single URL for every page. Set SITE_URL (and PAGES_HOST) as Pages variables if you use another domain.
export async function onRequest({ request, env, next }) {
  const url = new URL(request.url), canon = new URL(env.SITE_URL || "https://scaleara.in");
  const dup = url.hostname === "www." + canon.hostname || url.hostname === (env.PAGES_HOST || "scaleara.pages.dev");
  if (/^(GET|HEAD)$/.test(request.method) && (dup || (url.hostname === canon.hostname && /^\/index(\.html)?$/.test(url.pathname)))) {
    const path = /^\/index(\.html)?$/.test(url.pathname) ? "/" : url.pathname;
    return Response.redirect(canon.origin + path + url.search, 301);
  }
  const res = await next();
  const h = new Headers(res.headers);
  h.set("X-Content-Type-Options", "nosniff");
  if (url.hostname.endsWith(".pages.dev")) h.set("X-Robots-Tag", "noindex"); // preview deployments stay out of Google
  h.set("Referrer-Policy", "strict-origin-when-cross-origin");
  h.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  if (!h.has("Content-Security-Policy")) h.set("Content-Security-Policy", "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'unsafe-inline'; img-src 'self' data:; form-action 'self'; frame-ancestors 'none'; base-uri 'self'");
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers: h });
}
