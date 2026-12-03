"use client";

import { memo } from "react";
import { CircleCheck, FileText, FlaskConical, Repeat } from "lucide-react";
import type { CartItem, Medicine, Variant } from "@/types";
import { formatINR, packSaving, percentOff } from "@/lib/pricing";
import { findSameSaltBrands } from "@/lib/salt";
import { CategoryIcon } from "./CategoryIcon";

export function unitLabel(medicine: Medicine): string {
  return /capsule/i.test(medicine.packSize) ? "capsule" : "tablet";
}

function perUnit(price: number, medicine: Medicine): string {
  const value = price / medicine.unitsPerPack;
  return `₹${value < 10 ? value.toFixed(2) : value.toFixed(1)}/${unitLabel(medicine)}`;
}

interface MedicineCardProps {
  medicine: Medicine;
  inCart?: CartItem;
  onAdd: (medicine: Medicine, variant: Variant) => void;
  onSearch: (query: string) => void;
}

export const MedicineCard = memo(function MedicineCard({ medicine, inCart, onAdd, onSearch }: MedicineCardProps) {
  const saving = packSaving(medicine);
  const off = percentOff(medicine);
  const sameSalt = findSameSaltBrands(medicine);

  return (
    <article className="flex flex-col rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-teal-600/40 hover:shadow-md sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5 text-xs font-medium">
          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-slate-600">
            <CategoryIcon category={medicine.category} className="size-3.5" />
            {medicine.category}
          </span>
          {medicine.isChronic && (
            <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2 py-0.5 text-sky-700">
              <Repeat className="size-3" aria-hidden="true" />
              Chronic
            </span>
          )}
        </div>
        {medicine.requiresPrescription && (
          <span
            className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-800 ring-1 ring-amber-200"
            title="A valid prescription is required to order this medicine"
          >
            <FileText className="size-3" aria-hidden="true" />
            Rx Required
          </span>
        )}
      </div>

      <h3 className="mt-3 text-lg leading-snug font-bold text-slate-900">{medicine.brandName}</h3>
      <p className="mt-0.5 text-sm text-slate-500">
        {medicine.manufacturer} · {medicine.packSize}
      </p>
      <p className="mt-1 text-sm text-slate-600">{medicine.uses}</p>

      <button
        type="button"
        onClick={() => onSearch(medicine.saltComposition.split("(")[0].trim())}
        title="Find all brands with this salt"
        className="mt-3 inline-flex w-fit max-w-full items-start gap-1.5 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-left text-sm font-semibold text-teal-800 ring-1 ring-teal-700/15 transition hover:ring-teal-700/40"
      >
        <FlaskConical className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        <span>
          <span className="sr-only">Active salt: </span>
          {medicine.saltComposition}
        </span>
      </button>

      {/* Side-by-side comparison */}
      <div className="mt-4 grid grid-cols-2 overflow-hidden rounded-xl border border-slate-200">
        <div className="bg-slate-50 p-3">
          <p className="text-[11px] font-semibold tracking-wide text-slate-500 uppercase">Branded MRP</p>
          <p className="mt-1 text-lg font-semibold text-slate-400 line-through decoration-slate-400">
            {formatINR(medicine.brandedMrp)}
          </p>
          <p className="text-xs text-slate-500">{perUnit(medicine.brandedMrp, medicine)}</p>
        </div>
        <div className="border-l border-slate-200 bg-emerald-50 p-3">
          <p className="text-[11px] font-semibold tracking-wide text-teal-700 uppercase">Generic price</p>
          <p className="mt-1 text-lg font-bold text-teal-800">{formatINR(medicine.genericPrice)}</p>
          <p className="text-xs text-teal-700/80">{perUnit(medicine.genericPrice, medicine)}</p>
        </div>
        <p className="col-span-2 border-t border-slate-200 px-3 py-2 text-xs text-slate-600">
          <span className="font-medium text-slate-800">{medicine.genericName}</span> by{" "}
          {medicine.genericManufacturer}
        </p>
      </div>

      <div className="mt-3 flex items-center justify-between gap-2">
        <p className="text-sm font-semibold text-teal-800">
          You save {formatINR(saving)} <span className="font-normal text-slate-500">per pack</span>
        </p>
        <span className="rounded-full bg-teal-700 px-2.5 py-1 text-xs font-bold text-white">{off}% OFF</span>
      </div>

      {sameSalt.length > 0 && (
        <p className="mt-2 text-xs text-slate-500">
          Same salt also sold as:{" "}
          {sameSalt.map((m, i) => (
            <span key={m.id}>
              {i > 0 && ", "}
              <button
                type="button"
                onClick={() => onSearch(m.brandName)}
                className="font-medium text-slate-700 underline decoration-slate-300 underline-offset-2 hover:text-teal-800"
              >
                {m.brandName}
              </button>{" "}
              ({formatINR(m.brandedMrp)})
            </span>
          ))}
        </p>
      )}

      <div className="mt-auto pt-4">
        {inCart && (
          <p className="mb-2 flex items-center gap-1.5 text-xs font-medium text-teal-800">
            <CircleCheck className="size-3.5" aria-hidden="true" />
            In cart: {inCart.variant === "generic" ? "Generic" : "Branded"} × {inCart.quantity}
          </p>
        )}
        <div className="grid grid-cols-1 gap-2 min-[400px]:grid-cols-2">
          <button
            type="button"
            onClick={() => onAdd(medicine, "generic")}
            className="rounded-xl bg-teal-700 px-3 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-800 focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2 focus-visible:outline-none active:scale-[0.98]"
          >
            Add Generic ({formatINR(medicine.genericPrice)})
          </button>
          <button
            type="button"
            onClick={() => onAdd(medicine, "branded")}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-slate-400 hover:bg-slate-50 focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2 focus-visible:outline-none active:scale-[0.98]"
          >
            Add Branded ({formatINR(medicine.brandedMrp)})
          </button>
        </div>
      </div>
    </article>
  );
});
