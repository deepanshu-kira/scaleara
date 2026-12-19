// GET /api/site: plans, work, reviews and contact settings in one cached call (replaces 4 separate requests on page load).
import { getSettings, SOCIALS } from "../_lib/settings.js";
export async function onRequestGet({ request, env, waitUntil }) {
  const key = new Request(new URL("/api/site", request.url).toString());
  const hit = await caches.default.match(key);
  if (hit) return hit;
  const all = (sql) => env.DB.prepare(sql).all().then((r) => r.results).catch(() => []);
  const [plans, work, reviews, s] = await Promise.all([
    all("SELECT name,price,period,tagline,sites,features,highlight,cta FROM plans WHERE active=1 ORDER BY sort, id"),
    all("SELECT title,category,description,url,media_id FROM work WHERE active=1 ORDER BY sort, id"),
    all("SELECT quote,name,business FROM reviews WHERE active=1 ORDER BY sort, id LIMIT 12"),
    getSettings(env),
  ]);
  const out = {
    plans: plans.map((p) => ({ ...p, highlight: !!p.highlight, features: String(p.features || "").split("\n").filter(Boolean) })),
    work: work.map((w) => ({ title: w.title, category: w.category, description: w.description, url: w.url, image: w.media_id ? `/media/${w.media_id}` : "" })),
    reviews,
    settings: { email: s.email, whatsapp: s.whatsapp, waMessage: s.wa_message, waFloat: s.wa_float === "1", socials: SOCIALS.filter((x) => s[x[0]]).map((x) => ({ key: x[0], label: x[1], url: s[x[0]] })) },
    turnstile: env.TURNSTILE_SITEKEY || "",
  };
  const res = new Response(JSON.stringify(out), { headers: { "Content-Type": "application/json", "Cache-Control": "public, max-age=60" } });
  waitUntil(caches.default.put(key, res.clone()));
  return res;
}
