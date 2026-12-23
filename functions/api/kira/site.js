// GET /api/kira/site (Bearer KIRA_KEY): what is live on the website right now, in one small JSON. KIRA turns it into reel ideas.
// Only public facts: plans and prices, sale, approved reviews, work titles, this week's draw. No customer data.
import { kiraAuth, kjson } from "../../_lib/kira.js";
import { currentDraw, fromSql, getLd } from "../../_lib/luckydraw.js";

export async function onRequestGet({ request, env }) {
  const bad = await kiraAuth(request, env); if (bad) return bad;
  const all = (sql) => env.DB.prepare(sql).all().then((r) => r.results).catch(() => []);
  const [plans, reviews, work, last] = await Promise.all([
    all("SELECT name,price,mrp,period,tagline,extra FROM plans WHERE active=1 ORDER BY sort,id"),
    all("SELECT quote,name,business,rating FROM reviews WHERE active=1 ORDER BY sort,id"),
    all("SELECT title,category FROM work WHERE active=1 ORDER BY sort,id"),
    all("SELECT week,winner_name,winner_biz,prize,drawn_at FROM draws WHERE status='drawn' AND public=1 ORDER BY closes_at DESC LIMIT 1"),
  ]);
  let draw = null;
  try {
    const ld = await getLd(env), d = await currentDraw(env);
    const n = (await env.DB.prepare("SELECT COUNT(*) c FROM draw_entries WHERE draw_id=?1 AND status IN ('valid','winner')").bind(d.id).first()).c;
    draw = { on: ld.ld_on === "1", week: d.week, prize: d.prize, closesAt: fromSql(d.closes_at), entries: n, reel: d.post_url || ld.ld_reel_url || "", lastWinner: last[0] ? { week: last[0].week, name: last[0].winner_name, biz: last[0].winner_biz, at: fromSql(last[0].drawn_at) } : null };
  } catch { /* lucky draw tables not created yet */ }
  const sale = plans.some((p) => p.mrp > p.price);
  return kjson({
    at: Date.now(), site: "https://scaleara.in", sale: { active: sale, off: sale ? Math.round((1 - plans.filter((p) => p.mrp > p.price).reduce((a, p) => a + p.price, 0) / plans.filter((p) => p.mrp > p.price).reduce((a, p) => a + p.mrp, 0)) * 100) : 0 },
    plans: plans.map((p) => ({ name: p.name, price: p.price, mrp: p.mrp > p.price ? p.mrp : 0, period: p.period, extra: p.extra || "" })),
    reviews: { count: reviews.length, latest: reviews.slice(-2).map((r) => ({ quote: String(r.quote).slice(0, 200), name: r.name, business: r.business, rating: r.rating })) },
    work: work.map((w) => w.title), draw,
  });
}
