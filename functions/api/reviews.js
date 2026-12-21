// GET /api/reviews: public list of approved reviews.
// POST /api/reviews: a customer submits a review. It is saved as "pending" and only shows on the site after you approve it in /admin/reviews.
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "Content-Type": "application/json" } });
const sha = async (t) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)))].map((b) => b.toString(16).padStart(2, "0")).join("").slice(0, 32);

export async function onRequestGet({ env }) {
  const q = (cols) => env.DB.prepare(`SELECT quote,name,business${cols} FROM reviews WHERE active=1 ORDER BY sort, id LIMIT 12`).all();
  try {
    let r; try { r = await q(",rating"); } catch { r = await q(""); }
    return new Response(JSON.stringify(r.results), { headers: { "Content-Type": "application/json", "Cache-Control": "public, max-age=60" } });
  } catch { return new Response("[]", { status: 500, headers: { "Content-Type": "application/json" } }); }
}

export async function onRequestPost({ request, env }) {
  const origin = request.headers.get("Origin");
  if (origin && new URL(origin).host !== new URL(request.url).host) return json({ error: "Not allowed" }, 403);
  let d;
  try { d = await request.json(); } catch { return json({ error: "Invalid request" }, 400); }
  if (d.hp_extra) return json({ ok: true }); // honeypot
  if (env.TURNSTILE_SECRET && env.TURNSTILE_SITEKEY) {
    const token = String(d["cf-turnstile-response"] || d.token || "");
    if (!token) return json({ error: "Please wait for the spam check to finish, then press Submit again" }, 400);
    const v = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body: new URLSearchParams({ secret: env.TURNSTILE_SECRET, response: token, remoteip: request.headers.get("CF-Connecting-IP") || "" }) }).then((r) => r.json()).catch(() => ({}));
    if (!v.success) return json({ error: "Please complete the spam check" }, 400);
  }
  const name = String(d.name || "").trim().slice(0, 60);
  const business = String(d.business || "").trim().slice(0, 80);
  const quote = String(d.quote || "").trim().slice(0, 400);
  const rating = Math.min(5, Math.max(1, parseInt(d.rating, 10) || 5));
  if (!name) return json({ error: "Please enter your name" }, 400);
  if (quote.length < 10) return json({ error: "Please write at least a short sentence about your experience" }, 400);
  if (/https?:\/\/|www\./i.test(quote)) return json({ error: "Please do not add links in your review" }, 400);
  if (!env.DB) return json({ error: "Database not connected" }, 500);
  const ipHash = await sha((request.headers.get("CF-Connecting-IP") || "unknown") + (env.HASH_SALT || "scaleara"));
  try {
    const recent = await env.DB.prepare("SELECT COUNT(*) AS c FROM reviews WHERE ip_hash=?1 AND created_at > datetime('now','-1 day')").bind(ipHash).first();
    if (recent && recent.c >= 2) return json({ error: "You have already sent reviews today. Please try again tomorrow" }, 429);
    const last = await env.DB.prepare("SELECT COALESCE(MAX(sort),0) m FROM reviews").first();
    await env.DB.prepare("INSERT INTO reviews (quote,name,business,sort,active,rating,pending,ip_hash,created_at) VALUES (?1,?2,?3,?4,0,?5,1,?6,datetime('now'))")
      .bind(quote, name, business, ((last && last.m) || 0) + 1, rating, ipHash).run();
  } catch (e) { return json({ error: "Could not save your review right now" }, 500); }
  return json({ ok: true });
}

export const onRequest = () => json({ error: "Method not allowed" }, 405);
