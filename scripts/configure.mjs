// Usage: node scripts/configure.mjs 919876543210   (country code + number, digits only)
import { readdirSync, readFileSync, writeFileSync, statSync } from "node:fs";
import { join } from "node:path";
const num = (process.argv[2] || "").replace(/\D/g, "");
if (num.length < 11) { console.error("Give the number with country code, e.g. 919876543210"); process.exit(1); }
const walk = (d) => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
let c = 0;
for (const f of walk("public").filter((f) => f.endsWith(".html"))) {
  const t = readFileSync(f, "utf8");
  if (t.includes("91XXXXXXXXXX")) { writeFileSync(f, t.replaceAll("91XXXXXXXXXX", num)); c++; }
}
console.log(`WhatsApp number set in ${c} file(s).`);
