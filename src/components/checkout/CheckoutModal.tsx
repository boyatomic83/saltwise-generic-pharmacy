"use client";

import { useMemo, useState, type FormEvent, type ReactNode } from "react";
import {
  Check,
  CircleAlert,
  CircleCheck,
  Clock,
  Copy,
  Download,
  FileCheck,
  LoaderCircle,
  MapPin,
  PartyPopper,
  Receipt,
  Truck,
  Zap,
} from "lucide-react";
import type { CartLine, DeliveryQuote, Order, PaymentMethod } from "@/types";
import type { CartTotals } from "@/lib/pricing";
import { formatINR } from "@/lib/pricing";
import { formatEta, getDeliveryQuote } from "@/lib/delivery";
import { paymentLabel } from "@/lib/order";
import { downloadOrderSummary } from "@/lib/download";
import { validateAddress, validateName, validatePhone } from "@/lib/validation";
import { clearCart } from "@/lib/stores";
import { ordersResource, prescriptionsResource, useOrders } from "@/hooks/useAccountData";
import { useSessionUser } from "@/components/auth/AuthProvider";
import { CloseButton, Modal } from "@/components/ui/Modal";
import { OrderDetails } from "./OrderDetails";

interface CheckoutModalProps {
  onClose: () => void;
  lines: CartLine[];
  totals: CartTotals;
}

export function DeliveryBadge({ quote }: { quote: DeliveryQuote }) {
  const styles = {
    express: { Icon: Zap, box: "bg-emerald-50 ring-teal-700/20 text-teal-900", icon: "text-teal-700" },
    standard: { Icon: Truck, box: "bg-sky-50 ring-sky-700/15 text-sky-950", icon: "text-sky-700" },
    extended: { Icon: Clock, box: "bg-amber-50 ring-amber-700/20 text-amber-950", icon: "text-amber-700" },
  }[quote.tier];
  const { Icon } = styles;

  return (
    <div className={`flex gap-2.5 rounded-xl p-3 ring-1 ${styles.box}`} role="status">
      <Icon className={`mt-0.5 size-5 shrink-0 ${styles.icon}`} aria-hidden="true" />
      <div className="text-sm">
        <p className="font-semibold">{quote.headline}</p>
        <p className="text-xs opacity-80">
          Arrives by <span className="font-semibold">{formatEta(quote.eta)}</span> · {quote.detail}
        </p>
      </div>
    </div>
  );
}

function Field({
  id,
  label,
  error,
  children,
}: {
  id: string;
  label: string;
  error?: string | null;
  children: ReactNode;
}) {
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-medium text-slate-700">
        {label}
      </label>
      {children}
      {error && (
        <p id={`${id}-error`} className="mt-1 flex items-center gap-1 text-xs font-medium text-red-700">
          <CircleAlert className="size-3.5" aria-hidden="true" />
          {error}
        </p>
      )}
    </div>
  );
}

const inputClass = (invalid: boolean) =>
  `w-full rounded-xl border bg-white px-3.5 py-2.5 text-base text-slate-900 outline-none transition placeholder:text-slate-400 focus:ring-4 sm:text-sm ${
    invalid
      ? "border-red-400 focus:border-red-500 focus:ring-red-500/15"
      : "border-slate-200 focus:border-teal-600 focus:ring-teal-600/15"
  }`;

