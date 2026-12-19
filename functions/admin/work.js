// /admin/work: manage the "Selected work" cards on the home page (image upload, details, add/remove, order).
import { esc, page, back } from "../_lib/ui.js";

const clean = (v, n) => String(v ?? "").trim().slice(0, n);
const IMG = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/;
const MAX_B64 = 900000; // about 650 KB after the browser shrinks the photo

function safeUrl(v) {
  const t = clean(v, 300);
  if (!t) return "";
  if (t.startsWith("/") && !t.startsWith("//")) return t;
  try { const u = new URL(t); return /^https?:$/.test(u.protocol) ? u.toString() : ""; } catch { return ""; }
}
async function saveImage(env, dataUrl) {
  const m = IMG.exec(dataUrl || "");
  if (!m || m[2].length > MAX_B64) return null;
  const r = await env.DB.prepare("INSERT INTO media (mime, data) VALUES (?1, ?2)").bind(m[1], m[2]).run();
  return r.meta.last_row_id;
}
const dropMedia = (env, id) => (id ? env.DB.prepare("DELETE FROM media WHERE id=?1").bind(id).run() : null);

export async function onRequestPost({ request, env }) {
  const f = await request.formData();
  const action = String(f.get("action") || ""), id = parseInt(f.get("id"), 10);
  let note = "";
  if (action === "delete" && id) {
    const row = await env.DB.prepare("SELECT media_id FROM work WHERE id=?1").bind(id).first();
    await env.DB.prepare("DELETE FROM work WHERE id=?1").bind(id).run();
    if (row) await dropMedia(env, row.media_id);
    note = "Work block deleted";
  } else if (action === "save" || action === "create") {
    const title = clean(f.get("title"), 80);
    if (!title) return back(request, f, "/admin/work", "Title is required");
    const v = { title, category: clean(f.get("category"), 80), description: clean(f.get("description"), 400), url: safeUrl(f.get("url")), sort: parseInt(f.get("sort"), 10) || 0, active: f.get("active") ? 1 : 0 };
    const upload = String(f.get("image") || "");
    const tooBig = upload && !IMG.test(upload) ? "Image was not a valid JPG, PNG or WebP" : upload.length > MAX_B64 ? "Image is too large, pick a smaller photo" : "";
    if (tooBig) return back(request, f, "/admin/work", tooBig);
    if (action === "create") {
      const mid = upload ? await saveImage(env, upload) : null;
      await env.DB.prepare("INSERT INTO work (title,category,description,url,media_id,sort,active) VALUES (?1,?2,?3,?4,?5,?6,?7)")
        .bind(v.title, v.category, v.description, v.url, mid, v.sort, v.active).run();
      note = "Work block added";
    } else if (id) {
      const row = await env.DB.prepare("SELECT media_id FROM work WHERE id=?1").bind(id).first();
      let mid = row ? row.media_id : null;
      if (upload) { const nid = await saveImage(env, upload); if (nid) { await dropMedia(env, mid); mid = nid; } }
      else if (f.get("remove_image")) { await dropMedia(env, mid); mid = null; }
      await env.DB.prepare("UPDATE work SET title=?1,category=?2,description=?3,url=?4,media_id=?5,sort=?6,active=?7 WHERE id=?8")
        .bind(v.title, v.category, v.description, v.url, mid, v.sort, v.active, id).run();
      note = "Work block saved";
    }
  }
  return back(request, f, "/admin/work", note);
}

const fields = (w) => `<div class="g">
<div class="f"><label>Photo or screenshot (JPG, PNG or WebP, shrunk automatically)</label>
  <div class="row"><img class="pv" alt="" ${w.media_id ? `src="/media/${w.media_id}"` : 'style="display:none"'}><input type="file" accept="image/jpeg,image/png,image/webp" class="pick">${w.media_id ? '<label style="margin:0"><input type="checkbox" name="remove_image"> Remove current image</label>' : ""}</div>
  <input type="hidden" name="image" value=""></div>
<div><label>Title (client or project)</label><input name="title" value="${esc(w.title)}" maxlength="80" required></div>
<div><label>Type of work</label><input name="category" value="${esc(w.category)}" maxlength="80" placeholder="Website for a local business"></div>
<div><label>Link (optional)</label><input name="url" value="${esc(w.url)}" maxlength="300" placeholder="https://client-site.com"></div>
<div><label>Order (1 = first)</label><input name="sort" inputmode="numeric" value="${esc(w.sort)}"></div>
<div class="f"><label>Details (optional, short)</label><textarea name="description" rows="3" maxlength="400">${esc(w.description)}</textarea></div></div>
<label style="margin:0"><input type="checkbox" name="active"${w.active ? " checked" : ""}> Show on website</label>`;

const SCRIPT = `<script>
document.querySelectorAll('.pick').forEach(function(inp){inp.addEventListener('change',function(){
  var f=inp.files[0],form=inp.closest('form'),hid=form.querySelector('input[name=image]'),pv=form.querySelector('.pv');
  if(!f)return;var img=new Image(),url=URL.createObjectURL(f);
  img.onload=function(){var s=Math.min(1,1200/img.width),c=document.createElement('canvas');c.width=Math.round(img.width*s);c.height=Math.round(img.height*s);
    var x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(img,0,0,c.width,c.height);
    var q=.85,d=c.toDataURL('image/jpeg',q);while(d.length>850000&&q>.4){q-=.1;d=c.toDataURL('image/jpeg',q);}
    hid.value=d;pv.src=d;pv.style.display='block';URL.revokeObjectURL(url);};
  img.onerror=function(){alert('Could not read that image. Try a JPG or PNG.');};img.src=url;});});
</script>`;

export async function onRequestGet({ request, env }) {
  const msg = new URL(request.url).searchParams.get("msg");
  let body;
  try {
    const { results } = await env.DB.prepare("SELECT * FROM work ORDER BY sort, id").all();
    const list = results.map((w) => `<form method="post" class="pl${w.active ? "" : " off"}"><input type="hidden" name="id" value="${w.id}"><input type="hidden" name="back" value="/admin/work">
<h2 style="margin:0 0 12px">${esc(w.title)}</h2>${fields(w)}
<div class="row" style="margin-top:14px"><button class="pri" name="action" value="save">Save</button><button class="del" name="action" value="delete" onclick="return confirm('Delete this block and its image?')">Delete</button></div></form>`).join("");
    body = `<h1>Selected work</h1><p class="muted">These cards appear in the Selected work section. With no active blocks, the section stays hidden.</p>${msg ? `<div class="ok">${esc(msg)}</div>` : ""}${list || '<p class="muted">No work blocks yet. Add your first one below.</p>'}
<h2>Add a block</h2><form method="post" class="pl"><input type="hidden" name="back" value="/admin/work">${fields({ title: "", category: "", description: "", url: "", media_id: null, sort: results.length + 1, active: 1 })}
<div class="row" style="margin-top:14px"><button class="pri" name="action" value="create">Add block</button></div></form>${SCRIPT}`;
  } catch (e) {
    body = `<h1>Selected work</h1><div class="err">The work tables are missing. Run <code>npm run db:work</code> once, then reload. (${esc(e.message)})</div>`;
  }
  return page("Selected work", "work", body);
}
