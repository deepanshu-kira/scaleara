// KIRA dashboard <-> website: lucky draw settings and the full entry list (Bearer KIRA_KEY, same secret as draw.js).
// This is the only KIRA endpoint that returns names and phone numbers: KIRA shows them to the owner on his own dashboard and does not store them.
// GET  ?draw=<id>  -> settings, recent draws, that draw and its entries (default: the draw taking entries now)
// POST {action:"settings", prize, dow, time} | {action:"entry", id, act:"block"|"unblock"}
import { kiraAuth, kjson } from "../../_lib/kira.js";
import { currentDraw, fromSql, getLd, saveSchedule, setLd } from "../../_lib/luckydraw.js";

export async function onRequestGet({ request, env }) {
  const bad = await kiraAuth(request, env); if (bad) return bad;
  await setLd(env, "ld_kira_seen", String(Date.now()));
  const ld = await getLd(env), cur = await currentDraw(env);
  const { results: draws } = await env.DB.prepare("SELECT d.id, d.week, d.status, (SELECT COUNT(*) FROM draw_entries e WHERE e.draw_id=d.id) total FROM draws d ORDER BY d.closes_at DESC LIMIT 12").all();
  const want = Number(new URL(request.url).searchParams.get("draw")) || cur.id;
  const sel = (await env.DB.prepare("SELECT * FROM draws WHERE id=?1").bind(want).first()) || cur;
  const { results: entries } = await env.DB.prepare("SELECT id,name,phone,email,ig_handle,business,city,need,details,comment_ok,comment_manual,status,notes,created_at FROM draw_entries WHERE draw_id=?1 ORDER BY id DESC LIMIT 1000").bind(sel.id).all();
  return kjson({
    ok: true, settings: { prize: ld.ld_prize, dow: Number(ld.ld_close_dow) || 0, time: ld.ld_close_time, on: ld.ld_on === "1" }, draws,
    draw: { id: sel.id, week: sel.week, status: sel.status, prize: sel.prize, closes_at: fromSql(sel.closes_at) },
    entries: entries.map((e) => ({ ...e, created_at: fromSql(e.created_at) })),
  });
}

export async function onRequestPost({ request, env }) {
  const bad = await kiraAuth(request, env); if (bad) return bad;
  let b; try { b = await request.json(); } catch { return kjson({ ok: false, error: "bad json" }, 400); }
  if (b.action === "settings") {
    const r = await saveSchedule(env, b);
    return kjson(r, r.ok ? 200 : 422);
  }
  if (b.action === "entry") {
    const id = Number(b.id) || 0;
    if (b.act !== "block" && b.act !== "unblock") return kjson({ ok: false, error: "unknown action" }, 400);
    const sql = b.act === "block" ? "UPDATE draw_entries SET status='blocked' WHERE id=?1 AND status='valid'" : "UPDATE draw_entries SET status='valid' WHERE id=?1 AND status IN ('blocked','disqualified')";
    const r = await env.DB.prepare(sql).bind(id).run();
    return (r.meta.changes ?? 0) === 1 ? kjson({ ok: true }) : kjson({ ok: false, error: "Ye entry ab badli nahi ja sakti (winner ho ya pehle hi badal chuki)" }, 409);
  }
  return kjson({ ok: false, error: "unknown action" }, 400);
}
