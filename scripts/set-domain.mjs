// Switch every URL to your own domain: node scripts/set-domain.mjs https://yourdomain.com
import { readdirSync, readFileSync, writeFileSync, statSync } from "node:fs";
import { join } from "node:path";
const to = (process.argv[2] || "").replace(/\/+$/, "");
if (!/^https:\/\/[a-z0-9.-]+\.[a-z]{2,}$/i.test(to)) { console.error("Usage: node scripts/set-domain.mjs https://yourdomain.com"); process.exit(1); }
const walk = (d) => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
let c = 0;
for (const f of walk("public").filter((f) => /\.(html|xml|txt)$/.test(f))) {
  const t = readFileSync(f, "utf8");
  const n = t.replaceAll("https://scaleara.pages.dev", to);
  if (n !== t) { writeFileSync(f, n); c++; }
}
console.log(`Domain set to ${to} in ${c} file(s).`);
