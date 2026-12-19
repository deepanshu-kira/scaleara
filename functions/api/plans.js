// GET /api/plans: public list of active plans (used by the pricing section).
export async function onRequestGet({ env }) {
  try {
    const { results } = await env.DB.prepare("SELECT name,price,period,tagline,sites,features,highlight,cta FROM plans WHERE active=1 ORDER BY sort, id").all();
    const list = results.map((p) => ({ ...p, highlight: !!p.highlight, features: String(p.features || "").split("\n").filter(Boolean) }));
    return new Response(JSON.stringify(list), { headers: { "Content-Type": "application/json", "Cache-Control": "public, max-age=60" } });
  } catch {
    return new Response("[]", { status: 500, headers: { "Content-Type": "application/json" } });
  }
}
