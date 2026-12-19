// Login for everything under /admin: username + password form, signed HttpOnly cookie session.
// Secrets: ADMIN_PASSWORD (required), ADMIN_USER (optional, default "admin"), SESSION_SECRET (optional extra salt).
import { esc } from "../_lib/ui.js";

const enc = new TextEncoder();
const COOKIE = "__Host-sa_admin";
const TTL = 60 * 60 * 12; // 12 hours

const b64u = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
async function hmac(key, msg) {
  const k = await crypto.subtle.importKey("raw", enc.encode(key), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return b64u(await crypto.subtle.sign("HMAC", k, enc.encode(msg)));
}
function same(a, b) {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}
const eq = async (a, b) => same(await hmac("cmp", a), await hmac("cmp", b));
const secret = (env) => env.ADMIN_PASSWORD + "|" + (env.SESSION_SECRET || "");

async function makeToken(env) {
  const exp = Math.floor(Date.now() / 1000) + TTL;
  return `${exp}.${await hmac(secret(env), "session|" + exp)}`;
}
async function validToken(env, token) {
  const [exp, sig] = String(token || "").split(".");
  if (!exp || !sig || Number(exp) < Date.now() / 1000) return false;
  return same(sig, await hmac(secret(env), "session|" + exp));
}
const getCookie = (request) => (request.headers.get("Cookie") || "").split(/;\s*/).find((c) => c.startsWith(COOKIE + "="))?.slice(COOKIE.length + 1);
const cookie = (v, age) => `${COOKIE}=${v}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${age}`;

const loginPage = (msg, status = 200) => new Response(`<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Admin login – ScaleAra</title>
<style>body{background:#0d0b0a;color:#f1ebe3;font:16px/1.5 Arial,sans-serif;display:grid;place-items:center;min-height:100vh;margin:0}form{width:min(360px,92vw);background:#171412;border:1px solid #2a2521;border-radius:10px;padding:28px}
h1{margin:0 0 4px;font-size:26px}h1 i{font-style:normal;color:#ff5a2c}p{color:#948b82;margin:0 0 20px;font-size:14px}label{display:block;font-size:13px;color:#948b82;margin:12px 0 4px}
input{width:100%;padding:11px;background:#0d0b0a;color:#f1ebe3;border:1px solid #2a2521;border-radius:6px;font:inherit}button{margin-top:20px;width:100%;padding:12px;border:0;border-radius:999px;background:#ff5a2c;color:#160905;font:inherit;font-weight:700;cursor:pointer}.e{background:#3a1713;border:1px solid #7a2a22;padding:9px 12px;border-radius:6px;margin-bottom:8px;font-size:14px}</style></head>
<body><form method="post" action="/admin/login"><h1>Scale<i>Ara</i></h1><p>Admin login</p>${msg ? `<div class="e" role="alert">${esc(msg)}</div>` : ""}
<label for="u">Username</label><input id="u" name="user" autocomplete="username" required autofocus>
<label for="p">Password</label><input id="p" name="pass" type="password" autocomplete="current-password" required>
<button type="submit">Log in</button></form></body></html>`, { status, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } });

async function ipHash(request) {
  const d = await crypto.subtle.digest("SHA-256", enc.encode("login|" + (request.headers.get("CF-Connecting-IP") || "unknown")));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join("").slice(0, 32);
}

export async function onRequest({ request, env, next }) {
  if (!env.ADMIN_PASSWORD) return new Response("Set the ADMIN_PASSWORD secret first (see README).", { status: 503 });
  const url = new URL(request.url);
  const post = request.method === "POST";

  if (post) { // CSRF: same-origin only
    const o = request.headers.get("Origin");
    if (!o || new URL(o).host !== url.host) return new Response("Forbidden", { status: 403 });
  }

  if (url.pathname === "/admin/login") {
    if (!post) return loginPage("");
    const f = await request.formData();
    const h = await ipHash(request);
    let blocked = false;
    try {
      const r = await env.DB.prepare("SELECT COUNT(*) c FROM login_attempts WHERE ip_hash=?1 AND created_at > datetime('now','-15 minutes')").bind(h).first();
      blocked = r && r.c >= 5;
    } catch {}
    if (blocked) return loginPage("Too many failed attempts. Try again in 15 minutes.", 429);
    const okUser = await eq(String(f.get("user") || ""), env.ADMIN_USER || "admin");
    const okPass = await eq(String(f.get("pass") || ""), env.ADMIN_PASSWORD);
    if (!(okUser && okPass)) {
      try { await env.DB.prepare("INSERT INTO login_attempts (ip_hash) VALUES (?1)").bind(h).run(); await env.DB.prepare("DELETE FROM login_attempts WHERE created_at < datetime('now','-1 day')").run(); } catch {}
      return loginPage("Wrong username or password.", 401);
    }
    return new Response(null, { status: 303, headers: { Location: "/admin", "Set-Cookie": cookie(await makeToken(env), TTL), "Cache-Control": "no-store" } });
  }

  if (url.pathname === "/admin/logout" && post) {
    return new Response(null, { status: 303, headers: { Location: "/admin/login", "Set-Cookie": cookie("", 0) } });
  }

  if (!(await validToken(env, getCookie(request)))) {
    return new Response(null, { status: 303, headers: { Location: "/admin/login", "Cache-Control": "no-store" } });
  }

  const res = await next();
  const h = new Headers(res.headers);
  h.set("Cache-Control", "no-store");
  h.set("X-Robots-Tag", "noindex, nofollow");
  h.set("X-Frame-Options", "DENY");
  return new Response(res.body, { status: res.status, headers: h });
}
