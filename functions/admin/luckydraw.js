// /admin/luckydraw: settings, this week's entries, draw the winner, redraw, winner follow-up, past winners.
import { esc, page, back } from "../_lib/ui.js";
import { NEEDS, currentDraw, fromSql, getLd, istLabel, mailWinner, pickWinner, redraw, setLd, toSql } from "../_lib/luckydraw.js";
const clean = (v, n) => String(v ?? "").trim().slice(0, n);
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const igLink = (u) => (/^https:\/\/(www\.)?instagram\.com\//i.test(u) ? u : "");
const TO = "/admin/luckydraw";

export async function onRequestPost({ request, env }) {
  const f = await request.formData(), a = String(f.get("action") || ""), id = parseInt(f.get("id"), 10) || 0;
  const to = TO + (parseInt(f.get("draw"), 10) ? "?draw=" + parseInt(f.get("draw"), 10) : "");
  let note = "";
  try {
    if (a === "settings") {
      const dow = Math.min(6, Math.max(0, parseInt(f.get("dow"), 10) || 0)), tm = /^\d{1,2}:\d{2}$/.test(String(f.get("time"))) ? String(f.get("time")) : "20:00";
      const reel = igLink(clean(f.get("reel"), 300)), prize = clean(f.get("prize"), 160) || "FREE Demo Service";
      for (const [k, v] of [["ld_on", f.get("on") ? "1" : "0"], ["ld_auto", f.get("auto") ? "1" : "0"], ["ld_close_dow", dow], ["ld_close_time", tm], ["ld_prize", prize], ["ld_reel_url", reel]]) await setLd(env, k, v);
      const cur = await currentDraw(env);
      if (cur.status === "open") await env.DB.prepare("UPDATE draws SET prize=?2, post_url=CASE WHEN ?3<>'' THEN ?3 ELSE post_url END WHERE id=?1").bind(cur.id, prize, reel).run();
      note = "Settings saved";
    } else if (a === "draw_save" && id) {
      await env.DB.prepare("UPDATE draws SET prize=?2, post_url=?3, media_id=?4, prize_status=?5, public=?6 WHERE id=?1").bind(id, clean(f.get("prize"), 160), igLink(clean(f.get("post_url"), 300)), /^\d{0,25}$/.test(String(f.get("media_id") || "")) ? String(f.get("media_id") || "") : "", ["pending", "contacted", "delivered"].includes(String(f.get("prize_status"))) ? String(f.get("prize_status")) : "pending", f.get("public") ? 1 : 0).run();
      note = "Draw saved";
    } else if (a === "draw_now" && id) {
      const d = await env.DB.prepare("SELECT * FROM draws WHERE id=?1").bind(id).first();
      if (d && d.status === "open" && fromSql(d.closes_at) > Date.now()) {
        if (!f.get("early")) return back(request, f, to, "This draw has not closed yet. Tick \"close early\" to draw now");
        await env.DB.prepare("UPDATE draws SET closes_at=?2 WHERE id=?1").bind(id, toSql(Date.now())).run();
      }
      const r = await pickWinner(env, id, "admin");
      if (r.ok && r.winner) { await mailWinner(env, new URL(request.url).origin, r.draw, r.winner).catch(() => {}); note = "Winner picked: " + r.winner.name; }
      else note = r.ok ? "No eligible entries in this draw" : r.reason;
    } else if (a === "redraw" && id) {
      const r = await redraw(env, id, "admin"); note = r.ok ? (r.winner ? "New winner picked: " + r.winner.name : "No other eligible entries") : r.reason;
    } else if (a === "entry" && id) {
      const act = String(f.get("act"));
      if (act === "block") await env.DB.prepare("UPDATE draw_entries SET status='blocked' WHERE id=?1 AND status='valid'").bind(id).run();
      else if (act === "unblock") await env.DB.prepare("UPDATE draw_entries SET status='valid' WHERE id=?1 AND status IN ('blocked','disqualified')").bind(id).run();
      else if (act === "verify") await env.DB.prepare("UPDATE draw_entries SET comment_manual=1 WHERE id=?1").bind(id).run();
      else if (act === "unverify") await env.DB.prepare("UPDATE draw_entries SET comment_manual=0 WHERE id=?1").bind(id).run();
      else if (act === "note") await env.DB.prepare("UPDATE draw_entries SET notes=?2 WHERE id=?1").bind(id, clean(f.get("notes"), 500)).run();
      else if (act === "delete") await env.DB.prepare("DELETE FROM draw_entries WHERE id=?1 AND status<>'winner'").bind(id).run();
      note = "Entry updated";
    }
  } catch (e) { note = "Could not save. Run npm run db:draw once. (" + String(e.message || e).slice(0, 80) + ")"; }
  return back(request, f, to, note);
}

export async function onRequestGet({ request, env }) {
  const u = new URL(request.url), msg = u.searchParams.get("msg");
  let body;
  try {
    const ld = await getLd(env), cur = await currentDraw(env);
    const { results: draws } = await env.DB.prepare("SELECT * FROM draws ORDER BY closes_at DESC LIMIT 30").all();
    const pend = draws.filter((d) => d.status === "open" && fromSql(d.closes_at) <= Date.now())[0];
    const sel = draws.find((d) => d.id === parseInt(u.searchParams.get("draw"), 10)) || pend || draws.find((d) => d.id === cur.id) || draws[0];
    const entries = (await env.DB.prepare("SELECT * FROM draw_entries WHERE draw_id=?1 ORDER BY id DESC LIMIT 500").bind(sel.id).all()).results;
    const live = entries.filter((e) => e.status === "valid" || e.status === "winner"), ver = live.filter((e) => e.comment_ok || e.comment_manual).length;
    const kira = Number(ld.ld_kira_seen) ? Math.round((Date.now() - Number(ld.ld_kira_seen)) / 60000) : null;
    const closed = fromSql(sel.closes_at) <= Date.now();
    const hid = `<input type="hidden" name="draw" value="${sel.id}"><input type="hidden" name="back" value="${esc(TO + "?draw=" + sel.id)}">`;
    const wa = (e, t) => "https://wa.me/91" + e.phone_key + "?text=" + encodeURIComponent(t);

    const lastWon = draws.find((d) => d.status === "drawn" && d.prize_status !== "delivered");
    const banner = lastWon && lastWon.id !== sel.id ? `<div class="ok">Latest winner: <b>${esc(lastWon.winner_name)}</b> (week ending ${esc(lastWon.week)}), follow-up: ${esc(lastWon.prize_status)}. <a href="${TO}?draw=${lastWon.id}">Open this draw</a></div>` : "";
    const winner = sel.status === "drawn" ? entries.find((e) => e.id === sel.winner_entry) : null;
    const winBox = winner ? `<div class="pl" style="border-color:#1f5a38"><h2 style="margin-top:0">Winner: ${esc(winner.name)} <span class="s s-won">winner</span></h2>
<p>Phone <a href="tel:${esc(winner.phone)}">${esc(winner.phone)}</a> · <a target="_blank" rel="noopener" href="${esc(wa(winner, "Hi " + winner.name.split(" ")[0] + ", congratulations! You won this week's ScaleAra lucky draw: " + sel.prize + ". Tell us a good time to talk and we will start your free demo."))}">WhatsApp the winner</a> · Instagram <a target="_blank" rel="noopener" href="https://instagram.com/${esc(winner.ig_handle)}">@${esc(winner.ig_handle)}</a></p>
<p class="muted">Business: ${esc(winner.business)}${winner.city ? ", " + esc(winner.city) : ""} · Needs: ${esc(winner.need)}${winner.details ? " · " + esc(winner.details) : ""}</p>
<p class="muted">Picked ${esc(sel.drawn_at)} UTC by ${esc(sel.drawn_by)} from ${sel.pool_size} of ${sel.entries_total} entries (${esc(sel.pool_rule)}). Before you announce: open the winner's profile and check that they really follow @scaleara. If not, press Redraw.</p>
<form method="post" class="row" onsubmit="return confirm('Disqualify this winner and pick another one?')">${hid}<input type="hidden" name="id" value="${sel.id}"><button class="del" name="action" value="redraw">Winner not valid: redraw</button></form></div>` : "";

    const drawCard = `<form method="post" class="pl">${hid}<input type="hidden" name="id" value="${sel.id}">
<h2 style="margin-top:0">Week ending ${esc(sel.week)} <span class="s ${sel.status === "drawn" ? "s-won" : "s-new"}">${esc(sel.status)}</span></h2>
<p class="muted">Closes ${esc(istLabel(fromSql(sel.closes_at)))} IST · ${live.length} entries · ${ver} comment-verified${sel.verified_at ? " (checked " + esc(sel.verified_at) + " UTC)" : " (not checked yet)"}</p>
<div class="g"><div class="f"><label>Prize shown on the website</label><input name="prize" value="${esc(sel.prize)}" maxlength="160" style="width:100%"></div>
<div class="f"><label>Instagram reel / post link for this draw</label><input name="post_url" value="${esc(sel.post_url)}" placeholder="https://www.instagram.com/reel/..." style="width:100%"></div>
<div><label>Instagram media id (KIRA fills this itself)</label><input name="media_id" value="${esc(sel.media_id)}" inputmode="numeric" style="width:100%"></div>
<div><label>Winner follow-up</label><select name="prize_status">${["pending", "contacted", "delivered"].map((x) => `<option${x === sel.prize_status ? " selected" : ""}>${x}</option>`).join("")}</select></div></div>
<label style="margin:0 0 12px"><input type="checkbox" name="public"${sel.public ? " checked" : ""}> Show this draw's winner on the website</label>
<div class="row"><button class="pri" name="action" value="draw_save">Save</button>
${sel.status === "open" ? `<button class="del" name="action" value="draw_now" onclick="return confirm('Pick the winner now? This cannot be undone (you can redraw if the winner is not valid).')">${closed ? "Draw winner now" : "Draw early"}</button>${closed ? "" : '<label style="margin:0"><input type="checkbox" name="early"> yes, close early</label>'}` : ""}</div></form>`;

    const rows = entries.map((e) => {
      const st = e.status === "winner" ? "s-won" : e.status === "valid" ? "s-new" : "s-lost", ig = e.comment_ok ? "IG comment ✓" : e.comment_manual ? "marked ✓ by you" : "not verified";
      const act = (name, label, cls = "") => `<button class="${cls}" name="act" value="${name}">${label}</button>`;
      return `<tr><td class="muted">#${e.id}<br>${esc(e.created_at.slice(5, 16))}</td><td><b>${esc(e.name)}</b><br><span class="s ${st}">${esc(e.status)}</span></td>
<td><a href="tel:${esc(e.phone)}">${esc(e.phone)}</a><br><a target="_blank" rel="noopener" href="${esc(wa(e, "Hi " + e.name.split(" ")[0] + ", this is ScaleAra about the lucky draw."))}">WhatsApp</a>${e.email ? `<br><span class="muted">${esc(e.email)}</span>` : ""}</td>
<td><a target="_blank" rel="noopener" href="https://instagram.com/${esc(e.ig_handle)}">@${esc(e.ig_handle)}</a><br><span class="muted">follow ✓ like ✓ comment ✓ (their word)</span><br><span class="${e.comment_ok || e.comment_manual ? "" : "muted"}">${ig}</span></td>
<td>${esc(e.business)}${e.city ? "<br><span class=\"muted\">" + esc(e.city) + "</span>" : ""}</td><td>${esc(e.need)}<div class="m">${esc(e.details)}</div></td>
<td><form method="post">${hid}<input type="hidden" name="action" value="entry"><input type="hidden" name="id" value="${e.id}">
<input name="notes" value="${esc(e.notes)}" placeholder="note" maxlength="500" style="width:130px"><button name="act" value="note">Save</button><br>
${e.comment_manual ? act("unverify", "Unmark ✓") : act("verify", "Mark comment ✓")} ${e.status === "valid" ? act("block", "Block", "del") : e.status !== "winner" ? act("unblock", "Allow") : ""} ${e.status !== "winner" ? `<button class="del" name="act" value="delete" onclick="return confirm('Delete this entry?')">Delete</button>` : ""}</form></td></tr>`;
    }).join("");

    const hist = draws.map((d) => `<tr><td><a href="${TO}?draw=${d.id}">${esc(d.week)}</a></td><td>${esc(d.status)}</td><td>${d.status === "drawn" ? esc(d.winner_name) + (d.winner_biz ? ", " + esc(d.winner_biz) : "") : "-"}</td><td>${esc(d.prize_status)}</td><td>${d.pool_size || ""}/${d.entries_total || ""}</td></tr>`).join("");

    body = `<h1>Weekly lucky draw</h1><p class="muted">One free demo for one winner every week. People follow @scaleara, like and comment on the reel, then fill the entry form at <a href="/lucky-draw" target="_blank" rel="noopener">/lucky-draw</a>. Entries are also saved as leads.</p>${msg ? `<div class="ok">${esc(msg)}</div>` : ""}${banner}
<div class="cards"><div class="card"><b>${live.length}</b><span>Entries (this draw)</span></div><div class="card"><b>${ver}</b><span>Comment verified</span></div>
<div class="card"><b>${ld.ld_on === "1" ? "ON" : "OFF"}</b><span>Public draw</span></div><div class="card"><b>${kira === null ? "never" : kira < 120 ? kira + " min ago" : "stale"}</b><span>KIRA last checked in</span></div></div>
${winBox}${drawCard}
<div class="bar"><a class="on" href="${TO}?draw=${sel.id}">Entries</a><a href="/admin/draw-entries.csv?draw=${sel.id}">Download CSV (this draw)</a><a href="/admin/draw-entries.csv">Download CSV (all draws)</a></div>
<div class="w"><table><tr><th>#</th><th>Name</th><th>Contact</th><th>Instagram</th><th>Business</th><th>Needs</th><th></th></tr>${rows || '<tr><td colspan="7" class="muted">No entries yet.</td></tr>'}</table></div>
<h2>Settings</h2><form method="post" class="pl">${hid}<input type="hidden" name="action" value="settings"><div class="g">
<div class="f"><label>Prize text (shown on the website)</label><input name="prize" value="${esc(ld.ld_prize)}" maxlength="160" style="width:100%"></div>
<div><label>Draw closes on</label><select name="dow">${DAYS.map((x, i) => `<option value="${i}"${String(i) === ld.ld_close_dow ? " selected" : ""}>${x}</option>`).join("")}</select></div>
<div><label>Closing time (IST, 24 hour)</label><input name="time" value="${esc(ld.ld_close_time)}" placeholder="20:00" style="width:100%"></div>
<div class="f"><label>Default reel link (used when a new week starts)</label><input name="reel" value="${esc(ld.ld_reel_url)}" placeholder="https://www.instagram.com/reel/..." style="width:100%"></div></div>
<label style="margin:0 0 8px"><input type="checkbox" name="on"${ld.ld_on === "1" ? " checked" : ""}> Lucky draw is ON (entry form open)</label>
<label style="margin:0 0 12px"><input type="checkbox" name="auto"${ld.ld_auto === "1" ? " checked" : ""}> If nobody draws within 6 hours after closing, let the website pick the winner by itself</label>
<div class="row"><button class="pri" type="submit">Save settings</button></div></form>
<h2>All draws</h2><div class="w"><table style="min-width:520px"><tr><th>Week ending</th><th>Status</th><th>Winner</th><th>Follow-up</th><th>Pool/entries</th></tr>${hist}</table></div>
${sel.log ? `<h2>Draw log</h2><pre class="muted" style="white-space:pre-wrap">${esc(sel.log)}</pre>` : ""}`;
  } catch (e) {
    body = `<h1>Weekly lucky draw</h1><div class="err">The lucky draw tables are missing. Run <code>npm run db:draw</code> once, then reload. (${esc(e.message)})</div>`;
  }
  return page("Lucky draw", "draw", body);
}
