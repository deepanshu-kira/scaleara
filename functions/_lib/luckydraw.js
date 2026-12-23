// Weekly lucky draw: shared logic for the public API, the admin page and the KIRA endpoints.
// Rules the code enforces: free entry, one entry per phone and per Instagram handle each week, winner picked by a computer (crypto random), every pick is logged.
const IST = 330 * 60000;
export const NEEDS = ["Website", "Social media management", "Amazon / Flipkart / Meesho setup", "NFC tags", "Shop solutions", "Business software (billing, stock, inventory)", "Not sure yet"];
export const DEF = { ld_on: "1", ld_auto: "1", ld_close_dow: "0", ld_close_time: "20:00", ld_prize: "FREE Demo Service, worth ₹1,999. 100% free, no payment needed", ld_reel_url: "", ld_kira_seen: "" };
export const GRACE_HOURS = 6; // the website draws by itself only this long after closing, so KIRA (which checks Instagram comments first) normally goes first

export const toSql = (ms) => new Date(ms).toISOString().slice(0, 19).replace("T", " ");
export const fromSql = (s) => Date.parse(String(s || "").replace(" ", "T") + "Z");
export const istDate = (ms) => new Date(ms + IST).toISOString().slice(0, 10);
export const istLabel = (ms) => new Date(ms).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit", hour12: true });

/** UTC ms of the next closing moment (weekday dow 0=Sunday, hh:mm in IST) that is after nowMs. */
export function nextClose(nowMs, dow = 0, hhmm = "20:00") {
  const [h, m] = (/^\d{1,2}:\d{2}$/.test(hhmm) ? hhmm : "20:00").split(":").map(Number);
  const t = new Date(nowMs + IST);
  let wall = Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate(), Math.min(23, h), Math.min(59, m));
  wall += (((Number(dow) || 0) - t.getUTCDay() + 7) % 7) * 86400000;
  if (wall - IST <= nowMs) wall += 7 * 86400000;
  return wall - IST;
}

export async function getLd(env) {
  const s = { ...DEF };
  try { const { results } = await env.DB.prepare("SELECT key,value FROM settings WHERE key LIKE 'ld\\_%' ESCAPE '\\'").all(); for (const r of results) if (r.key in s) s[r.key] = r.value; } catch {}
  return s;
}
export const setLd = (env, k, v) => env.DB.prepare("INSERT INTO settings (key,value) VALUES (?1,?2) ON CONFLICT(key) DO UPDATE SET value=?2").bind(k, String(v)).run();

/** The draw that is taking entries right now (created on first use for the current week). A week that was already drawn early hands over to the next one. */
export async function currentDraw(env, now = Date.now()) {
  const ld = await getLd(env);
  let close = nextClose(now, ld.ld_close_dow, ld.ld_close_time), d = null;
  for (let i = 0; i < 4; i++) {
    await env.DB.prepare("INSERT OR IGNORE INTO draws (week, starts_at, closes_at, prize, post_url) VALUES (?1,?2,?3,?4,?5)").bind(istDate(close), toSql(close - 7 * 86400000), toSql(close), ld.ld_prize, ld.ld_reel_url).run();
    d = await env.DB.prepare("SELECT * FROM draws WHERE week=?1").bind(istDate(close)).first();
    if (d.status === "open" || d.status === "drawing") return d;
    close += 7 * 86400000;
  }
  return d;
}
export const pendingDraws = (env, now = Date.now()) => env.DB.prepare("SELECT * FROM draws WHERE status='open' AND closes_at<=?1 ORDER BY closes_at").bind(toSql(now)).all().then((r) => r.results);

