// Validates src/data/medicines.json against the rules in SPEC.md.
// Run with: npm run validate:data
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const medicines = JSON.parse(
  readFileSync(path.join(root, "src/data/medicines.json"), "utf8"),
);

const CATEGORIES = [
  "Diabetes",
  "Cardiac & BP",
  "Gastro",
  "Antibiotics",
  "Thyroid",
  "Allergy",
];

const FIELDS = {
  id: "string",
  brandName: "string",
  manufacturer: "string",
  saltComposition: "string",
  category: "string",
  packSize: "string",
  brandedMrp: "number",
  genericName: "string",
  genericManufacturer: "string",
  genericPrice: "number",
  requiresPrescription: "boolean",
  isChronic: "boolean",
  unitsPerPack: "number",
  dosesPerDay: "number",
  uses: "string",
};

const errors = [];
const ids = new Set();
const genericBySalt = new Map();

if (medicines.length !== 40) {
  errors.push(`Expected 40 medicines, found ${medicines.length}`);
}

for (const med of medicines) {
  const label = med.brandName ?? med.id ?? "(unknown)";

  for (const [field, type] of Object.entries(FIELDS)) {
    if (typeof med[field] !== type) {
      errors.push(`${label}: "${field}" should be ${type}`);
    } else if (type === "string" && med[field].trim() === "") {
      errors.push(`${label}: "${field}" is empty`);
    }
  }

  if (ids.has(med.id)) errors.push(`${label}: duplicate id "${med.id}"`);
  ids.add(med.id);

  if (!CATEGORIES.includes(med.category)) {
    errors.push(`${label}: unknown category "${med.category}"`);
  }

  const discount = 1 - med.genericPrice / med.brandedMrp;
  if (discount < 0.5 || discount > 0.8) {
    errors.push(
      `${label}: generic is ${(discount * 100).toFixed(1)}% cheaper (must be 50–80%)`,
    );
  }

  if (!(med.unitsPerPack > 0) || !(med.dosesPerDay > 0)) {
    errors.push(`${label}: unitsPerPack and dosesPerDay must be positive`);
  }

  const saltKey = med.saltComposition.toLowerCase().replace(/\s+/g, " ").trim();
  const existing = genericBySalt.get(saltKey);
  if (existing && existing !== med.genericName) {
    errors.push(
      `${label}: same salt as another brand but different generic ("${existing}" vs "${med.genericName}")`,
    );
  }
  genericBySalt.set(saltKey, med.genericName);
}

const byCategory = Object.fromEntries(
  CATEGORIES.map((c) => [c, medicines.filter((m) => m.category === c).length]),
);

if (errors.length > 0) {
  console.error(`✗ medicines.json has ${errors.length} problem(s):`);
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}

const discounts = medicines.map((m) => 1 - m.genericPrice / m.brandedMrp);
console.log(`✓ ${medicines.length} medicines valid`);
console.log(`  by category: ${JSON.stringify(byCategory)}`);
console.log(
  `  generic discount range: ${(Math.min(...discounts) * 100).toFixed(1)}% – ${(Math.max(...discounts) * 100).toFixed(1)}%`,
);
console.log(`  distinct salts: ${genericBySalt.size}`);
