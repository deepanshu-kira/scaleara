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
    const html = `<h2>New enquiry</h2><p><b>${esc(name)}</b><br>${esc(phone)}<br>${esc(email)}</p><p><b>${esc(service)}</b></p><p>${esc(message)}</p>`;
    context.waitUntil(fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: env.FROM_EMAIL || "ScaleAra <onboarding@resend.dev>", to: [to], subject: `New enquiry: ${name}`, html }),
    }).then(async (r) => { if (!r.ok) console.error("Resend rejected the email:", r.status, await r.text()); }).catch((e) => console.error("Resend request failed:", e && e.message)));
  }
  return json({ ok: true });
}

export const onRequest = () => json({ error: "Method not allowed" }, 405);
