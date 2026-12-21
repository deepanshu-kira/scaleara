// /admin/plans: add, edit, hide, reorder and delete the pricing plans shown on the website.
import { esc, page, back } from "../_lib/ui.js";

const clean = (v, n) => String(v ?? "").trim().slice(0, n);
function read(f) {
  const features = String(f.get("features") || "").split(/\r?\n/).map((l) => l.trim().slice(0, 100)).filter(Boolean).slice(0, 12).join("\n");
  const price = Math.min(10000000, Math.max(0, parseInt(String(f.get("price")).replace(/\D/g, ""), 10) || 0));
  return {
    name: clean(f.get("name"), 40), price, period: clean(f.get("period"), 30) || "one-time", tagline: clean(f.get("tagline"), 160),
    sites: clean(f.get("sites"), 60), features, highlight: f.get("highlight") ? 1 : 0, cta: clean(f.get("cta"), 30) || "Get a quote",
    sort: parseInt(f.get("sort"), 10) || 0, active: f.get("active") ? 1 : 0,
    mrp: Math.min(10000000, Math.max(0, parseInt(String(f.get("mrp") || "").replace(/\D/g, ""), 10) || 0)), extra: clean(f.get("extra"), 140),
  };
}

export async function onRequestPost({ request, env }) {
  const f = await request.formData();
  const action = String(f.get("action") || ""), id = parseInt(f.get("id"), 10);
  let note = "";
  try {
  if (action === "delete" && id) {
    await env.DB.prepare("DELETE FROM plans WHERE id=?1").bind(id).run(); note = "Plan deleted";
  } else if (action === "save" || action === "create") {
    const p = read(f);
    if (!p.name) return back(request, f, "/admin/plans", "Plan name is required");
    if (action === "create") {
      await env.DB.prepare("INSERT INTO plans (name,price,period,tagline,sites,features,highlight,cta,sort,active,mrp,extra) VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12)")
        .bind(p.name, p.price, p.period, p.tagline, p.sites, p.features, p.highlight, p.cta, p.sort, p.active, p.mrp, p.extra).run(); note = "Plan added";
    } else if (id) {
      await env.DB.prepare("UPDATE plans SET name=?1,price=?2,period=?3,tagline=?4,sites=?5,features=?6,highlight=?7,cta=?8,sort=?9,active=?10,mrp=?11,extra=?12 WHERE id=?13")
        .bind(p.name, p.price, p.period, p.tagline, p.sites, p.features, p.highlight, p.cta, p.sort, p.active, p.mrp, p.extra, id).run(); note = "Plan saved";
    }
  }
  } catch (e) { note = "Could not save. If this is an older database, run npm run db:columns once. (" + e.message + ")"; }
  return back(request, f, "/admin/plans", note);
}

const fields = (p) => `<div class="g">
<div><label>Plan name</label><input name="name" value="${esc(p.name)}" maxlength="40" required></div>
<div><label>Sale price (₹) - what the customer pays</label><input name="price" inputmode="numeric" value="${esc(p.price)}" required></div>
<div><label>Original price (₹) - shown struck out, 0 = no discount</label><input name="mrp" inputmode="numeric" value="${esc(p.mrp || 0)}"></div>
<div><label>Price label</label><input name="period" value="${esc(p.period)}" maxlength="30" placeholder="one-time"></div>
<div><label>Websites included</label><input name="sites" value="${esc(p.sites)}" maxlength="60" placeholder="Up to 3 websites"></div>
<div><label>Button text</label><input name="cta" value="${esc(p.cta)}" maxlength="30"></div>
<div><label>Order (1 = first)</label><input name="sort" inputmode="numeric" value="${esc(p.sort)}"></div>
<div class="f"><label>Short description</label><input name="tagline" value="${esc(p.tagline)}" maxlength="160" style="width:100%"></div>
<div class="f"><label>Extra line under the price (optional, e.g. a monthly charge)</label><input name="extra" value="${esc(p.extra || "")}" maxlength="140" style="width:100%"></div>
<div class="f"><label>Features (one per line)</label><textarea name="features" rows="5">${esc(p.features)}</textarea></div></div>
<div class="row"><label style="margin:0"><input type="checkbox" name="highlight"${p.highlight ? " checked" : ""}> Highlight as popular</label>
<label style="margin:0"><input type="checkbox" name="active"${p.active ? " checked" : ""}> Show on website</label></div>`;

export async function onRequestGet({ request, env }) {
  const msg = new URL(request.url).searchParams.get("msg");
  let body;
  try {
    const { results } = await env.DB.prepare("SELECT * FROM plans ORDER BY sort, id").all();
    const list = results.map((p) => `<form method="post" class="pl${p.active ? "" : " off"}"><input type="hidden" name="id" value="${p.id}"><input type="hidden" name="back" value="/admin/plans">
<h2 style="margin:0 0 12px">${esc(p.name)} <span class="muted" style="font-size:15px">₹${Number(p.price).toLocaleString("en-IN")}${p.mrp > p.price ? ` <s>₹${Number(p.mrp).toLocaleString("en-IN")}</s>` : ""}</span></h2>${fields(p)}
<div class="row" style="margin-top:14px"><button class="pri" name="action" value="save">Save plan</button><button class="del" name="action" value="delete" onclick="return confirm('Delete this plan?')">Delete</button></div></form>`).join("");
    body = `<h1>Plans &amp; pricing</h1><p class="muted">Changes appear on the website within about a minute. The New Year Sale banner shows automatically while any plan has an original price higher than its sale price; set the original price to 0 to end the sale.</p>${msg ? `<div class="ok">${esc(msg)}</div>` : ""}${list || '<p class="muted">No plans yet.</p>'}
<h2>Add a plan</h2><form method="post" class="pl"><input type="hidden" name="back" value="/admin/plans">${fields({ name: "", price: "", period: "one-time", tagline: "", sites: "", features: "", highlight: 0, cta: "Get a quote", sort: results.length + 1, active: 1, mrp: 0, extra: "" })}
<div class="row" style="margin-top:14px"><button class="pri" name="action" value="create">Add plan</button></div></form>`;
  } catch (e) {
    body = `<h1>Plans &amp; pricing</h1><div class="err">The plans table is missing. Run <code>npm run db:admin</code> once, then reload. (${esc(e.message)})</div>`;
  }
  return page("Plans", "plans", body);
}
