"use client";

import { Minus, Plus, Trash2 } from "lucide-react";
import type { CartLine } from "@/types";
import { formatINR, monthlySupplyPacks, packSaving, priceOf } from "@/lib/pricing";
import { MAX_QUANTITY, removeFromCart, setQuantity, setVariant } from "@/lib/stores";

export function CartLineItem({ line }: { line: CartLine }) {
  const { medicine, variant, quantity } = line;
  const isGeneric = variant === "generic";
  const lineTotal = priceOf(medicine, variant) * quantity;
  const brandedLineTotal = medicine.brandedMrp * quantity;
  const switchSaving = packSaving(medicine) * quantity;
  const supply = monthlySupplyPacks(medicine);

  return (
    <li className="rounded-2xl border border-slate-200 bg-white p-3.5">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-sm leading-snug font-semibold text-slate-900">
            {isGeneric ? medicine.genericName : medicine.brandName}
          </p>
          <p className="mt-0.5 text-xs text-slate-500">
            {isGeneric
              ? `${medicine.genericManufacturer} · replaces ${medicine.brandName}`
              : `${medicine.manufacturer} · ${medicine.packSize}`}
          </p>
          <p className="mt-1 text-xs font-medium text-teal-800">{medicine.saltComposition}</p>
        </div>
        <button
          type="button"
          onClick={() => removeFromCart(medicine.id)}
          aria-label={`Remove ${medicine.brandName} from cart`}
          className="-mt-1 -mr-1 shrink-0 rounded-lg p-1.5 text-slate-400 transition hover:bg-red-50 hover:text-red-600"
        >
          <Trash2 className="size-4" />
        </button>
      </div>

      {/* Branded <-> Generic toggle */}
      <div
        role="radiogroup"
        aria-label={`Choose branded or generic for ${medicine.brandName}`}
        className="mt-3 grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1"
      >
        {(["branded", "generic"] as const).map((option) => {
          const selected = option === variant;
          return (
            <button
              key={option}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => setVariant(medicine.id, option)}
              className={`rounded-lg px-2 py-1.5 text-xs font-semibold transition focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:outline-none ${
                selected
                  ? option === "generic"
                    ? "bg-teal-700 text-white shadow-sm"
                    : "bg-white text-slate-900 shadow-sm"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              {option === "generic" ? "Generic" : "Branded"} · {formatINR(priceOf(medicine, option))}
            </button>
          );
        })}
      </div>

      <div className="mt-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="flex items-center rounded-lg border border-slate-200">
            <button
              type="button"
              onClick={() => setQuantity(medicine.id, quantity - 1)}
              disabled={quantity <= 1}
              aria-label="Decrease quantity"
              className="p-1.5 text-slate-600 transition hover:bg-slate-50 disabled:opacity-30"
            >
              <Minus className="size-3.5" />
            </button>
            <span className="min-w-7 text-center text-sm font-semibold tabular-nums" aria-live="polite">
              {quantity}
            </span>
            <button
              type="button"
              onClick={() => setQuantity(medicine.id, quantity + 1)}
              disabled={quantity >= MAX_QUANTITY}
              aria-label="Increase quantity"
              className="p-1.5 text-slate-600 transition hover:bg-slate-50 disabled:opacity-30"
            >
              <Plus className="size-3.5" />
            </button>
          </div>
          <span className="text-xs text-slate-500">
            {quantity === 1 ? "pack" : "packs"}
            {medicine.isChronic && (
              <span className="block text-[11px] text-slate-400">
                30-day supply: {supply} {supply === 1 ? "pack" : "packs"}
              </span>
            )}
          </span>
        </div>

        <div className="text-right">
          {isGeneric && (
            <p className="text-xs text-slate-400 line-through">{formatINR(brandedLineTotal)}</p>
          )}
          <p className="text-base font-bold text-slate-900 tabular-nums">{formatINR(lineTotal)}</p>
        </div>
      </div>

      {isGeneric ? (
        <p className="mt-2 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-xs font-medium text-teal-800">
          Saving {formatINR(switchSaving)} with the identical-salt generic
        </p>
      ) : (
        <button
          type="button"
          onClick={() => setVariant(medicine.id, "generic")}
          className="mt-2 w-full rounded-lg bg-amber-50 px-2.5 py-1.5 text-left text-xs font-medium text-amber-900 transition hover:bg-amber-100"
        >
          Switch to generic &amp; save {formatINR(switchSaving)} →
        </button>
      )}
    </li>
  );
}
