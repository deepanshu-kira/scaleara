// /admin/reviews: approve customer reviews, add your own, edit, hide and delete.
import { esc, page, back } from "../_lib/ui.js";
const clean = (v, n) => String(v ?? "").trim().slice(0, n);

export async function onRequestPost({ request, env }) {
  const f = await request.formData(), action = String(f.get("action") || ""), id = parseInt(f.get("id"), 10);
  let note = "";
  try {
    if (action === "delete" && id) { await env.DB.prepare("DELETE FROM reviews WHERE id=?1").bind(id).run(); note = "Review deleted"; }
    else if (action === "approve" && id) { await env.DB.prepare("UPDATE reviews SET active=1, pending=0 WHERE id=?1").bind(id).run(); note = "Review approved and live on the website"; }
    else if (action === "save" || action === "create") {
      const rating = Math.min(5, Math.max(1, parseInt(f.get("rating"), 10) || 5));
      const v = [clean(f.get("quote"), 400), clean(f.get("name"), 60), clean(f.get("business"), 80), parseInt(f.get("sort"), 10) || 0, f.get("active") ? 1 : 0, rating];
      if (!v[0] || !v[1]) return back(request, f, "/admin/reviews", "Review text and client name are required");
      if (action === "create") { await env.DB.prepare("INSERT INTO reviews (quote,name,business,sort,active,rating,created_at) VALUES (?1,?2,?3,?4,?5,?6,datetime('now'))").bind(...v).run(); note = "Review added"; }
      else if (id) { await env.DB.prepare("UPDATE reviews SET quote=?1,name=?2,business=?3,sort=?4,active=?5,rating=?6, pending=CASE WHEN ?5=1 THEN 0 ELSE pending END WHERE id=?7").bind(...v, id).run(); note = "Review saved"; }
    }
  } catch (e) { note = "Could not save. If this is an older database, run npm run db:columns once. (" + e.message + ")"; }
  return back(request, f, "/admin/reviews", note);
}

const fields = (r) => `<div class="g"><div class="f"><label>What the client said</label><textarea name="quote" rows="3" maxlength="400" required>${esc(r.quote)}</textarea></div>
<div><label>Client name</label><input name="name" value="${esc(r.name)}" maxlength="60" required></div>
<div><label>Business (optional)</label><input name="business" value="${esc(r.business)}" maxlength="80"></div>
<div><label>Stars</label><select name="rating">${[5, 4, 3, 2, 1].map((n) => `<option value="${n}"${Number(r.rating || 5) === n ? " selected" : ""}>${n} star${n > 1 ? "s" : ""}</option>`).join("")}</select></div>
<div><label>Order (1 = first)</label><input name="sort" inputmode="numeric" value="${esc(r.sort)}"></div></div>
<label style="margin:0"><input type="checkbox" name="active"${r.active ? " checked" : ""}> Show on website</label>`;

export async function onRequestGet({ request, env }) {
  const msg = new URL(request.url).searchParams.get("msg");
  let body;
  try {
    let results;
    try { results = (await env.DB.prepare("SELECT * FROM reviews ORDER BY pending DESC, sort, id").all()).results; }
    catch { results = (await env.DB.prepare("SELECT * FROM reviews ORDER BY sort, id").all()).results; }
    const pend = results.filter((r) => r.pending).length;
    const list = results.map((r) => `<form method="post" class="pl${r.active ? "" : " off"}"><input type="hidden" name="id" value="${r.id}"><input type="hidden" name="back" value="/admin/reviews">
${r.pending ? `<p style="margin:0 0 12px"><span class="s s-new">Waiting for approval</span> <span class="muted">sent by a visitor${r.created_at ? " on " + esc(r.created_at) + " UTC" : ""}</span></p>` : ""}${fields(r)}
<div class="row" style="margin-top:14px">${r.pending ? '<button class="pri" name="action" value="approve">Approve and show</button>' : ""}<button class="${r.pending ? "" : "pri"}" name="action" value="save">Save</button><button class="del" name="action" value="delete" onclick="return confirm('Delete this review?')">Delete</button></div></form>`).join("");
    body = `<h1>Reviews${pend ? ` <span class="s s-new" style="font-size:14px;vertical-align:middle">${pend} waiting</span>` : ""}</h1><p class="muted">Visitors can send a review from the website. It stays hidden until you press "Approve and show". Use only real reviews. With no active reviews, the review cards stay hidden on the website.</p>${msg ? `<div class="ok">${esc(msg)}</div>` : ""}${list || '<p class="muted">No reviews yet.</p>'}
<h2>Add a review</h2><form method="post" class="pl"><input type="hidden" name="back" value="/admin/reviews">${fields({ quote: "", name: "", business: "", sort: results.length + 1, active: 1, rating: 5 })}<div class="row" style="margin-top:14px"><button class="pri" name="action" value="create">Add review</button></div></form>`;
  } catch (e) {
    body = `<h1>Reviews</h1><div class="err">The reviews table is missing. Run <code>npm run db:reviews</code> once, then reload. (${esc(e.message)})</div>`;
  }
  return page("Reviews", "reviews", body);
}