// ---- entry cleaning
export const phoneKey = (p) => { let d = String(p || "").replace(/\D/g, ""); if (d.length === 12 && d.startsWith("91")) d = d.slice(2); if (d.length === 11 && d.startsWith("0")) d = d.slice(1); return /^[6-9]\d{9}$/.test(d) ? d : ""; };
export const cleanHandle = (h) => String(h || "").trim().replace(/^https?:\/\/(www\.)?instagram\.com\//i, "").replace(/[/?#].*$/, "").replace(/^@+/, "").toLowerCase();
export const okHandle = (h) => /^[a-z0-9._]{1,30}$/.test(h) && h !== "scaleara";
export const maskHandle = (h) => { h = String(h || ""); return h ? "@" + h.slice(0, h.length > 4 ? 2 : 1) + "*".repeat(Math.max(3, Math.min(6, h.length - 2))) : ""; };
export const publicName = (n) => { const p = String(n || "").trim().split(/\s+/).filter(Boolean); return p.length > 1 ? `${p[0]} ${p[p.length - 1][0].toUpperCase()}.` : p[0] || "Winner"; };

// ---- fair, uniform random index (no modulo bias)
export function randomIndex(n) {
  if (n < 2) return 0;
  const lim = Math.floor(0x100000000 / n) * n, a = new Uint32Array(1);
  do crypto.getRandomValues(a); while (a[0] >= lim);
  return a[0] % n;
}

const logLine = (d, t) => ((d.log || "") + `${toSql(Date.now())} UTC: ${t}\n`).slice(-4000);

/** Saves prize + closing day/time (used by /admin/luckydraw and by KIRA). The draw that is taking entries MOVES to the new time, so entries already made are never left behind in an old row. */
export async function saveSchedule(env, { prize, dow, time }, now = Date.now()) {
  const old = await getLd(env), cur = await currentDraw(env, now);
  const day = Math.min(6, Math.max(0, parseInt(dow, 10) || 0));
  const tm = /^([01]?\d|2[0-3]):[0-5]\d$/.test(String(time)) ? String(time) : "";
  if (!tm) return { ok: false, error: "Time 24 ghante wale format mein likho, jaise 20:00" };
  const text = String(prize ?? "").trim().slice(0, 160) || old.ld_prize;
  const movable = cur.status === "open" && fromSql(cur.closes_at) > now;
  let move = null;
  if (movable && (String(day) !== String(old.ld_close_dow) || tm !== old.ld_close_time)) {
    const close = nextClose(now, day, tm), week = istDate(close);
    const other = await env.DB.prepare("SELECT d.id, d.status, (SELECT COUNT(*) FROM draw_entries e WHERE e.draw_id=d.id) n FROM draws d WHERE d.week=?1 AND d.id<>?2").bind(week, cur.id).first();
    if (other && !(other.status === "open" && !other.n)) return { ok: false, error: `${week} ka draw pehle se bana hua hai. Koi aur din chuno.` };
    move = { close, week, drop: other ? other.id : 0 };
  }
  for (const [k, v] of [["ld_prize", text], ["ld_close_dow", day], ["ld_close_time", tm]]) await setLd(env, k, v);
  if (move) {
    if (move.drop) await env.DB.prepare("DELETE FROM draws WHERE id=?1 AND status='open'").bind(move.drop).run();
    await env.DB.prepare("UPDATE draws SET closes_at=?2, week=?3 WHERE id=?1 AND status='open'").bind(cur.id, toSql(move.close), move.week).run();
  }
  if (movable) await env.DB.prepare("UPDATE draws SET prize=?2 WHERE id=?1 AND status='open'").bind(cur.id, text).run();
  return { ok: true, movable };
}

/** Picks the winner of one closed draw. Claim-first: two callers (KIRA, admin, the website itself) can never pick twice. */
export async function pickWinner(env, id, by = "admin") {
  const claim = await env.DB.prepare("UPDATE draws SET status='drawing' WHERE id=?1 AND status='open'").bind(id).run();
  if ((claim.meta.changes ?? 0) !== 1) return { ok: false, reason: "This draw is not open (already drawn?)" };
  try {
    const d = await env.DB.prepare("SELECT * FROM draws WHERE id=?1").bind(id).first();
    const all = (await env.DB.prepare("SELECT * FROM draw_entries WHERE draw_id=?1 AND status='valid' ORDER BY id").bind(id).all()).results;
    let pool = all, rule = "self-declared steps (Instagram was not checked)";
    if (d.verified_at) { const v = all.filter((e) => e.comment_ok || e.comment_manual); if (v.length) { pool = v; rule = "Instagram comment verified"; } else rule = "self-declared steps (no entry matched a comment)"; }
    if (!pool.length) {
      await env.DB.prepare("UPDATE draws SET status='no_entries', drawn_at=datetime('now'), entries_total=?2, drawn_by=?3, pool_rule='', log=?4 WHERE id=?1").bind(id, all.length, by, logLine(d, `no eligible entries (${by})`)).run();
      return { ok: true, empty: true, draw: await env.DB.prepare("SELECT * FROM draws WHERE id=?1").bind(id).first() };
    }
    const w = pool[randomIndex(pool.length)];
    await env.DB.batch([
      env.DB.prepare("UPDATE draw_entries SET status='winner' WHERE id=?1").bind(w.id),
      env.DB.prepare("UPDATE draws SET status='drawn', winner_entry=?2, winner_name=?3, winner_handle=?4, winner_biz=?5, drawn_at=datetime('now'), entries_total=?6, pool_size=?7, pool_rule=?8, drawn_by=?9, prize_status='pending', log=?10 WHERE id=?1")
        .bind(id, w.id, publicName(w.name), maskHandle(w.ig_handle), String(w.business || "").slice(0, 60), all.length, pool.length, rule, by, logLine(d, `winner entry #${w.id} picked at random from ${pool.length} of ${all.length} entries (${rule}) by ${by}`)),
    ]);
    return { ok: true, winner: w, draw: await env.DB.prepare("SELECT * FROM draws WHERE id=?1").bind(id).first() };
  } catch (e) {
    await env.DB.prepare("UPDATE draws SET status='open' WHERE id=?1 AND status='drawing'").bind(id).run().catch(() => {});
    return { ok: false, reason: "Could not draw: " + String(e.message || e).slice(0, 100) };
  }
}

/** The winner was not valid (does not follow, fake account...): that entry is removed from the pool and the draw is opened again for one more pick. */
export async function redraw(env, id, by = "admin") {
  const d = await env.DB.prepare("SELECT * FROM draws WHERE id=?1 AND status='drawn'").bind(id).first();
  if (!d) return { ok: false, reason: "Only a finished draw can be redrawn" };
  await env.DB.batch([
    env.DB.prepare("UPDATE draw_entries SET status='disqualified' WHERE id=?1").bind(d.winner_entry),
    env.DB.prepare("UPDATE draws SET status='open', winner_entry=NULL, winner_name='', winner_handle='', winner_biz='', log=?2 WHERE id=?1").bind(id, logLine(d, `winner entry #${d.winner_entry} disqualified by ${by}; redraw`)),
  ]);
  return pickWinner(env, id, by + " (redraw)");
}

export async function turnstileOk(env, request, d) {
  if (!(env.TURNSTILE_SECRET && env.TURNSTILE_SITEKEY)) return { ok: true };
  const token = String(d["cf-turnstile-response"] || d.token || "");
  if (!token) return { ok: false, error: "Please wait for the spam check to finish, then press the button again" };
  const v = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body: new URLSearchParams({ secret: env.TURNSTILE_SECRET, response: token, remoteip: request.headers.get("CF-Connecting-IP") || "" }) }).then((r) => r.json()).catch(() => ({}));
  return v.success ? { ok: true } : { ok: false, error: "Please complete the spam check" };
}

