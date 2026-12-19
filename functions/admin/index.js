// /admin: leads manager (search, filter, status, notes, delete). CSV export at /admin/leads.csv.
import { esc, page, back } from "../_lib/ui.js";
const STATUS = ["new", "contacted", "won", "lost"];
const PER = 25;
const ist = (t) => { const d = new Date(String(t).replace(" ", "T") + "Z"); return isNaN(d) ? esc(t) : esc(d.toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })); };

export async function onRequestPost({ request, env }) {
  const f = await request.formData();
  const id = parseInt(f.get("id"), 10);
  const action = String(f.get("action") || "");
  let note = "";
  if (id) {
    if (action === "status" && STATUS.includes(String(f.get("status")))) {
      await env.DB.prepare("UPDATE leads SET status=?1 WHERE id=?2").bind(String(f.get("status")), id).run(); note = "Status updated";
    } else if (action === "note") {
      await env.DB.prepare("UPDATE leads SET notes=?1 WHERE id=?2").bind(String(f.get("notes") || "").slice(0, 2000), id).run(); note = "Note saved";
    } else if (action === "delete") {
      await env.DB.prepare("DELETE FROM leads WHERE id=?1").bind(id).run(); note = "Lead deleted";
    }
  }
  return back(request, f, "/admin", note);
}

export async function onRequestGet({ request, env }) {
  const u = new URL(request.url);
  const q = (u.searchParams.get("q") || "").trim().slice(0, 60);
  const st = STATUS.includes(u.searchParams.get("status")) ? u.searchParams.get("status") : "";
  const pg = Math.max(1, parseInt(u.searchParams.get("page"), 10) || 1);
  const conds = [], args = [];
  if (st) { args.push(st); conds.push(`status=?${args.length}`); }
  if (q) { args.push("%" + q.replace(/[%_]/g, "") + "%"); const n = args.length; conds.push(`(name LIKE ?${n} OR phone LIKE ?${n} OR email LIKE ?${n} OR message LIKE ?${n} OR notes LIKE ?${n})`); }
  const where = conds.length ? "WHERE " + conds.join(" AND ") : "";

  let body = "";
  try {
    const total = (await env.DB.prepare(`SELECT COUNT(*) c FROM leads ${where}`).bind(...args).first()).c;
    const { results } = await env.DB.prepare(`SELECT * FROM leads ${where} ORDER BY id DESC LIMIT ${PER} OFFSET ${(pg - 1) * PER}`).bind(...args).all();
    const counts = Object.fromEntries((await env.DB.prepare("SELECT status, COUNT(*) c FROM leads GROUP BY status").all()).results.map((r) => [r.status, r.c]));
    const day = (await env.DB.prepare("SELECT COUNT(*) c FROM leads WHERE created_at > datetime('now','-1 day')").first()).c;
    const week = (await env.DB.prepare("SELECT COUNT(*) c FROM leads WHERE created_at > datetime('now','-7 day')").first()).c;
    const all = Object.values(counts).reduce((a, b) => a + b, 0);
    const msg = u.searchParams.get("msg");
    const backTo = esc(u.pathname + u.search.replace(/[?&]msg=[^&]*/, "").replace(/^&/, "?"));

    const rows = results.map((r) => {
      const wa = String(r.phone).replace(/\D/g, "").replace(/^(\d{10})$/, "91$1");
      return `<tr><td>${ist(r.created_at)}</td><td><b>${esc(r.name)}</b><br><span class="s s-${esc(r.status)}">${esc(r.status)}</span></td>
<td><a href="tel:${esc(r.phone)}">${esc(r.phone)}</a><br><a href="https://wa.me/${esc(wa)}?text=${encodeURIComponent("Hi " + r.name + ", this is ScaleAra. Thanks for your enquiry about " + (r.service || "our services") + ".")}" target="_blank" rel="noopener">WhatsApp</a>${r.email ? `<br><span class="muted">${esc(r.email)}</span>` : ""}</td>
<td>${esc(r.service)}</td><td class="m">${esc(r.message)}</td>
<td><form method="post"><input type="hidden" name="action" value="status"><input type="hidden" name="id" value="${r.id}"><input type="hidden" name="back" value="${backTo}">
<select name="status" onchange="this.form.submit()" aria-label="Status">${STATUS.map((s) => `<option${s === r.status ? " selected" : ""}>${s}</option>`).join("")}</select></form></td>
<td><form method="post"><input type="hidden" name="action" value="note"><input type="hidden" name="id" value="${r.id}"><input type="hidden" name="back" value="${backTo}">
<textarea name="notes" rows="2" maxlength="2000" aria-label="Notes">${esc(r.notes)}</textarea><button type="submit">Save note</button></form></td>
<td><form method="post" onsubmit="return confirm('Delete this lead permanently?')"><input type="hidden" name="action" value="delete"><input type="hidden" name="id" value="${r.id}"><input type="hidden" name="back" value="${backTo}"><button class="del" type="submit">Delete</button></form></td></tr>`;
    }).join("");

    const qs = (o) => { const p = new URLSearchParams(); if (o.status ?? st) p.set("status", o.status ?? st); if (q) p.set("q", q); if (o.page > 1) p.set("page", o.page); const s = p.toString(); return "/admin" + (s ? "?" + s : ""); };
    const tabs = ["all", ...STATUS].map((s) => `<a href="${qs({ status: s === "all" ? "" : s, page: 1 })}"${(s === "all" ? !st : st === s) ? ' class="on"' : ""}>${s}${s === "all" ? "" : " (" + (counts[s] || 0) + ")"}</a>`).join("");
    const pages = Math.max(1, Math.ceil(total / PER));
    body = `<h1>Leads</h1>${msg ? `<div class="ok">${esc(msg)}</div>` : ""}
<div class="cards"><div class="card"><b>${all}</b><span>Total leads</span></div><div class="card"><b>${day}</b><span>Last 24 hours</span></div><div class="card"><b>${week}</b><span>Last 7 days</span></div>
<div class="card"><b>${counts.new || 0}</b><span>New</span></div><div class="card"><b>${counts.won || 0}</b><span>Won</span></div></div>
<div class="bar">${tabs}<form method="get" class="row" style="margin-left:auto"><input type="hidden" name="status" value="${esc(st)}"><input name="q" value="${esc(q)}" placeholder="Search name, phone, message" aria-label="Search"><button type="submit">Search</button><a href="/admin/leads.csv">Download CSV</a></form></div>
<div class="w"><table><tr><th>Date (IST)</th><th>Name</th><th>Contact</th><th>Service</th><th>Message</th><th>Status</th><th>Notes</th><th></th></tr>${rows || '<tr><td colspan="8" class="muted">No leads found.</td></tr>'}</table></div>
<div class="bar" style="margin-top:16px">${pg > 1 ? `<a href="${qs({ page: pg - 1 })}">Previous</a>` : ""}<span class="muted">Page ${pg} of ${pages}</span>${pg < pages ? `<a href="${qs({ page: pg + 1 })}">Next</a>` : ""}</div>`;
  } catch (e) {
    body = `<h1>Leads</h1><div class="err">Database is missing a table or column. Run <code>npm run db:admin</code> once, then reload. (${esc(e.message)})</div>`;
  }
  return page("Leads", "leads", body);
}
