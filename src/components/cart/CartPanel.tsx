"use client";

import { ArrowRight, BadgeCheck, Lock, PiggyBank, ShoppingBag, Sparkles, Zap } from "lucide-react";
import { useCart, useHydrated, usePrescriptions } from "@/hooks/useStores";
import { formatINR } from "@/lib/pricing";
import { clearCart, switchAllToGeneric } from "@/lib/stores";
import type { CartTotals } from "@/lib/pricing";
import { useToast } from "@/components/ui/Toast";
import { CloseButton } from "@/components/ui/Modal";
import { CartLineItem } from "./CartLineItem";
import { PrescriptionUpload } from "./PrescriptionUpload";

interface CartPanelProps {
  headingId: string;
  onCheckout: () => void;
  onLoadSample: () => void;
  /** Provided when rendered inside the mobile drawer */
  onClose?: () => void;
}

function SwitchAllBanner({ totals }: { totals: CartTotals }) {
  const notify = useToast();
  const count = totals.brandedLines.length;

  return (
    <div className="rounded-2xl border border-teal-700/20 bg-emerald-50 p-4">
      <div className="flex gap-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-teal-700 text-white">
          <Zap className="size-5" aria-hidden="true" />
        </span>
        <p className="text-sm leading-snug text-slate-800">
          <span className="font-bold text-teal-900">
            Save {formatINR(totals.potentialMonthly)}/month ({formatINR(totals.potentialAnnual)}/year)
          </span>{" "}
          by switching {count === totals.lineCount ? "your" : "remaining"} {count} branded item
          {count === 1 ? "" : "s"} to identical salt generics.
        </p>
      </div>
      <button
        type="button"
        onClick={() => {
          switchAllToGeneric();
          notify(`Switched ${count} item${count === 1 ? "" : "s"} to generic — saving ${formatINR(totals.potentialOrderSaving)} on this order`);
        }}
        className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-800 focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2 focus-visible:outline-none active:scale-[0.99]"
      >
        <Sparkles className="size-4" aria-hidden="true" />
        Switch All to Generic
      </button>
    </div>
  );
}

function AllGenericBanner({ totals }: { totals: CartTotals }) {
  return (
    <div className="flex gap-3 rounded-2xl border border-teal-700/20 bg-emerald-50 p-4">
      <BadgeCheck className="size-6 shrink-0 text-teal-700" aria-hidden="true" />
      <p className="text-sm text-slate-800">
        <span className="font-bold text-teal-900">Fully optimised!</span> Every item is an identical-salt
        generic — saving you {formatINR(totals.monthlySavings)}/month ({formatINR(totals.annualSavings)}/year).
      </p>
    </div>
  );
}

function SummaryRow({ label, value, className = "" }: { label: string; value: string; className?: string }) {
  return (
    <div className={`flex items-center justify-between gap-3 ${className}`}>
      <dt>{label}</dt>
      <dd className="tabular-nums">{value}</dd>
    </div>
  );
}

