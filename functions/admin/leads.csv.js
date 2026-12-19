const cell = (v) => {
  let t = String(v ?? "");
  if (/^[=+\-@\t\r]/.test(t)) t = "'" + t; // stop spreadsheet formula injection
  return `"${t.replace(/"/g, '""')}"`;
};
export async function onRequestGet({ env }) {
  const { results } = await env.DB.prepare("SELECT * FROM leads ORDER BY id DESC").all();
  const cols = ["id", "created_at", "name", "phone", "email", "service", "message", "source", "status", "notes"];
  const csv = [cols.join(","), ...results.map((r) => cols.map((c) => cell(r[c])).join(","))].join("\n");
  return new Response("\ufeff" + csv, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="scaleara-leads.csv"' } });
}
