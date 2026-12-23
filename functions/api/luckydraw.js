// GET /api/luckydraw: public state of this week's draw + past winners (names shortened, handles masked, no phone numbers).
// POST /api/luckydraw: a visitor enters the draw. Saved in draw_entries AND as a lead (source "lucky-draw") so it shows in /admin too.
import { NEEDS, autoClose, cleanHandle, currentDraw, fromSql, getLd, istLabel, okHandle, phoneKey, sendMail, turnstileOk } from "../_lib/luckydraw.js";
const json = (o, s = 200, h = {}) => new Response(JSON.stringify(o), { status: s, headers: { "Content-Type": "application/json", ...h } });
const sha = async (t) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)))].map((b) => b.toString(16).padStart(2, "0")).join("").slice(0, 32);
const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const clean = (v, n) => String(v ?? "").replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, " ").trim().slice(0, n);

export async function onRequestGet({ request, env }) {
  const origin = new URL(request.url).origin;
  try {
    await autoClose(env, origin);
    const ld = await getLd(env), d = await currentDraw(env);
    const count = (await env.DB.prepare("SELECT COUNT(*) c FROM draw_entries WHERE draw_id=?1 AND status IN ('valid','winner')").bind(d.id).first()).c;
    const { results } = await env.DB.prepare("SELECT week,prize,winner_name,winner_handle,winner_biz,drawn_at FROM draws WHERE status='drawn' AND public=1 ORDER BY closes_at DESC LIMIT 12").all();
    const pending = (await env.DB.prepare("SELECT closes_at FROM draws WHERE status='open' AND closes_at<=datetime('now') ORDER BY closes_at LIMIT 1").first());
    return json({
      on: ld.ld_on === "1", prize: d.prize || ld.ld_prize, week: d.week, closesAt: fromSql(d.closes_at), closesLabel: istLabel(fromSql(d.closes_at)), now: Date.now(),
      entries: count, igUrl: d.post_url || ld.ld_reel_url || "", igProfile: "https://instagram.com/scaleara", needs: NEEDS,
      drawing: !!pending, // closed, winner being picked
      winners: results.map((w) => ({ week: w.week, prize: w.prize, name: w.winner_name, handle: w.winner_handle, biz: w.winner_biz, at: fromSql(w.drawn_at) })),
      turnstile: env.TURNSTILE_SITEKEY || "",
    }, 200, { "Cache-Control": "public, max-age=15" });
  } catch (e) {
    return json({ on: false, error: "Lucky draw is not set up yet", winners: [], needs: NEEDS }, 200, { "Cache-Control": "no-store" });
  }
}

export async function onRequestPost(context) {
  const { request, env } = context;
  const origin = request.headers.get("Origin");
  if (origin && new URL(origin).host !== new URL(request.url).host) return json({ error: "Not allowed" }, 403);
  let d; try { d = await request.json(); } catch { return json({ error: "Invalid request" }, 400); }
  if (d.hp_extra) return json({ ok: true }); // honeypot
  const ts = await turnstileOk(env, request, d); if (!ts.ok) return json({ error: ts.error }, 400);
  if (!env.DB) return json({ error: "Database not connected" }, 500);

  const ld = await getLd(env);
  if (ld.ld_on !== "1") return json({ error: "The lucky draw is paused right now. Please check back soon." }, 403);

  const name = clean(d.name, 80), business = clean(d.business, 80), city = clean(d.city, 60), details = clean(d.details, 500), email = clean(d.email, 120);
  const need = NEEDS.includes(String(d.need)) ? String(d.need) : "Not sure yet";
  const key = phoneKey(d.phone), handle = cleanHandle(d.instagram);
  if (name.length < 2) return json({ error: "Please enter your name" }, 400);
  if (!key) return json({ error: "Please enter a valid 10-digit Indian mobile number" }, 400);
  if (!okHandle(handle)) return json({ error: "Please enter your own Instagram username (letters, numbers, . and _ only)" }, 400);
  if (business.length < 2) return json({ error: "Please tell us your business name (or what you plan to start)" }, 400);
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ error: "Please enter a valid email or leave it empty" }, 400);
  if (!(d.followed && d.liked && d.commented)) return json({ error: "Please follow @scaleara, like the reel and comment on it first, then tick all three boxes" }, 400);
  if (!d.rules || !d.adult) return json({ error: "Please tick the boxes for the rules and for age 18+ in India" }, 400);

  let draw; try { draw = await currentDraw(env); } catch { return json({ error: "Lucky draw is not set up yet" }, 500); }
  const ipHash = await sha((request.headers.get("CF-Connecting-IP") || "unknown") + (env.HASH_SALT || "scaleara"));
  try {
    const recent = await env.DB.prepare("SELECT COUNT(*) c FROM draw_entries WHERE ip_hash=?1 AND created_at > datetime('now','-1 hour')").bind(ipHash).first();
    if (recent && recent.c >= 5) return json({ error: "Too many entries from this connection. Please try again later" }, 429);
    const phone = "+91" + key;
    const msg = [`Lucky draw entry (week ${draw.week})`, `Instagram: @${handle}`, `Business: ${business}`, city ? `City: ${city}` : "", details ? `Details: ${details}` : ""].filter(Boolean).join("\n").slice(0, 1000);
    await env.DB.batch([
      env.DB.prepare("INSERT INTO draw_entries (draw_id,name,phone,phone_key,email,ig_handle,business,city,need,details,followed,liked,commented,ip_hash) VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,1,1,1,?11)").bind(draw.id, name, phone, key, email, handle, business, city, need, details, ipHash),
      env.DB.prepare("INSERT INTO leads (name,phone,email,service,message,source,ip_hash) VALUES (?1,?2,?3,?4,?5,'lucky-draw',?6)").bind(name, phone, email, "Lucky draw: " + need, msg, ipHash),
    ]);
  } catch (e) {
    if (/UNIQUE/i.test(String(e.message))) return json({ error: "You have already entered this week's draw with this phone number or Instagram username. One entry per person each week" }, 409);
    return json({ error: "Could not save your entry. Please try again" }, 500);
  }
  const st = await env.DB.prepare("SELECT value FROM settings WHERE key IN ('notify_email','email') ORDER BY key='notify_email' DESC").all().then((r) => r.results.map((x) => x.value).find(Boolean)).catch(() => "");
  context.waitUntil(sendMail(env, { to: st || env.NOTIFY_EMAIL, reply_to: email || undefined, subject: `New lucky draw entry: ${name} (@${handle})`,
    text: `${name}\nPhone: +91${key}\nInstagram: @${handle}\nBusiness: ${business}\nNeeds: ${need}\n${details}\n\nAdmin: ${new URL(request.url).origin}/admin/luckydraw`,
    html: `<div style="font-family:Arial,sans-serif"><h3>New lucky draw entry</h3><p><b>${esc(name)}</b> (@${esc(handle)})<br>Phone: +91${esc(key)}<br>Business: ${esc(business)}<br>Needs: ${esc(need)}<br>${esc(details)}</p></div>` }));
  return json({ ok: true, week: draw.week, closesLabel: istLabel(fromSql(draw.closes_at)) });
}

export const onRequest = () => json({ error: "Method not allowed" }, 405);
