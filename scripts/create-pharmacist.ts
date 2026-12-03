/**
 * Creates a pharmacist account (or upgrades an existing account to pharmacist).
 * Public sign-up only ever creates customers, so this is the only way to get
 * access to the prescription review dashboard.
 *
 *   npm run create-pharmacist -- --email pharma@example.com --name "Priya Nair" \
 *     --reg "MSPC-123456" --password "S3cure-pass"
 *
 * Uses DATABASE_URL / DATABASE_AUTH_TOKEN when set, otherwise ./data/saltwise.db.
 */
import { parseArgs } from "node:util";
import { createUser, findUserByEmail, promoteToPharmacist } from "@/server/users";
import { validateEmail, validateName, validatePassword } from "@/lib/validation";

const { values } = parseArgs({
  options: {
    email: { type: "string" },
    name: { type: "string" },
    reg: { type: "string" },
    password: { type: "string" },
  },
});

function fail(message: string): never {
  console.error(`✗ ${message}`);
  console.error('  Usage: npm run create-pharmacist -- --email <email> --name "<full name>" --reg <council reg. no.> --password <password>');
  process.exit(1);
}

async function main() {
  const email = values.email ?? "";
  const regNo = (values.reg ?? "").trim();
  if (validateEmail(email)) fail(validateEmail(email)!);
  if (regNo.length < 3) fail("--reg (pharmacy council registration number) is required");

  const existing = await findUserByEmail(email);
  if (existing) {
    if (values.password && validatePassword(values.password)) fail(validatePassword(values.password)!);
    await promoteToPharmacist(email, regNo, values.password);
    console.log(`✓ ${existing.email} is now a pharmacist (Reg. ${regNo})${values.password ? " — password updated" : ""}`);
    return;
  }

  const name = values.name ?? "";
  const password = values.password ?? "";
  if (validateName(name)) fail(`--name: ${validateName(name)}`);
  if (validatePassword(password)) fail(`--password: ${validatePassword(password)}`);

  await createUser({ email, name, password, role: "pharmacist", pharmacistRegNo: regNo });
  console.log(`✓ Created pharmacist ${email} (Reg. ${regNo}). Sign in and open /pharmacist.`);
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
