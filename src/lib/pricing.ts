import type { CartLine, Medicine, Variant } from "@/types";

const DAYS_PER_MONTH = 30;
const MONTHS_PER_YEAR = 12;

const inrFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

/** ₹1,23,456 — Indian digit grouping, rounded to whole rupees. */
export function formatINR(amount: number): string {
  return inrFormatter.format(Math.round(amount));
}

export function priceOf(medicine: Medicine, variant: Variant): number {
  return variant === "generic" ? medicine.genericPrice : medicine.brandedMrp;
}

/** ₹ saved on one pack by choosing the generic. */
export function packSaving(medicine: Medicine): number {
  return medicine.brandedMrp - medicine.genericPrice;
}

export function percentOff(medicine: Medicine): number {
  return Math.round((packSaving(medicine) / medicine.brandedMrp) * 100);
}

/** Packs needed for a 30-day course at the typical daily dose. */
export function monthlySupplyPacks(medicine: Medicine): number {
  return Math.max(1, Math.ceil((DAYS_PER_MONTH * medicine.dosesPerDay) / medicine.unitsPerPack));
}

/** Chronic medicines default to a 30-day supply; acute ones to a single pack. */
export function defaultQuantity(medicine: Medicine): number {
  return medicine.isChronic ? monthlySupplyPacks(medicine) : 1;
}

/** Recurring monthly saving on a chronic medicine, based on daily dose. */
export function monthlyRecurringSaving(medicine: Medicine): number {
  return (packSaving(medicine) / medicine.unitsPerPack) * medicine.dosesPerDay * DAYS_PER_MONTH;
}

/**
 * What switching one cart line to generic is worth.
 * - orderSaving: ₹ off this order (pack saving × quantity)
 * - monthly: chronic → recurring monthly saving at the daily dose;
 *            acute → the one-off order saving (counted in the month it's bought)
 * - annual: chronic → monthly × 12; acute → the one-off saving, counted once
 */
export function lineSwitchValue(line: CartLine) {
  const orderSaving = packSaving(line.medicine) * line.quantity;
  if (line.medicine.isChronic) {
    const monthly = monthlyRecurringSaving(line.medicine);
    return { orderSaving, monthly, annual: monthly * MONTHS_PER_YEAR };
  }
  return { orderSaving, monthly: orderSaving, annual: orderSaving };
}

export interface CartTotals {
  lineCount: number;
  packCount: number;
  /** What the cart would cost if every line were bought branded at MRP */
  brandedTotal: number;
  /** What the customer actually pays with their current choices */
  netPayable: number;
  /** brandedTotal − netPayable */
  genericDiscount: number;
  /** Savings already locked in by generic lines */
  monthlySavings: number;
  annualSavings: number;
  /** Extra savings available by switching the remaining branded lines */
  potentialMonthly: number;
  potentialAnnual: number;
  potentialOrderSaving: number;
  brandedLines: CartLine[];
  genericLines: CartLine[];
  rxLines: CartLine[];
  rxRequired: boolean;
}

export function computeCartTotals(lines: CartLine[]): CartTotals {
  const totals: CartTotals = {
    lineCount: lines.length,
    packCount: 0,
    brandedTotal: 0,
    netPayable: 0,
    genericDiscount: 0,
    monthlySavings: 0,
    annualSavings: 0,
    potentialMonthly: 0,
    potentialAnnual: 0,
    potentialOrderSaving: 0,
    brandedLines: [],
    genericLines: [],
    rxLines: [],
    rxRequired: false,
  };

  for (const line of lines) {
    const value = lineSwitchValue(line);
    totals.packCount += line.quantity;
    totals.brandedTotal += line.medicine.brandedMrp * line.quantity;
    totals.netPayable += priceOf(line.medicine, line.variant) * line.quantity;

    if (line.variant === "generic") {
      totals.genericLines.push(line);
      totals.monthlySavings += value.monthly;
      totals.annualSavings += value.annual;
    } else {
      totals.brandedLines.push(line);
      totals.potentialMonthly += value.monthly;
      totals.potentialAnnual += value.annual;
      totals.potentialOrderSaving += value.orderSaving;
    }

    if (line.medicine.requiresPrescription) totals.rxLines.push(line);
  }

  totals.genericDiscount = totals.brandedTotal - totals.netPayable;
  totals.rxRequired = totals.rxLines.length > 0;
  return totals;
}
