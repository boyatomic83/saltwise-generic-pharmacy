import type { CartLine, PaymentMethod, Variant } from "@/types";
import { getCurrentUser } from "@/server/auth/session";
import { isSameOrigin, json, jsonError } from "@/server/http";
import { insertOrder, listOrdersForUser } from "@/server/orders";
import { listPrescriptionsForUser } from "@/server/prescriptions";
import { getMedicine } from "@/lib/medicines";
import { getDeliveryQuote } from "@/lib/delivery";
import { buildOrder } from "@/lib/order";
import { rxCoverage } from "@/lib/rx";
import { validateAddress, validateName, validatePhone } from "@/lib/validation";

const MAX_QUANTITY = 20;

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return jsonError(401, "UNAUTHENTICATED", "Sign in to view your orders");
  return json({ orders: await listOrdersForUser(user.id) });
}

/**
 * Places an order. The client only says *what* it wants; prices, savings,
 * delivery promise and prescription coverage are all recomputed here.
 */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) return jsonError(403, "BAD_ORIGIN", "Cross-site request blocked");

  const user = await getCurrentUser();
  if (!user) return jsonError(401, "UNAUTHENTICATED", "Sign in to place an order");

  let body: Record<string, unknown>;
  try {
    const parsed: unknown = await request.json();
    if (typeof parsed !== "object" || parsed === null) throw new Error();
    body = parsed as Record<string, unknown>;
  } catch {
    return jsonError(400, "BAD_REQUEST", "Invalid order payload");
  }

  // --- cart lines, priced from the catalogue (never from the client)
  if (!Array.isArray(body.items) || body.items.length === 0 || body.items.length > 40) {
    return jsonError(400, "EMPTY_CART", "Your cart is empty");
  }
  const seen = new Set<string>();
  const lines: CartLine[] = [];
  for (const raw of body.items as unknown[]) {
    const item = (typeof raw === "object" && raw !== null ? raw : {}) as Record<string, unknown>;
    const medicine = typeof item.medicineId === "string" ? getMedicine(item.medicineId) : undefined;
    const variant = item.variant;
    const quantity = item.quantity;
    if (
      !medicine ||
      seen.has(medicine.id) ||
      (variant !== "branded" && variant !== "generic") ||
      typeof quantity !== "number" ||
      !Number.isInteger(quantity) ||
      quantity < 1 ||
      quantity > MAX_QUANTITY
    ) {
      return jsonError(400, "BAD_ITEM", "One of the items in your cart is invalid. Please refresh and try again.");
    }
    seen.add(medicine.id);
    lines.push({ medicineId: medicine.id, medicine, variant: variant as Variant, quantity });
  }

  // --- delivery details
  const customerName = String(body.customerName ?? "").trim();
  const phone = String(body.phone ?? "");
  const address = String(body.address ?? "").trim();
  const pincode = String(body.pincode ?? "");
  const paymentMethod = body.paymentMethod;
  const fieldErrors = {
    customerName: validateName(customerName),
    phone: validatePhone(phone),
    address: validateAddress(address),
    pincode: getDeliveryQuote(pincode) ? null : "Enter a valid 6-digit PIN code",
    paymentMethod: paymentMethod === "cod" || paymentMethod === "upi" ? null : "Choose a payment method",
  };
  if (Object.values(fieldErrors).some(Boolean)) {
    return jsonError(400, "INVALID_DETAILS", "Please fix the highlighted fields", { fieldErrors });
  }
  const delivery = getDeliveryQuote(pincode)!;

  // --- prescription coverage, verified against pharmacist decisions in the database
  const prescriptions = await listPrescriptionsForUser(user.id);
  const coverage = rxCoverage(lines, prescriptions);
  const notCovered = [...coverage.entries()].filter(([, s]) => s.state !== "covered").map(([id]) => id);
  if (notCovered.length > 0) {
    return jsonError(
      409,
      "RX_NOT_VERIFIED",
      "Some medicines need a pharmacist-verified prescription before you can order them.",
      { medicineIds: notCovered },
    );
  }
  const usedPrescriptions = [
    ...new Map(
      [...coverage.values()].flatMap((s) => (s.state === "covered" ? [[s.prescription.id, s.prescription]] : [])),
    ).values(),
  ];

  const order = buildOrder(lines, {
    customerName,
    phone,
    address,
    paymentMethod: paymentMethod as PaymentMethod,
    delivery,
    prescriptionIds: usedPrescriptions.map((p) => p.id),
    prescriptionFileName: usedPrescriptions.length ? usedPrescriptions.map((p) => p.fileName).join(", ") : null,
  });

  return json({ order: await insertOrder(user.id, order) }, 201);
}
