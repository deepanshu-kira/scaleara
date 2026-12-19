import { getSettings } from "../_lib/settings.js";
// POST /api/lead: validates, rate-limits, saves to D1, optionally emails you (Resend).
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "Content-Type": "application/json" } });
const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const sha = async (t) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)))]
  .map((b) => b.toString(16).padStart(2, "0")).join("").slice(0, 32);

export async function onRequestPost(context) {
  const { request, env } = context;
  const origin = request.headers.get("Origin");
  if (origin && new URL(origin).host !== new URL(request.url).host) return json({ error: "Not allowed" }, 403);

  let d;
  try { d = await request.json(); } catch { return json({ error: "Invalid request" }, 400); }
  if (d.hp_extra) return json({ ok: true }); // honeypot
  if (env.TURNSTILE_SECRET && env.TURNSTILE_SITEKEY) { // spam check, active only when BOTH keys are set
    const token = String(d["cf-turnstile-response"] || d.token || "");
    if (!token) return json({ error: "Please wait for the spam check to finish, then press Send again" }, 400);
    const v = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body: new URLSearchParams({ secret: env.TURNSTILE_SECRET, response: token, remoteip: request.headers.get("CF-Connecting-IP") || "" }) }).then((r) => r.json()).catch(() => ({}));
    if (!v.success) {
      const codes = v["error-codes"] || [];
      if (codes.includes("invalid-input-secret") || codes.includes("missing-input-secret")) return json({ error: "Spam check is not set up correctly" }, 500);
      return json({ error: "Please complete the spam check" }, 400);
    }
  }

  const name = String(d.name || "").trim().slice(0, 80);
  const phone = String(d.phone || "").trim().slice(0, 20);
  const email = String(d.email || "").trim().slice(0, 120);
  const service = String(d.service || "").trim().slice(0, 60);
  const message = String(d.message || "").trim().slice(0, 1000);
  const source = String(d.source || "").trim().slice(0, 200);

  if (!name || phone.replace(/\D/g, "").length < 10) return json({ error: "Please enter your name and a valid phone number" }, 400);
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ error: "Please enter a valid email" }, 400);
  if (!env.DB) return json({ error: "Database not connected" }, 500);

  const ipHash = await sha((request.headers.get("CF-Connecting-IP") || "unknown") + (env.HASH_SALT || "scaleara"));
  try {
    const recent = await env.DB.prepare(
      "SELECT COUNT(*) AS c FROM leads WHERE ip_hash = ?1 AND created_at > datetime('now','-1 hour')"
    ).bind(ipHash).first();
    if (recent && recent.c >= 3) return json({ error: "Too many enquiries. Please try again later" }, 429);

    await env.DB.prepare(
      "INSERT INTO leads (name, phone, email, service, message, source, ip_hash) VALUES (?1,?2,?3,?4,?5,?6,?7)"
    ).bind(name, phone, email, service, message, source, ipHash).run();
  } catch (e) {
    return json({ error: "Could not save your enquiry" }, 500);
  }

  const st = await getSettings(env);
  const to = st.notify_email || env.NOTIFY_EMAIL || st.email;
  if (env.RESEND_API_KEY && to) {
    const digits = phone.replace(/\D/g, "");
    const wa = "https://wa.me/" + (digits.length === 10 ? "91" + digits : digits);
    const admin = new URL("/admin", request.url).origin + "/admin";
    const when = new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", hour: "numeric", minute: "2-digit", hour12: true });
    const src = source && source !== "direct" ? source : "Direct visit";
    const row = (k, v) => `<tr><td style="padding:8px 0;color:#6b7280;font-size:13px;width:90px;vertical-align:top">${k}</td><td style="padding:8px 0;color:#111827;font-size:15px">${v}</td></tr>`;
    const btn = (href, label, bg) => `<a href="${esc(href)}" style="display:inline-block;background:${bg};color:#ffffff;text-decoration:none;padding:11px 20px;border-radius:8px;font-size:14px;font-weight:600;margin:0 8px 8px 0">${label}</a>`;
    const html = `<div style="background:#f3f4f6;padding:24px 12px;font-family:Arial,Helvetica,sans-serif">
<table role="presentation" width="100%" style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:12px;overflow:hidden">
<tr><td style="background:#e8501f;padding:18px 24px;color:#ffffff;font-size:13px;letter-spacing:.04em">NEW ENQUIRY &middot; ${esc(when)} IST</td></tr>
<tr><td style="padding:24px 24px 8px">
<div style="font-size:22px;font-weight:700;color:#111827">${esc(name)}</div>
<div style="font-size:14px;color:#6b7280;margin-top:4px">wants: <b style="color:#111827">${esc(service)}</b></div>
</td></tr>
<tr><td style="padding:8px 24px"><table role="presentation" width="100%" style="border-top:1px solid #e5e7eb;border-bottom:1px solid #e5e7eb">
${row("Phone", `<a href="tel:${esc(digits)}" style="color:#111827;text-decoration:none;font-weight:600">${esc(phone)}</a>`)}
${email ? row("Email", `<a href="mailto:${esc(email)}" style="color:#2563eb;text-decoration:none">${esc(email)}</a>`) : ""}
${row("Source", `<span style="font-size:13px;color:#6b7280">${esc(src)}</span>`)}
</table></td></tr>
${message ? `<tr><td style="padding:16px 24px 4px"><div style="font-size:13px;color:#6b7280;margin-bottom:6px">Message</div><div style="background:#f9fafb;border-left:3px solid #e8501f;padding:12px 14px;font-size:15px;line-height:1.5;color:#111827">${esc(message).replace(/\n/g, "<br>")}</div></td></tr>` : ""}
<tr><td style="padding:20px 24px 12px">${btn("tel:" + digits, "Call now", "#111827")}${btn(wa, "WhatsApp", "#16a34a")}${btn(admin, "Open admin", "#6b7280")}</td></tr>
<tr><td style="padding:0 24px 20px;font-size:12px;color:#9ca3af">Tip: reply to this email to write to the customer${email ? "" : " (they did not leave an email)"}.</td></tr>
</table></div>`;
    const text = `New enquiry (${when} IST)\n\n${name}\nWants: ${service}\nPhone: ${phone}${email ? "\nEmail: " + email : ""}\nSource: ${src}\n\n${message || "(no message)"}\n\nWhatsApp: ${wa}\nAdmin: ${admin}`;
    context.waitUntil(fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: env.FROM_EMAIL || "ScaleAra <onboarding@resend.dev>", to: [to], ...(email ? { reply_to: email } : {}), subject: `New enquiry: ${name} - ${service}`, html, text }),
    }).then(async (r) => { if (!r.ok) console.error("Resend rejected the email:", r.status, await r.text()); }).catch((e) => console.error("Resend request failed:", e && e.message)));
  }
  return json({ ok: true });
}

export const onRequest = () => json({ error: "Method not allowed" }, 405);