export async function sendMail(env, { to, subject, html, text, reply_to }) {
  if (!env.RESEND_API_KEY || !to) return;
  const r = await fetch("https://api.resend.com/emails", { method: "POST", headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json" }, body: JSON.stringify({ from: env.FROM_EMAIL || "ScaleAra <onboarding@resend.dev>", to: [to], ...(reply_to ? { reply_to } : {}), subject, html, text }) }).catch((e) => { console.error("Resend failed:", e && e.message); return null; });
  if (r && !r.ok) console.error("Resend rejected the email:", r.status, await r.text().catch(() => ""));
}
const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export async function mailWinner(env, origin, d, w) {
  const st = await env.DB.prepare("SELECT value FROM settings WHERE key IN ('notify_email','email') ORDER BY key='notify_email' DESC").all().then((r) => r.results.map((x) => x.value).find(Boolean)).catch(() => "");
  const to = st || env.NOTIFY_EMAIL;
  const wa = "https://wa.me/91" + w.phone_key;
  await sendMail(env, { to, subject: `Lucky draw winner: ${w.name} (@${w.ig_handle})`,
    text: `Week ${d.week}\nWinner: ${w.name}\nPhone: ${w.phone}\nInstagram: @${w.ig_handle}\nBusiness: ${w.business}\nNeeds: ${w.need}\n${w.details || ""}\n\nWhatsApp: ${wa}\nAdmin: ${origin}/admin/luckydraw`,
    html: `<div style="font-family:Arial,sans-serif"><h2>Lucky draw winner, week ${esc(d.week)}</h2><p><b>${esc(w.name)}</b> (@${esc(w.ig_handle)})<br>Phone: ${esc(w.phone)}<br>Business: ${esc(w.business)}<br>Needs: ${esc(w.need)}</p><p><a href="${esc(wa)}">WhatsApp the winner</a> · <a href="${esc(origin)}/admin/luckydraw">Open admin</a></p></div>` });
}

/** Website fallback: if nobody (KIRA or you) drew within GRACE_HOURS after closing, the website draws by itself (when ld_auto is on). Runs from the public API, no cron needed. */
export async function autoClose(env, origin, now = Date.now()) {
  const ld = await getLd(env);
  if (ld.ld_auto !== "1") return;
  for (const d of await pendingDraws(env, now - GRACE_HOURS * 3600000)) {
    const r = await pickWinner(env, d.id, "website-auto");
    if (r.ok && r.winner) await mailWinner(env, origin, r.draw, r.winner);
  }
}
