// Shared helpers for the admin pages.
export const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const CSS = `*{box-sizing:border-box}body{background:#0d0b0a;color:#f1ebe3;font:15px/1.5 Arial,Helvetica,sans-serif;margin:0}
a{color:#ff5a2c;text-decoration:none}a:hover{text-decoration:underline}
header{display:flex;align-items:center;gap:20px;flex-wrap:wrap;padding:14px 24px;border-bottom:1px solid #2a2521;background:#171412;position:sticky;top:0;z-index:5}
.logo{font-size:20px;font-weight:700}.logo i{font-style:normal;color:#ff5a2c}
nav{display:flex;gap:6px;flex:1;flex-wrap:wrap}nav a{padding:7px 14px;border-radius:999px;color:#b9b0a6}nav a.on{background:#ff5a2c;color:#160905}
main{padding:24px;max-width:1280px;margin:0 auto}h1{font-size:28px;margin:0 0 16px}h2{font-size:20px;margin:28px 0 12px}
.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:12px;margin:0 0 22px}
.card{border:1px solid #2a2521;border-radius:8px;padding:14px 16px;background:#171412}.card b{display:block;font-size:26px}.card span{color:#948b82;font-size:13px}
input,select,textarea,button{font:inherit;background:#0d0b0a;color:#f1ebe3;border:1px solid #2a2521;border-radius:6px;padding:8px 10px}
textarea{width:100%;resize:vertical}input[type=checkbox]{width:auto}label{display:block;color:#948b82;font-size:13px;margin-bottom:4px}
button{cursor:pointer}button.pri{background:#ff5a2c;color:#160905;border-color:#ff5a2c;font-weight:700}button.del{color:#ff8a7a;border-color:#5a2a22}button.lnk{background:none;border:0;color:#948b82}
.bar{display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin:0 0 16px}.bar a{padding:6px 12px;border:1px solid #2a2521;border-radius:999px;color:#b9b0a6}.bar a.on{border-color:#ff5a2c;color:#ff5a2c}
.w{overflow-x:auto}table{border-collapse:collapse;width:100%;min-width:900px}td,th{border-bottom:1px solid #2a2521;padding:10px;text-align:left;vertical-align:top}th{color:#948b82;font-weight:400;font-size:13px}
.m{max-width:280px;color:#b9b0a6;white-space:pre-wrap;word-break:break-word}.muted{color:#948b82}
.ok{background:#12301f;border:1px solid #1f5a38;padding:10px 14px;border-radius:6px;margin:0 0 16px}.err{background:#3a1713;border:1px solid #7a2a22;padding:10px 14px;border-radius:6px;margin:0 0 16px}
.pl{border:1px solid #2a2521;border-radius:8px;padding:18px;margin:0 0 16px;background:#171412}.pl.off{opacity:.6}.pv{width:120px;height:75px;object-fit:cover;border-radius:6px;border:1px solid #2a2521}
.g{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:12px;margin-bottom:12px}.g .f{grid-column:1/-1}.row{display:flex;gap:12px;align-items:center;flex-wrap:wrap}
.s{font-size:12px;padding:2px 8px;border-radius:999px;border:1px solid #2a2521}.s-new{color:#ff5a2c;border-color:#ff5a2c}.s-won{color:#5fd38a;border-color:#1f5a38}.s-lost{color:#948b82}`;

export function page(title, active, body) {
  const tab = (href, label, key) => `<a href="${href}"${active === key ? ' class="on"' : ""}>${label}</a>`;
  return new Response(`<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>${esc(title)} – ScaleAra Admin</title><style>${CSS}</style></head><body>
<header><span class="logo">Scale<i>Ara</i> <span class="muted" style="font-weight:400;font-size:14px">Admin</span></span>
<nav>${tab("/admin", "Leads", "leads")}${tab("/admin/plans", "Plans &amp; pricing", "plans")}${tab("/admin/work", "Selected work", "work")}${tab("/admin/reviews", "Reviews", "reviews")}${tab("/admin/luckydraw", "Lucky draw", "draw")}${tab("/admin/settings", "Contact &amp; social", "settings")}<a href="/" target="_blank" rel="noopener">View site</a></nav>
<form method="post" action="/admin/logout"><button class="lnk" type="submit">Log out</button></form></header>
<main>${body}</main></body></html>`, { headers: { "Content-Type": "text/html; charset=utf-8" } });
}

export const back = (request, f, fallback, note) => {
  let to = String(f.get("back") || "");
  if (!to.startsWith("/admin") || to.startsWith("//")) to = fallback;
  const u = new URL(to, request.url);
  if (note) u.searchParams.set("msg", note);
  return Response.redirect(u.toString(), 303);
};