export function CheckoutModal({ onClose, lines, totals }: CheckoutModalProps) {
  const user = useSessionUser();
  // Pre-fill contact details from the customer's most recent order
  const lastOrder = useOrders(user?.id ?? null).orders[0];
  const [name, setName] = useState(lastOrder?.customerName ?? user?.name ?? "");
  const [phone, setPhone] = useState(lastOrder?.phone ?? "");
  const [address, setAddress] = useState(lastOrder?.address ?? "");
  const [pincode, setPincode] = useState(lastOrder?.delivery.pincode ?? "");
  const [payment, setPayment] = useState<PaymentMethod>(lastOrder?.paymentMethod ?? "cod");
  const [submitted, setSubmitted] = useState(false);
  const [placing, setPlacing] = useState(false);
  const [order, setOrder] = useState<Order | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);

  const quote = useMemo(() => getDeliveryQuote(pincode), [pincode]);

  const errors = {
    name: validateName(name),
    phone: validatePhone(phone),
    address: validateAddress(address),
    pincode: !quote ? "Enter a valid 6-digit PIN code" : null,
  };
  const hasErrors = Object.values(errors).some(Boolean);
  const show = (key: keyof typeof errors) => (submitted ? errors[key] : null);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setSubmitted(true);
    if (hasErrors || !quote || placing) return;

    setPlacing(true);
    setServerError(null);
    try {
      // Only the selection is sent — the server prices the order and checks prescriptions.
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: lines.map((l) => ({ medicineId: l.medicineId, variant: l.variant, quantity: l.quantity })),
          customerName: name.trim(),
          phone,
          address: address.trim(),
          pincode,
          paymentMethod: payment,
        }),
      });
      const body = (await res.json().catch(() => null)) as { order?: Order; error?: string; message?: string } | null;

      if (!res.ok || !body?.order) {
        if (res.status === 401) setServerError("Your session has expired. Please sign in again.");
        else setServerError(body?.message ?? "We couldn't place your order. Please try again.");
        if (body?.error === "RX_NOT_VERIFIED") void prescriptionsResource.refresh();
        return;
      }

      clearCart();
      void ordersResource.refresh();
      setOrder(body.order);
    } catch {
      setServerError("Network error — please check your connection and try again.");
    } finally {
      setPlacing(false);
    }
  }

  return (
    <Modal open onClose={onClose} labelledBy="checkout-title" dismissible={!placing}>
      {order ? (
        <OrderConfirmation order={order} onClose={onClose} />
      ) : (
        <form onSubmit={handleSubmit} noValidate className="flex min-h-0 flex-1 flex-col">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
            <div>
              <h2 id="checkout-title" className="text-lg font-bold text-slate-900">
                Checkout
              </h2>
              <p className="text-xs text-slate-500">
                {totals.lineCount} item{totals.lineCount === 1 ? "" : "s"} · {totals.packCount} pack
                {totals.packCount === 1 ? "" : "s"}
              </p>
            </div>
            <CloseButton onClick={onClose} />
          </div>

          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field id="co-name" label="Patient name" error={show("name")}>
                <input
                  id="co-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  autoComplete="name"
                  placeholder="e.g. Rohan Sharma"
                  aria-invalid={Boolean(show("name"))}
                  className={inputClass(Boolean(show("name")))}
                />
              </Field>
              <Field id="co-phone" label="Mobile number" error={show("phone")}>
                <div className="flex">
                  <span className="grid place-items-center rounded-l-xl border border-r-0 border-slate-200 bg-slate-50 px-3 text-sm text-slate-500">
                    +91
                  </span>
                  <input
                    id="co-phone"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
                    inputMode="numeric"
                    autoComplete="tel-national"
                    placeholder="98765 43210"
                    aria-invalid={Boolean(show("phone"))}
                    className={`${inputClass(Boolean(show("phone")))} rounded-l-none`}
                  />
                </div>
              </Field>
            </div>

            <Field id="co-address" label="Delivery address" error={show("address")}>
              <textarea
                id="co-address"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                autoComplete="street-address"
                rows={2}
                placeholder="Flat / house no., street, area, city"
                aria-invalid={Boolean(show("address"))}
                className={`${inputClass(Boolean(show("address")))} resize-none`}
              />
            </Field>

            <Field id="co-pincode" label="Delivery PIN code" error={show("pincode")}>
              <div className="relative">
                <MapPin
                  className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  id="co-pincode"
                  value={pincode}
                  onChange={(e) => setPincode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  inputMode="numeric"
                  autoComplete="postal-code"
                  placeholder="e.g. 400001"
                  aria-invalid={Boolean(show("pincode"))}
                  aria-describedby="co-pincode-status"
                  className={`${inputClass(Boolean(show("pincode")))} pl-9 tracking-widest`}
                />
              </div>
              <div id="co-pincode-status" className="mt-2">
                {quote ? (
                  <DeliveryBadge quote={quote} />
                ) : pincode.length === 6 ? (
                  <p className="text-xs font-medium text-red-700">
                    That doesn&apos;t look like a valid Indian PIN code.
                  </p>
                ) : (
                  <p className="text-xs text-slate-500">
                    Try 400001 (Mumbai) or 560001 (Bengaluru) for express delivery.
                  </p>
                )}
              </div>
            </Field>

            <fieldset>
              <legend className="mb-1.5 text-sm font-medium text-slate-700">Payment</legend>
              <div className="grid grid-cols-2 gap-2">
                {(["cod", "upi"] as const).map((method) => (
                  <label
                    key={method}
                    className={`flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-medium transition ${
                      payment === method
                        ? "border-teal-700 bg-emerald-50 text-teal-900"
                        : "border-slate-200 text-slate-700 hover:border-slate-300"
                    }`}
                  >
                    <input
                      type="radio"
                      name="payment"
                      value={method}
                      checked={payment === method}
                      onChange={() => setPayment(method)}
                      className="accent-teal-700"
                    />
                    {paymentLabel(method)}
                  </label>
                ))}
              </div>
            </fieldset>

            {totals.rxRequired && (
              <p className="flex items-center gap-2 rounded-xl bg-emerald-50 px-3 py-2.5 text-xs text-teal-900">
                <FileCheck className="size-4 shrink-0 text-teal-700" aria-hidden="true" />
                Prescription verified by our pharmacist for all {totals.rxLines.length} prescription item
                {totals.rxLines.length === 1 ? "" : "s"}.
              </p>
            )}

            <dl className="space-y-1.5 rounded-xl border border-slate-200 p-3.5 text-sm">
              <div className="flex justify-between text-slate-600">
                <dt>Branded Total (MRP)</dt>
                <dd className="tabular-nums">{formatINR(totals.brandedTotal)}</dd>
              </div>
              <div className="flex justify-between text-teal-700">
                <dt>Generic Discount</dt>
                <dd className="tabular-nums">− {formatINR(totals.genericDiscount)}</dd>
              </div>
              <div className="flex justify-between text-slate-600">
                <dt>Delivery</dt>
                <dd>FREE</dd>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-1.5 text-base font-bold text-slate-900">
                <dt>Net Payable</dt>
                <dd className="tabular-nums">{formatINR(totals.netPayable)}</dd>
              </div>
            </dl>
          </div>

          <div className="border-t border-slate-200 px-5 py-4">
            {submitted && hasErrors && (
              <p role="alert" className="mb-2 text-xs font-medium text-red-700">
                Please fix the highlighted fields.
              </p>
            )}
            {serverError && (
              <p role="alert" className="mb-2 flex items-start gap-1.5 text-xs font-medium text-red-700">
                <CircleAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                {serverError}
              </p>
            )}
            <button
              type="submit"
              disabled={placing}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-800 focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2 focus-visible:outline-none disabled:opacity-70"
            >
              {placing ? (
                <>
                  <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
                  Placing order…
                </>
              ) : (
                <>Place Order · {formatINR(totals.netPayable)}</>
              )}
            </button>
            <p className="mt-2 text-center text-[11px] text-slate-500">
              Payment is collected on delivery — nothing is charged online.
            </p>
          </div>
        </form>
      )}
    </Modal>
  );
}

