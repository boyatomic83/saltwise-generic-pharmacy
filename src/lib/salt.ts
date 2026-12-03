import type { Category, Medicine, SortOption } from "@/types";
import { MEDICINES } from "./medicines";
import { percentOff } from "./pricing";

export interface SaltComponent {
  name: string;
  strength: string | null;
}

/** Lowercase, strip punctuation, collapse whitespace. "Pan-D" -> "pan d" */
export function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9.]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** "Pan-D" -> "pand" — lets "pand" or "glycometgp" still match. */
function compact(text: string): string {
  return normalizeText(text).replace(/[\s.]/g, "");
}

/** "Telmisartan (40mg) + Hydrochlorothiazide (12.5mg)" -> components */
export function parseSaltComposition(composition: string): SaltComponent[] {
  return composition
    .split("+")
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => {
      const match = part.match(/^(.*?)\s*\(([^)]+)\)\s*$/);
      return match
        ? { name: match[1].trim(), strength: match[2].trim() }
        : { name: part, strength: null };
    });
}

/**
 * Canonical key for a salt composition. Two medicines are therapeutically
 * identical substitutes when their keys match: same molecules, same strengths,
 * regardless of the order they are listed in.
 */
export function saltKey(composition: string): string {
  return parseSaltComposition(composition)
    .map((c) => `${normalizeText(c.name)}|${normalizeText(c.strength ?? "")}`)
    .sort()
    .join("+");
}

const SALT_KEYS = new Map(MEDICINES.map((m) => [m.id, saltKey(m.saltComposition)]));

/** Other brands in the catalogue with the exact same salt + strength. */
export function findSameSaltBrands(medicine: Medicine): Medicine[] {
  const key = SALT_KEYS.get(medicine.id);
  return MEDICINES.filter((m) => m.id !== medicine.id && SALT_KEYS.get(m.id) === key);
}

interface ScoredMedicine {
  medicine: Medicine;
  score: number;
  matchedSalt: boolean;
}

function scoreMedicine(medicine: Medicine, tokens: string[], compactQuery: string): ScoredMedicine | null {
  const brand = normalizeText(medicine.brandName);
  const brandWords = brand.split(" ");
  const salt = normalizeText(medicine.saltComposition);
  const saltWords = salt.split(" ");
  const other = normalizeText(
    [medicine.genericName, medicine.manufacturer, medicine.category, medicine.uses].join(" "),
  );

  // Punctuation/space-insensitive brand match: "pand" -> "Pan-D", "glycometgp" -> "Glycomet-GP 2"
  const compactBrand = compact(medicine.brandName);
  const exactBrand = compactBrand === compactQuery;
  const compactPrefix = compactQuery.length >= 3 && compactBrand.startsWith(compactQuery);

  let score = exactBrand ? 300 : compactPrefix ? 80 : 0;
  let matchedSalt = false;

  for (const token of tokens) {
    if (brand.startsWith(token)) score += 100;
    else if (brandWords.some((w) => w.startsWith(token))) score += 60;
    else if (saltWords.some((w) => w.startsWith(token))) {
      score += 50;
      matchedSalt = true;
    } else if (salt.includes(token)) {
      score += 30;
      matchedSalt = true;
    } else if (other.includes(token)) score += 10;
    // Every token must match somewhere, unless the whole query matched the brand compactly
    else if (!exactBrand && !compactPrefix) return null;
  }

  return { medicine, score, matchedSalt };
}

export interface SearchResult {
  medicines: Medicine[];
  /** Set when the query matched a salt shared by 2+ brands in the results. */
  saltInsight: SaltInsight | null;
}

export interface SaltInsight {
  saltComposition: string;
  brands: Medicine[];
  lowestMrp: number;
  highestMrp: number;
  genericName: string;
  genericPrice: number;
  maxPercentOff: number;
}

export function searchMedicines(
  query: string,
  category: Category | "All",
  sort: SortOption,
): SearchResult {
  const normalized = normalizeText(query);
  const tokens = normalized ? normalized.split(" ") : [];
  const compactQuery = compact(query);

  const pool = category === "All" ? MEDICINES : MEDICINES.filter((m) => m.category === category);

  let scored: ScoredMedicine[] =
    tokens.length === 0
      ? pool.map((medicine) => ({ medicine, score: 0, matchedSalt: false }))
      : pool
          .map((m) => scoreMedicine(m, tokens, compactQuery))
          .filter((s): s is ScoredMedicine => s !== null);

  scored = [...scored].sort((a, b) => {
    if (sort === "savings") return percentOff(b.medicine) - percentOff(a.medicine);
    if (sort === "price-low") return a.medicine.genericPrice - b.medicine.genericPrice;
    return b.score - a.score; // stable sort keeps catalogue order for ties
  });

  return {
    medicines: scored.map((s) => s.medicine),
    saltInsight: buildSaltInsight(scored.filter((s) => s.matchedSalt).map((s) => s.medicine)),
  };
}

function buildSaltInsight(saltMatches: Medicine[]): SaltInsight | null {
  if (saltMatches.length < 2) return null;

  const groups = new Map<string, Medicine[]>();
  for (const m of saltMatches) {
    const key = SALT_KEYS.get(m.id)!;
    groups.set(key, [...(groups.get(key) ?? []), m]);
  }

  const largest = [...groups.values()].sort((a, b) => b.length - a.length)[0];
  if (!largest || largest.length < 2) return null;

  // Compare per-unit so packs of different sizes are fair
  const cheapestGeneric = [...largest].sort(
    (a, b) => a.genericPrice / a.unitsPerPack - b.genericPrice / b.unitsPerPack,
  )[0];
  const mrps = largest.map((m) => m.brandedMrp);

  return {
    saltComposition: largest[0].saltComposition,
    brands: largest,
    lowestMrp: Math.min(...mrps),
    highestMrp: Math.max(...mrps),
    genericName: cheapestGeneric.genericName,
    genericPrice: cheapestGeneric.genericPrice,
    maxPercentOff: Math.max(...largest.map(percentOff)),
  };
}
