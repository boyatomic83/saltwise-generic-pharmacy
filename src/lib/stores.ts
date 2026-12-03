import type { CartItem, Medicine, Variant } from "@/types";
import { getMedicine, SAMPLE_CHRONIC_PRESCRIPTION } from "./medicines";
import { defaultQuantity } from "./pricing";
import { createPersistedStore } from "./storage";

export const MAX_QUANTITY = 20;

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null;

const clampQuantity = (q: number) => Math.min(MAX_QUANTITY, Math.max(1, Math.round(q)));

/* ------------------------------------------------------------------ cart */

export const cartStore = createPersistedStore<CartItem[]>("saltwise:cart:v1", [], (stored) => {
  if (!Array.isArray(stored)) return [];
  const seen = new Set<string>();
  const items: CartItem[] = [];
  for (const entry of stored) {
    if (!isObject(entry)) continue;
    const { medicineId, variant, quantity } = entry;
    if (typeof medicineId !== "string" || !getMedicine(medicineId) || seen.has(medicineId)) continue;
    if (variant !== "branded" && variant !== "generic") continue;
    if (typeof quantity !== "number" || !Number.isFinite(quantity)) continue;
    seen.add(medicineId);
    items.push({ medicineId, variant, quantity: clampQuantity(quantity) });
  }
  return items;
});

export type AddOutcome = "added" | "incremented" | "switched" | "max";

export function addToCart(medicine: Medicine, variant: Variant): AddOutcome {
  let outcome: AddOutcome = "added";
  cartStore.setState((items) => {
    const existing = items.find((i) => i.medicineId === medicine.id);
    if (!existing) {
      return [...items, { medicineId: medicine.id, variant, quantity: defaultQuantity(medicine) }];
    }
    if (existing.variant !== variant) {
      outcome = "switched";
      return items.map((i) => (i.medicineId === medicine.id ? { ...i, variant } : i));
    }
    if (existing.quantity >= MAX_QUANTITY) {
      outcome = "max";
      return items;
    }
    outcome = "incremented";
    return items.map((i) =>
      i.medicineId === medicine.id ? { ...i, quantity: clampQuantity(i.quantity + 1) } : i,
    );
  });
  return outcome;
}

export function setVariant(medicineId: string, variant: Variant) {
  cartStore.setState((items) =>
    items.map((i) => (i.medicineId === medicineId ? { ...i, variant } : i)),
  );
}

export function setQuantity(medicineId: string, quantity: number) {
  cartStore.setState((items) =>
    items.map((i) => (i.medicineId === medicineId ? { ...i, quantity: clampQuantity(quantity) } : i)),
  );
}

export function removeFromCart(medicineId: string) {
  cartStore.setState((items) => items.filter((i) => i.medicineId !== medicineId));
}

export function switchAllToGeneric() {
  cartStore.setState((items) => items.map((i) => ({ ...i, variant: "generic" as const })));
}

export function clearCart() {
  cartStore.setState([]);
}

/** Replaces the cart with 4 branded chronic medicines at a 30-day supply. */
export function loadSampleChronicPrescription() {
  const items: CartItem[] = [];
  for (const { id } of SAMPLE_CHRONIC_PRESCRIPTION) {
    const medicine = getMedicine(id);
    if (medicine) {
      items.push({ medicineId: id, variant: "branded", quantity: defaultQuantity(medicine) });
    }
  }
  cartStore.setState(items);
}
