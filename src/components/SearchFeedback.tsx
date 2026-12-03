"use client";

import { FlaskConical, SearchX } from "lucide-react";
import type { SaltInsight } from "@/lib/salt";
import { SUGGESTED_SALTS } from "@/lib/medicines";
import { formatINR } from "@/lib/pricing";

export function SaltInsightBanner({ insight }: { insight: SaltInsight }) {
  const priceRange =
    insight.lowestMrp === insight.highestMrp
      ? formatINR(insight.lowestMrp)
      : `${formatINR(insight.lowestMrp)}–${formatINR(insight.highestMrp)}`;

  return (
    <div className="flex gap-3 rounded-2xl border border-teal-700/20 bg-emerald-50 p-4 text-sm">
      <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-teal-700 text-white">
        <FlaskConical className="size-5" aria-hidden="true" />
      </span>
      <div>
        <p className="font-semibold text-slate-900">
          Salt match: {insight.saltComposition}
        </p>
        <p className="mt-0.5 text-slate-700">
          {insight.brands.length} brands ({insight.brands.map((b) => b.brandName).join(", ")}) sell
          this exact salt at {priceRange}. The identical generic costs{" "}
          <span className="font-semibold text-teal-800">{formatINR(insight.genericPrice)}</span> — up
          to <span className="font-semibold text-teal-800">{insight.maxPercentOff}% less</span>.
        </p>
      </div>
    </div>
  );
}

interface EmptyStateProps {
  query: string;
  categoryFiltered: boolean;
  onSearch: (query: string) => void;
  onReset: () => void;
}

export function EmptyState({ query, categoryFiltered, onSearch, onReset }: EmptyStateProps) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50/60 px-6 py-12 text-center">
      <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-white text-slate-400 shadow-sm ring-1 ring-slate-200">
        <SearchX className="size-7" aria-hidden="true" />
      </span>
      <h3 className="mt-4 text-lg font-semibold text-slate-900">
        No medicines match {query ? <>&ldquo;{query}&rdquo;</> : "this filter"}
        {categoryFiltered && " in this category"}
      </h3>
      <p className="mx-auto mt-1 max-w-md text-sm text-slate-600">
        Check the spelling, or search by the active salt instead of the brand name. Try one of these:
      </p>
      <div className="mt-5 flex flex-wrap justify-center gap-2">
        {SUGGESTED_SALTS.map((salt) => (
          <button
            key={salt}
            type="button"
            onClick={() => onSearch(salt)}
            className="rounded-full border border-teal-700/20 bg-white px-3 py-1.5 text-sm font-medium text-teal-800 transition hover:bg-emerald-50"
          >
            {salt}
          </button>
        ))}
      </div>
      <button
        type="button"
        onClick={onReset}
        className="mt-5 text-sm font-semibold text-slate-600 underline underline-offset-4 hover:text-slate-900"
      >
        Clear search{categoryFiltered && " & show all categories"}
      </button>
    </div>
  );
}
