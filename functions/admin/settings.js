// /admin/settings: email, WhatsApp and social links shown on the website.
import { esc, page, back } from "../_lib/ui.js";
import { SOCIALS, getSettings, socialUrl } from "../_lib/settings.js";
const okMail = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);

export async function onRequestPost({ request, env }) {
  const f = await request.formData(), g = (k) => String(f.get(k) || "").trim();
  const email = g("email"), notify = g("notify_email"), wa = g("whatsapp").replace(/\D/g, "");
  const to = "/admin/settings";
  if (!okMail(email)) return back(request, f, to, "Enter a valid email");
  if (notify && !okMail(notify)) return back(request, f, to, "Enter a valid notification email");
  if (wa.length < 11 || wa.length > 15) return back(request, f, to, "WhatsApp number needs the country code, e.g. 919876543210");
  const v = { email, whatsapp: wa, wa_message: g("wa_message").slice(0, 200), wa_float: f.get("wa_float") ? "1" : "0", notify_email: notify };
  for (const [k] of SOCIALS) v[k] = socialUrl(k, g(k));
  try {
    await env.DB.batch(Object.entries(v).map(([k, x]) => env.DB.prepare("INSERT INTO settings (key,value) VALUES (?1,?2) ON CONFLICT(key) DO UPDATE SET value=?2").bind(k, x)));
  } catch { return back(request, f, to, "Could not save. Run npm run db:settings once, then try again"); }
  return back(request, f, to, "Settings saved");
}

export async function onRequestGet({ request, env }) {
  const msg = new URL(request.url).searchParams.get("msg"), s = await getSettings(env);
  const body = `<h1>Contact &amp; social</h1><p class="muted">Used everywhere on the website. Changes appear within about a minute.</p>${msg ? `<div class="ok">${esc(msg)}</div>` : ""}
<form method="post" class="pl"><input type="hidden" name="back" value="/admin/settings">
<h2 style="margin-top:0">Contact</h2><div class="g">
<div><label>Public email</label><input name="email" type="email" value="${esc(s.email)}" required style="width:100%"></div>
<div><label>WhatsApp number (with country code)</label><input name="whatsapp" inputmode="numeric" value="${esc(s.whatsapp)}" placeholder="919876543210" required style="width:100%"></div>
<div class="f"><label>Ready-made WhatsApp message (optional)</label><input name="wa_message" maxlength="200" value="${esc(s.wa_message)}" placeholder="Hi ScaleAra, I want to know more about your plans." style="width:100%"></div>
<div class="f"><label>Send new-enquiry alerts to (optional, kept private; empty = public email)</label><input name="notify_email" type="email" value="${esc(s.notify_email)}" style="width:100%"></div></div>
<label style="margin:0 0 8px"><input type="checkbox" name="wa_float"${s.wa_float === "1" ? " checked" : ""}> Show floating WhatsApp button</label>
<h2>Social links</h2><p class="muted">Paste a link or just the handle. Leave empty to hide it from the website.</p><div class="g">
${SOCIALS.map(([k, label]) => `<div><label>${label}</label><input name="${k}" value="${esc(s[k])}" placeholder="@scaleara" style="width:100%"></div>`).join("")}</div>
<div class="row" style="margin-top:14px"><button class="pri" type="submit">Save settings</button></div></form>`;
  return page("Contact & social", "settings", body);
}
