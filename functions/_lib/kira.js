// Shared-secret check for the endpoints KIRA (the Instagram bot) calls. Needs the KIRA_KEY secret (20+ characters); without it these endpoints do not exist (404).
const enc = new TextEncoder();
async function mac(k, m) { const key = await crypto.subtle.importKey("raw", enc.encode(k), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]); return new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(m))); }
export async function kiraAuth(request, env) {
  if (!env.KIRA_KEY || env.KIRA_KEY.length < 20) return new Response("not found", { status: 404 });
  const h = request.headers.get("Authorization") || "", tok = h.startsWith("Bearer ") ? h.slice(7) : "";
  const a = await mac("cmp", tok), b = await mac("cmp", env.KIRA_KEY);
  let r = 0; for (let i = 0; i < a.length; i++) r |= a[i] ^ b[i];
  return r === 0 ? null : new Response("forbidden", { status: 403 });
}
export const kjson = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