export function CartPanel({ headingId, onCheckout, onLoadSample, onClose }: CartPanelProps) {
  const hydrated = useHydrated();
  const { lines, totals } = useCart();
  const { active: activeRx } = usePrescriptions();
  const notify = useToast();

  const rxReady = !totals.rxRequired || activeRx?.status === "verified";
  const checkoutBlockedReason = !rxReady
    ? activeRx?.status === "verifying"
      ? "Verifying your prescription…"
      : "Upload a prescription to continue"
    : null;

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between gap-2 border-b border-slate-200 px-4 py-3.5 sm:px-5">
        <h2 id={headingId} className="flex items-center gap-2 text-lg font-bold text-slate-900">
          <ShoppingBag className="size-5 text-teal-700" aria-hidden="true" />
          Your Cart
          {totals.lineCount > 0 && (
            <span className="text-sm font-medium text-slate-500">
              ({totals.lineCount} item{totals.lineCount === 1 ? "" : "s"})
            </span>
          )}
        </h2>
        <div className="flex items-center gap-1">
          {totals.lineCount > 0 && (
            <button
              type="button"
              onClick={() => {
                clearCart();
                notify("Cart cleared", "info");
              }}
              className="rounded-lg px-2 py-1 text-xs font-semibold text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
            >
              Clear
            </button>
          )}
          {onClose && <CloseButton onClick={onClose} label="Close cart" />}
        </div>
      </div>

      {!hydrated ? (
        <div className="flex-1 space-y-3 p-5" aria-hidden="true">
          <div className="h-24 animate-pulse rounded-2xl bg-slate-100" />
          <div className="h-32 animate-pulse rounded-2xl bg-slate-100" />
        </div>
      ) : lines.length === 0 ? (
        <div className="flex flex-col items-center px-6 pt-12 pb-10 text-center">
          <span className="grid size-16 place-items-center rounded-2xl bg-emerald-50 text-teal-700">
            <ShoppingBag className="size-8" aria-hidden="true" />
          </span>
          <p className="mt-4 font-semibold text-slate-900">Your cart is empty</p>
          <p className="mt-1 max-w-xs text-sm text-slate-600">
            Add medicines from the catalogue, or load a sample chronic prescription to see the savings
            engine in action.
          </p>
          <button
            type="button"
            onClick={onLoadSample}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-800"
          >
            <Sparkles className="size-4" aria-hidden="true" />
            Load Sample Chronic Prescription (4 Meds)
          </button>
        </div>
      ) : (
        <>
          <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4 sm:px-5">
            {totals.brandedLines.length > 0 ? (
              <SwitchAllBanner totals={totals} />
            ) : (
              <AllGenericBanner totals={totals} />
            )}

            <ul className="space-y-3" aria-label="Cart items">
              {lines.map((line) => (
                <CartLineItem key={line.medicineId} line={line} />
              ))}
            </ul>

            {totals.rxRequired && <PrescriptionUpload rxLines={totals.rxLines} />}

            <section aria-label="Order summary" className="rounded-2xl border border-slate-200 p-4">
              <dl className="space-y-2 text-sm text-slate-600">
                <SummaryRow label="Branded Total (MRP)" value={formatINR(totals.brandedTotal)} />
                <SummaryRow
                  label="Generic Discount"
                  value={totals.genericDiscount > 0 ? `− ${formatINR(totals.genericDiscount)}` : formatINR(0)}
                  className="font-medium text-teal-700"
                />
                <SummaryRow label="Delivery" value="FREE" />
                <SummaryRow
                  label="Net Payable"
                  value={formatINR(totals.netPayable)}
                  className="border-t border-slate-200 pt-2 text-base font-bold text-slate-900"
                />
              </dl>
              <div className="mt-3 grid grid-cols-2 gap-2 rounded-xl bg-emerald-50 p-3 text-center">
                <div>
                  <p className="text-[11px] font-semibold tracking-wide text-teal-700 uppercase">Monthly savings</p>
                  <p className="text-lg font-bold text-teal-900 tabular-nums">{formatINR(totals.monthlySavings)}</p>
                </div>
                <div className="border-l border-teal-700/15">
                  <p className="text-[11px] font-semibold tracking-wide text-teal-700 uppercase">Annualised</p>
                  <p className="text-lg font-bold text-teal-900 tabular-nums">{formatINR(totals.annualSavings)}</p>
                </div>
              </div>
              <p className="mt-2 flex items-start gap-1.5 text-[11px] leading-snug text-slate-500">
                <PiggyBank className="mt-px size-3.5 shrink-0" aria-hidden="true" />
                Chronic medicines are annualised at their typical daily dose; acute medicines count once.
              </p>
            </section>
          </div>

          <div className="border-t border-slate-200 bg-white px-4 py-3.5 sm:px-5">
            {checkoutBlockedReason && (
              <p className="mb-2 flex items-center gap-1.5 text-xs font-medium text-amber-800">
                <Lock className="size-3.5" aria-hidden="true" />
                {checkoutBlockedReason}
              </p>
            )}
            <button
              type="button"
              onClick={onCheckout}
              disabled={!rxReady}
              className="flex w-full items-center justify-between gap-2 rounded-xl bg-teal-700 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-800 focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2 focus-visible:outline-none disabled:cursor-not-allowed disabled:bg-slate-300 disabled:shadow-none"
            >
              <span>Proceed to Checkout</span>
              <span className="flex items-center gap-1.5 tabular-nums">
                {formatINR(totals.netPayable)}
                <ArrowRight className="size-4" aria-hidden="true" />
              </span>
            </button>
          </div>
        </>
      )}
    </div>
  );
}
