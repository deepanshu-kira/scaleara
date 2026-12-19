// Contact + social settings stored in D1 (table: settings). Edited at /admin/settings.
export const SOCIALS = [["instagram", "Instagram", "https://instagram.com/"], ["facebook", "Facebook", "https://facebook.com/"], ["youtube", "YouTube", "https://youtube.com/@"], ["linkedin", "LinkedIn", "https://linkedin.com/company/"], ["x", "X", "https://x.com/"], ["telegram", "Telegram", "https://t.me/"]];
export const DEFAULTS = { email: "scaleara@gmail.com", whatsapp: "918887730348", wa_message: "", wa_float: "1", notify_email: "", instagram: "https://instagram.com/scaleara", facebook: "", youtube: "", linkedin: "", x: "", telegram: "" };
export async function getSettings(env) {
  const s = { ...DEFAULTS };
  try { const { results } = await env.DB.prepare("SELECT key,value FROM settings").all(); for (const r of results) if (r.key in s) s[r.key] = r.value; } catch {}
  return s;
}
// Accepts a full link or just a handle (@scaleara); returns a safe https link or "".
export function socialUrl(key, v) {
  v = String(v || "").trim(); if (!v) return "";
  if (!/^https?:\/\//i.test(v)) v = SOCIALS.find((x) => x[0] === key)[2] + v.replace(/^@/, "").replace(/^\/+/, "");
  try { const u = new URL(v); return /^https?:$/.test(u.protocol) ? u.toString() : ""; } catch { return ""; }
}
