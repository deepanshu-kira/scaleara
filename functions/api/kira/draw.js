// KIRA <-> website bridge for the lucky draw (Bearer KIRA_KEY).
// GET  -> draws that need attention + their entries (Instagram handle and self-declared steps only: KIRA never gets phone numbers here).
// POST -> {action:"verify"|"set_media"|"draw"|"seen"} ... KIRA checks who really commented on the Instagram reel, then asks the website to pick.
import { kiraAuth, kjson } from "../../_lib/kira.js";
import { currentDraw, fromSql, getLd, mailWinner, pickWinner, redraw, setLd, toSql } from "../../_lib/luckydraw.js";

export async function onRequestGet({ request, env }) {
  const bad = await kiraAuth(request, env); if (bad) return bad;
  await setLd(env, "ld_kira_seen", String(Date.now()));
  const ld = await getLd(env), cur = await currentDraw(env);
  const { results } = await env.DB.prepare("SELECT * FROM draws WHERE status='open' OR drawn_at > datetime('now','-3 days') ORDER BY closes_at DESC LIMIT 5").all();
  const draws = [];
  for (const d of results) {
    const entries = (await env.DB.prepare("SELECT id,ig_handle,followed,liked,commented,comment_ok,comment_manual,status,created_at FROM draw_entries WHERE draw_id=?1 ORDER BY id LIMIT 2000").bind(d.id).all()).results;
    draws.push({ id: d.id, week: d.week, status: d.status, prize: d.prize, starts_at: fromSql(d.starts_at), closes_at: fromSql(d.closes_at), post_url: d.post_url, media_id: d.media_id, verified_at: d.verified_at ? fromSql(d.verified_at) : 0,
      winner: d.status === "drawn" ? { name: d.winner_name, handle: d.winner_handle, biz: d.winner_biz, rule: d.pool_rule, pool: d.pool_size, total: d.entries_total, at: fromSql(d.drawn_at) } : null, entries });
  }
  return kjson({ now: Date.now(), on: ld.ld_on === "1", current: cur.id, draws });
}

export async function onRequestPost({ request, env }) {
  const bad = await kiraAuth(request, env); if (bad) return bad;
  let b; try { b = await request.json(); } catch { return kjson({ ok: false, error: "bad json" }, 400); }
  await setLd(env, "ld_kira_seen", String(Date.now()));
  const id = Number(b.draw_id) || 0;
  const d = id ? await env.DB.prepare("SELECT * FROM draws WHERE id=?1").bind(id).first() : null;
  if (b.action === "seen") return kjson({ ok: true });
  if (!d) return kjson({ ok: false, error: "draw not found" }, 404);

  if (b.action === "set_media") {
    const media = String(b.media_id || ""), url = String(b.post_url || "");
    if (!/^\d{5,25}$/.test(media) || !/^https:\/\/(www\.)?instagram\.com\//i.test(url) || url.length > 300) return kjson({ ok: false, error: "bad media" }, 422);
    await env.DB.prepare("UPDATE draws SET media_id=?2, post_url=?3 WHERE id=?1").bind(id, media, url).run();
    return kjson({ ok: true });
  }

  if (b.action === "verify") { // handles = every Instagram username that commented on the draw reel
    if (d.status !== "open") return kjson({ ok: false, error: "draw is not open" }, 409);
    const seen = new Set((Array.isArray(b.handles) ? b.handles : []).slice(0, 20000).map((h) => String(h).toLowerCase().replace(/^@/, "")));
    const rows = (await env.DB.prepare("SELECT id,ig_handle FROM draw_entries WHERE draw_id=?1").bind(id).all()).results;
    const ok = rows.filter((r) => seen.has(r.ig_handle)).map((r) => r.id);
    const stmts = [env.DB.prepare("UPDATE draw_entries SET comment_ok=0 WHERE draw_id=?1").bind(id)];
    for (let i = 0; i < ok.length; i += 80) stmts.push(env.DB.prepare(`UPDATE draw_entries SET comment_ok=1 WHERE draw_id=?1 AND id IN (${ok.slice(i, i + 80).map((_, j) => "?" + (j + 2)).join(",")})`).bind(id, ...ok.slice(i, i + 80)));
    stmts.push(env.DB.prepare("UPDATE draws SET verified_at=?2, verified_count=?3 WHERE id=?1").bind(id, toSql(Date.now()), ok.length));
    await env.DB.batch(stmts);
    return kjson({ ok: true, matched: ok.length, total: rows.length });
  }

  if (b.action === "redraw") { // Boss tapped "Winner valid nahi" in Telegram
    const r = await redraw(env, id, "KIRA");
    if (!r.ok) return kjson({ ok: false, error: r.reason }, 409);
    if (r.empty || !r.winner) return kjson({ ok: true, empty: true, entries: r.draw ? r.draw.entries_total : 0 });
    const w = r.winner;
    await mailWinner(env, new URL(request.url).origin, r.draw, w).catch(() => {});
    return kjson({ ok: true, winner: { entry: w.id, name: w.name, phone: w.phone, handle: w.ig_handle, business: w.business, need: w.need, city: w.city, details: w.details }, rule: r.draw.pool_rule, pool: r.draw.pool_size, total: r.draw.entries_total });
  }

  if (b.action === "draw") {
    if (fromSql(d.closes_at) > Date.now()) return kjson({ ok: false, error: "draw has not closed yet" }, 409);
    const r = await pickWinner(env, id, "KIRA");
    if (!r.ok) return kjson({ ok: false, error: r.reason }, 409);
    if (r.empty) return kjson({ ok: true, empty: true, entries: r.draw.entries_total });
    const w = r.winner;
    await mailWinner(env, new URL(request.url).origin, r.draw, w).catch(() => {});
    // Boss's own bot gets the full contact so it can tell him on Telegram; the public page only ever shows a short name and a masked handle.
    return kjson({ ok: true, winner: { entry: w.id, name: w.name, phone: w.phone, handle: w.ig_handle, business: w.business, need: w.need, city: w.city, details: w.details }, rule: r.draw.pool_rule, pool: r.draw.pool_size, total: r.draw.entries_total });
  }
  return kjson({ ok: false, error: "unknown action" }, 400);
}
