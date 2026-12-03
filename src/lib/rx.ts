import type { CartLine, PrescriptionRecord } from "@/types";
import { getMedicine } from "./medicines";
import { saltKey } from "./salt";

/** An approved prescription covers orders for 6 months from the date it was written. */
export const RX_VALIDITY_DAYS = 180;
export const RX_VALIDITY_MS = RX_VALIDITY_DAYS * 24 * 60 * 60 * 1000;

export type RxLineStatus =
  | { state: "covered"; prescription: PrescriptionRecord }
  | { state: "pending"; prescription: PrescriptionRecord }
  | { state: "uncovered"; rejected: PrescriptionRecord | null };

function saltsOf(medicineIds: string[]): Set<string> {
  const salts = new Set<string>();
  for (const id of medicineIds) {
    const medicine = getMedicine(id);
    if (medicine) salts.add(saltKey(medicine.saltComposition));
  }
  return salts;
}

export function isActiveApproval(p: PrescriptionRecord, now: number): boolean {
  return p.status === "approved" && p.validUntil !== null && p.validUntil > now;
}

/**
 * Works out, for every prescription-only line in the cart, whether a pharmacist has
 * verified it. Coverage is by salt + strength, so a prescription approved for
 * "Telma 40" also covers its identical generic (and Telmikind 40) — that is what
 * makes generic substitution legal.
 */
export function rxCoverage(
  lines: CartLine[],
  prescriptions: PrescriptionRecord[],
  now: number = Date.now(),
): Map<string, RxLineStatus> {
  const approved = prescriptions
    .filter((p) => isActiveApproval(p, now))
    .map((p) => ({ p, salts: saltsOf(p.approvedMedicineIds) }));
  const pending = prescriptions
    .filter((p) => p.status === "pending")
    .map((p) => ({ p, salts: saltsOf(p.requestedMedicineIds) }));
  const rejected = prescriptions
    .filter((p) => p.status === "rejected")
    .map((p) => ({ p, salts: saltsOf(p.requestedMedicineIds) }));

  const result = new Map<string, RxLineStatus>();
  for (const line of lines) {
    if (!line.medicine.requiresPrescription) continue;
    const key = saltKey(line.medicine.saltComposition);

    const cover = approved.find((a) => a.salts.has(key));
    if (cover) {
      result.set(line.medicineId, { state: "covered", prescription: cover.p });
      continue;
    }
    const wait = pending.find((a) => a.salts.has(key));
    if (wait) {
      result.set(line.medicineId, { state: "pending", prescription: wait.p });
      continue;
    }
    const lastRejected = rejected.find((a) => a.salts.has(key))?.p ?? null;
    result.set(line.medicineId, { state: "uncovered", rejected: lastRejected });
  }
  return result;
}

export const REJECTION_REASONS = [
  "Prescription is unclear or illegible",
  "Prescription is older than 6 months",
  "Requested medicine is not on the prescription",
  "Doctor's signature or registration number is missing",
  "Not a valid prescription document",
  "Other",
] as const;
