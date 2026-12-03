import rawMedicines from "@/data/medicines.json";
import type { Medicine } from "@/types";

export const MEDICINES: Medicine[] = rawMedicines as Medicine[];

const BY_ID = new Map(MEDICINES.map((m) => [m.id, m]));

export function getMedicine(id: string): Medicine | undefined {
  return BY_ID.get(id);
}

/** The 4 branded chronic medicines used by "Load Sample Chronic Prescription". */
export const SAMPLE_CHRONIC_PRESCRIPTION = [
  { id: "glycomet-gp-2", condition: "Diabetes" },
  { id: "telma-40", condition: "Blood pressure" },
  { id: "rosuvas-10", condition: "Cholesterol" },
  { id: "pan-d", condition: "Acidity" },
] as const;

/** Salt searches offered on empty results and under the search bar. */
export const SUGGESTED_SALTS = [
  "Metformin",
  "Telmisartan",
  "Rosuvastatin",
  "Pantoprazole",
  "Levothyroxine",
  "Amoxicillin",
  "Fexofenadine",
  "Montelukast",
];
