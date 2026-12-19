// Prints a strong random admin password: npm run admin:password
import { randomBytes } from "node:crypto";
console.log(randomBytes(18).toString("base64url"));