function OrderConfirmation({ order, onClose }: { order: Order; onClose: () => void }) {
  const [showDetails, setShowDetails] = useState(false);
  const [copied, setCopied] = useState(false);

  async function copyId() {
    try {
      await navigator.clipboard.writeText(order.id);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard unavailable (e.g. insecure context) — the ID is still visible.
    }
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex justify-end px-3 pt-3">
        <CloseButton onClick={onClose} />
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-5">
        <div className="text-center">
          <span className="mx-auto grid size-16 place-items-center rounded-full bg-emerald-50 ring-8 ring-emerald-50/50">
            <CircleCheck className="size-9 text-teal-700" aria-hidden="true" />
          </span>
          <h2 id="checkout-title" className="mt-4 text-xl font-bold text-slate-900">
            Order placed successfully!
          </h2>
          <div className="mt-2 inline-flex items-center gap-2 rounded-full bg-slate-100 py-1 pr-1 pl-3 text-sm">
            <span className="text-slate-500">Order ID</span>
            <span className="font-mono font-semibold text-slate-900">{order.id}</span>
            <button
              type="button"
              onClick={copyId}
              aria-label="Copy order ID"
              className="rounded-full p-1.5 text-slate-500 transition hover:bg-white hover:text-slate-900"
            >
              {copied ? <Check className="size-3.5 text-teal-700" /> : <Copy className="size-3.5" />}
            </button>
          </div>
        </div>

        {order.totalSaved > 0 ? (
          <div className="mt-5 rounded-2xl bg-gradient-to-br from-teal-700 to-emerald-700 p-4 text-center text-white">
            <p className="flex items-center justify-center gap-1.5 text-sm text-emerald-100">
              <PartyPopper className="size-4" aria-hidden="true" />
              Total saved on this order
            </p>
            <p className="mt-1 text-3xl font-bold tabular-nums">{formatINR(order.totalSaved)}</p>
            <p className="mt-1 text-xs text-emerald-100">
              ≈ {formatINR(order.monthlySavings)}/month · {formatINR(order.annualSavings)}/year by staying on
              generics
            </p>
          </div>
        ) : (
          <p className="mt-5 rounded-xl bg-slate-50 p-3 text-center text-sm text-slate-600">
            This order was placed with branded medicines. Switch to generics next time to save up to 80%.
          </p>
        )}

        <div className="mt-4 space-y-3">
          <DeliveryBadge quote={order.delivery} />
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
            <dt className="text-slate-500">Deliver to</dt>
            <dd className="text-slate-900">
              {order.customerName}, {order.address} – {order.delivery.pincode}
            </dd>
            <dt className="text-slate-500">Payment</dt>
            <dd className="text-slate-900">
              {paymentLabel(order.paymentMethod)} · {formatINR(order.netPayable)}
            </dd>
            {order.prescriptionFileName && (
              <>
                <dt className="text-slate-500">Prescription</dt>
                <dd className="truncate text-slate-900">{order.prescriptionFileName} (pharmacist-verified)</dd>
              </>
            )}
          </dl>
        </div>

        <button
          type="button"
          onClick={() => setShowDetails((v) => !v)}
          aria-expanded={showDetails}
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
        >
          <Receipt className="size-4" aria-hidden="true" />
          {showDetails ? "Hide order summary" : "View order summary"}
        </button>
        {showDetails && (
          <div className="mt-3">
            <OrderDetails order={order} />
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 gap-2 border-t border-slate-200 px-5 py-4">
        <button
          type="button"
          onClick={() => downloadOrderSummary(order)}
          className="flex items-center justify-center gap-2 rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
        >
          <Download className="size-4" aria-hidden="true" />
          Download summary
        </button>
        <button
          type="button"
          onClick={onClose}
          className="rounded-xl bg-teal-700 px-3 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-800"
        >
          Continue shopping
        </button>
      </div>
    </div>
  );
}
