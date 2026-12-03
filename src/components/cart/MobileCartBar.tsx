"use client";

import { ChevronUp, ShoppingCart } from "lucide-react";
import type { CartTotals } from "@/lib/pricing";
import { formatINR } from "@/lib/pricing";

export function MobileCartBar({ totals, onOpen }: { totals: CartTotals; onOpen: () => void }) {
  if (totals.lineCount === 0) return null;

  const savingsLine =
    totals.brandedLines.length > 0
      ? { text: `Go generic: save ${formatINR(totals.potentialMonthly)}/mo`, tone: "text-amber-700" }
      : { text: `Saving ${formatINR(totals.monthlySavings)}/month`, tone: "text-teal-700" };

  return (
    <div className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-8px_24px_-12px_rgb(15_23_42/0.25)] backdrop-blur lg:hidden">
      <button
        type="button"
        onClick={onOpen}
        className="flex w-full items-center justify-between gap-3 text-left"
        aria-label={`View cart: ${totals.lineCount} items, ${formatINR(totals.netPayable)}`}
      >
        <div className="flex min-w-0 items-center gap-3">
          <span className="relative grid size-11 shrink-0 place-items-center rounded-xl bg-emerald-50 text-teal-700">
            <ShoppingCart className="size-5" aria-hidden="true" />
            <span className="absolute -top-1.5 -right-1.5 grid min-w-5 place-items-center rounded-full bg-teal-700 px-1 text-[11px] font-bold text-white">
              {totals.lineCount}
            </span>
          </span>
          <div className="min-w-0">
            <p className="text-base font-bold text-slate-900 tabular-nums">
              {formatINR(totals.netPayable)}
              {totals.genericDiscount > 0 && (
                <span className="ml-1.5 text-xs font-normal text-slate-400 line-through">
                  {formatINR(totals.brandedTotal)}
                </span>
              )}
            </p>
            <p className={`truncate text-xs font-medium ${savingsLine.tone}`}>{savingsLine.text}</p>
          </div>
        </div>
        <span className="flex shrink-0 items-center gap-1 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white">
          View Cart
          <ChevronUp className="size-4" aria-hidden="true" />
        </span>
      </button>
    </div>
  );
}
