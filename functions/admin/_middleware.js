// Password protects everything under /admin (HTTP Basic auth, password = ADMIN_PASSWORD secret).
function same(a, b) {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}
export async function onRequest({ request, env, next }) {
  if (!env.ADMIN_PASSWORD) return new Response("Set the ADMIN_PASSWORD secret first.", { status: 503 });
  let pass = "";
  try { pass = atob((request.headers.get("Authorization") || "").slice(6)).split(":").slice(1).join(":"); } catch {}
  if (!pass || !same(pass, env.ADMIN_PASSWORD)) {
    return new Response("Login required", { status: 401, headers: { "WWW-Authenticate": 'Basic realm="Scaleara Admin"' } });
  }
  return next();
}
