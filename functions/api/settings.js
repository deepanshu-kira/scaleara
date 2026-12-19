// GET /api/settings: public contact details + social links (never includes the private notification email).
import { getSettings, SOCIALS } from "../_lib/settings.js";
export async function onRequestGet({ env }) {
  const s = await getSettings(env);
  const out = { email: s.email, whatsapp: s.whatsapp, waMessage: s.wa_message, waFloat: s.wa_float === "1", socials: SOCIALS.filter((x) => s[x[0]]).map((x) => ({ key: x[0], label: x[1], url: s[x[0]] })) };
  return new Response(JSON.stringify(out), { headers: { "Content-Type": "application/json", "Cache-Control": "public, max-age=60" } });
}
