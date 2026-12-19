// GET /api/work: public list of active "Selected work" cards.
export async function onRequestGet({ env }) {
  try {
    const { results } = await env.DB.prepare("SELECT id,title,category,description,url,media_id FROM work WHERE active=1 ORDER BY sort, id").all();
    const list = results.map((w) => ({ title: w.title, category: w.category, description: w.description, url: w.url, image: w.media_id ? `/media/${w.media_id}` : "" }));
    return new Response(JSON.stringify(list), { headers: { "Content-Type": "application/json", "Cache-Control": "public, max-age=60" } });
  } catch {
    return new Response("[]", { status: 500, headers: { "Content-Type": "application/json" } });
  }
}
