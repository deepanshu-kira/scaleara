// GET /api/reviews: public list of active client reviews.
export async function onRequestGet({ env }) {
  try {
    const { results } = await env.DB.prepare("SELECT quote,name,business FROM reviews WHERE active=1 ORDER BY sort, id LIMIT 12").all();
    return new Response(JSON.stringify(results), { headers: { "Content-Type": "application/json", "Cache-Control": "public, max-age=60" } });
  } catch { return new Response("[]", { status: 500, headers: { "Content-Type": "application/json" } }); }
}
