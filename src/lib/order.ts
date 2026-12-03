import type { CartLine, DeliveryQuote, Order, PaymentMethod } from "@/types";
import { formatEta } from "./delivery";
import { computeCartTotals, formatINR, packSaving, priceOf } from "./pricing";

const ID_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function randomCode(length: number): string {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => ID_ALPHABET[b % ID_ALPHABET.length]).join("");
}

/** e.g. SW-261203-7K4QX */
export function generateOrderId(now: Date = new Date()): string {
  const yy = String(now.getFullYear()).slice(2);
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  return `SW-${yy}${mm}${dd}-${randomCode(5)}`;
}

export function generateId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${randomCode(4).toLowerCase()}`;
}

export interface CheckoutDetails {
  customerName: string;
  phone: string;
  address: string;
  paymentMethod: PaymentMethod;
  delivery: DeliveryQuote;
  prescriptionFileName: string | null;
}

export function buildOrder(lines: CartLine[], details: CheckoutDetails): Order {
  const totals = computeCartTotals(lines);
  return {
    id: generateOrderId(),
    createdAt: new Date().toISOString(),
    ...details,
    lines: lines.map((line) => {
      const unitPrice = priceOf(line.medicine, line.variant);
      return {
        medicineId: line.medicine.id,
        brandName: line.medicine.brandName,
        genericName: line.medicine.genericName,
        saltComposition: line.medicine.saltComposition,
        packSize: line.medicine.packSize,
        variant: line.variant,
        quantity: line.quantity,
        unitPrice,
        brandedMrp: line.medicine.brandedMrp,
        lineTotal: unitPrice * line.quantity,
        lineSaving: line.variant === "generic" ? packSaving(line.medicine) * line.quantity : 0,
      };
    }),
    brandedTotal: totals.brandedTotal,
    netPayable: totals.netPayable,
    totalSaved: totals.genericDiscount,
    monthlySavings: totals.monthlySavings,
    annualSavings: totals.annualSavings,
  };
}

const PAYMENT_LABELS: Record<PaymentMethod, string> = {
  cod: "Cash on Delivery",
  upi: "UPI on Delivery",
};

export function paymentLabel(method: PaymentMethod): string {
  return PAYMENT_LABELS[method];
}

/** Plain-text receipt used for the "Download summary" button. */
export function orderSummaryText(order: Order): string {
  const divider = "-".repeat(56);
  const placed = new Date(order.createdAt).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });

  const itemLines = order.lines.flatMap((l, i) => {
    const name = l.variant === "generic" ? l.genericName : l.brandName;
    const tag = l.variant === "generic" ? `GENERIC (replaces ${l.brandName})` : "BRANDED";
    return [
      `${i + 1}. ${name}`,
      `   ${tag}`,
      `   Salt: ${l.saltComposition} | ${l.packSize}`,
      `   ${l.quantity} x ${formatINR(l.unitPrice)} = ${formatINR(l.lineTotal)}` +
        (l.lineSaving > 0 ? `  (saved ${formatINR(l.lineSaving)})` : ""),
    ];
  });

  return [
    "SaltWise Generic Pharmacy — Order Summary",
    "(Demo prototype — no real order has been placed)",
    divider,
    `Order ID:      ${order.id}`,
    `Placed on:     ${placed}`,
    `Customer:      ${order.customerName}`,
    `Phone:         ${order.phone}`,
    `Address:       ${order.address}`,
    `PIN code:      ${order.delivery.pincode}`,
    `Delivery:      ${order.delivery.headline} (ETA ${formatEta(order.delivery.eta)})`,
    `Payment:       ${paymentLabel(order.paymentMethod)}`,
    `Prescription:  ${order.prescriptionFileName ?? "Not required"}`,
    divider,
    "ITEMS",
    ...itemLines,
    divider,
    `Branded MRP total:     ${formatINR(order.brandedTotal)}`,
    `Generic discount:     -${formatINR(order.totalSaved)}`,
    `Delivery:              FREE`,
    `NET PAYABLE:           ${formatINR(order.netPayable)}`,
    divider,
    `You saved ${formatINR(order.totalSaved)} on this order.`,
    `Estimated savings: ${formatINR(order.monthlySavings)}/month, ${formatINR(order.annualSavings)}/year.`,
    "",
    "Generics contain the same active salt, strength and dosage form as the",
    "branded medicine. Always follow your doctor's advice.",
  ].join("\n");
}

export function downloadOrderSummary(order: Order) {
  const blob = new Blob([orderSummaryText(order)], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${order.id}-summary.txt`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
