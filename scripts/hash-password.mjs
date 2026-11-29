import bcrypt from "bcryptjs";

const password = process.argv[2];

if (!password || password.length < 8) {
  console.error("Usage: npm run hash-password -- \"YourStrongPassword\" (min 8 chars)");
  process.exit(1);
}

const salt = bcrypt.genSaltSync(12);
const hash = bcrypt.hashSync(password, salt);

const escaped = hash.replace(/\$/g, "\\$");

console.log("\nGenerated bcryptjs hash (12 rounds):\n");
console.log(hash);
console.log("\nPaste into local .env (escape $ as \\$ so Next.js does not expand it):");
console.log(`ADMIN_PASSWORD_HASH="${escaped}"`);
console.log("\nFor Vercel / hosting dashboard env vars (no escaping needed):");
console.log(`ADMIN_PASSWORD_HASH=${hash}\n`);
