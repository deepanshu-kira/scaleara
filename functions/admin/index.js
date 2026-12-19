// /admin: lead dashboard with status updates. /admin/leads.csv: export.
const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const STATUS = ["new", "contacted", "won", "lost"];

export async function onRequestPost({ request, env }) {
  const o = request.headers.get("Origin");
  if (!o || new URL(o).host !== new URL(request.url).host) return new Response("Forbidden", { status: 403 });
  const f = await request.formData();
  const id = parseInt(f.get("id"), 10), status = String(f.get("status"));
  if (id && STATUS.includes(status)) await env.DB.prepare("UPDATE leads SET status=?1 WHERE id=?2").bind(status, id).run();
  return Response.redirect(new URL("/admin", request.url).toString(), 303);
}

export async function onRequestGet({ request, env }) {
  const q = new URL(request.url).searchParams.get("status");
  const where = STATUS.includes(q) ? "WHERE status = ?1" : "";
  const st = env.DB.prepare(`SELECT * FROM leads ${where} ORDER BY id DESC LIMIT 300`);
  const { results } = await (where ? st.bind(q) : st).all();
  const counts = Object.fromEntries((await env.DB.prepare("SELECT status, COUNT(*) c FROM leads GROUP BY status").all()).results.map((r) => [r.status, r.c]));

  const rows = results.map((r) => `<tr>
    <td>${esc(r.created_at)}</td><td><b>${esc(r.name)}</b></td>
    <td><a href="tel:${esc(r.phone)}">${esc(r.phone)}</a><br><a href="https://wa.me/${esc(r.phone.replace(/\D/g, "").replace(/^(\d{10})$/, "91$1"))}">WhatsApp</a></td>
    <td>${esc(r.email)}</td><td>${esc(r.service)}</td><td class="m">${esc(r.message)}</td>
    <td><form method="post"><input type="hidden" name="id" value="${r.id}"><select name="status" onchange="this.form.submit()">
      ${STATUS.map((s) => `<option${s === r.status ? " selected" : ""}>${s}</option>`).join("")}</select></form></td></tr>`).join("");

  const tabs = ["all", ...STATUS].map((s) => `<a href="/admin${s === "all" ? "" : "?status=" + s}">${s} ${s === "all" ? "" : "(" + (counts[s] || 0) + ")"}</a>`).join(" ");
  return new Response(`<!DOCTYPE html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Leads – Scaleara</title>
<style>body{background:#0d0b0a;color:#f1ebe3;font:15px/1.5 Arial,sans-serif;margin:0;padding:24px}a{color:#ff5a2c}table{border-collapse:collapse;width:100%}td,th{border-bottom:1px solid #2a2521;padding:10px;text-align:left;vertical-align:top}.m{max-width:320px;color:#b9b0a6}select{background:#171412;color:#f1ebe3;border:1px solid #2a2521;padding:6px}.t{display:flex;gap:16px;margin:12px 0 20px;flex-wrap:wrap}.w{overflow-x:auto}</style>
<h1>Leads</h1><div class="t">${tabs} <a href="/admin/leads.csv">Download CSV</a></div>
<div class="w"><table><tr><th>Date (UTC)</th><th>Name</th><th>Phone</th><th>Email</th><th>Service</th><th>Message</th><th>Status</th></tr>${rows || '<tr><td colspan="7">No leads yet.</td></tr>'}</table></div>`,
    { headers: { "Content-Type": "text/html; charset=utf-8" } });
}
