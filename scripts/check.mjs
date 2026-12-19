// Finds placeholders you forgot to replace. Usage: node scripts/check.mjs [--strict]
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
const checks = [
  [/91XXXXXXXXXX/, "WhatsApp number not set (run: npm run configure -- 919876543210)"],
  [/₹XX,XXX/, "Pricing placeholder (₹XX,XXX)"],
  [/\[DATE\]/, "[DATE] in legal pages"],
  [/Add a real client review here/, "Testimonial placeholder"],
  [/Client name/, "Work card placeholder (Client name)"],
  [/hello@scaleara\.com/, "Old email still present"],
  [/PASTE_YOUR_DATABASE_ID_HERE/, "D1 database_id missing in wrangler.toml"],
];
const walk = (d) => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
let n = 0;
for (const f of [...walk("public"), "wrangler.toml"]) {
  if (!/\.(html|toml|txt|xml)$/.test(f)) continue;
  const t = readFileSync(f, "utf8");
  for (const [re, msg] of checks) if (re.test(t)) { console.log(`• ${f}: ${msg}`); n++; }
}
console.log(n ? `\n${n} item(s) to fix before launch.` : "All good. No placeholders found.");
if (n && process.argv.includes("--strict")) process.exit(1);
