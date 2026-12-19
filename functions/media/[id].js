// GET /media/:id: serves an image uploaded from the admin panel.
export async function onRequestGet({ params, env }) {
  const id = parseInt(params.id, 10);
  const r = id ? await env.DB.prepare("SELECT mime, data FROM media WHERE id=?1").bind(id).first() : null;
  if (!r) return new Response("Not found", { status: 404 });
  const bin = Uint8Array.from(atob(r.data), (c) => c.charCodeAt(0));
  return new Response(bin, { headers: { "Content-Type": r.mime, "Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff" } });
}
