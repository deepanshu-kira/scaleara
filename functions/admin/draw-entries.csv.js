const cell = (v) => { let t = String(v ?? ""); if (/^[=+\-@\t\r]/.test(t)) t = "'" + t; return `"${t.replace(/"/g, '""')}"`; };
export async function onRequestGet({ request, env }) {
  const id = parseInt(new URL(request.url).searchParams.get("draw"), 10);
  const sql = "SELECT e.*, d.week FROM draw_entries e JOIN draws d ON d.id=e.draw_id" + (id ? " WHERE e.draw_id=?1" : "") + " ORDER BY e.id DESC";
  const { results } = await (id ? env.DB.prepare(sql).bind(id) : env.DB.prepare(sql)).all();
  const cols = ["id", "week", "created_at", "name", "phone", "email", "ig_handle", "business", "city", "need", "details", "followed", "liked", "commented", "comment_ok", "comment_manual", "status", "notes"];
  return new Response("\ufeff" + [cols.join(","), ...results.map((r) => cols.map((c) => cell(r[c])).join(","))].join("\n"), { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="scaleara-lucky-draw-entries.csv"' } });
}
