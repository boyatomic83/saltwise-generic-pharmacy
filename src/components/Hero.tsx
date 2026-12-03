"use client";

import { BadgeCheck, FlaskConical, Sparkles, Truck } from "lucide-react";
import { MEDICINES, SAMPLE_CHRONIC_PRESCRIPTION, getMedicine } from "@/lib/medicines";
import { formatINR, percentOff, priceOf, defaultQuantity } from "@/lib/pricing";

const AVG_SAVINGS = Math.round(
  MEDICINES.reduce((sum, m) => sum + percentOff(m), 0) / MEDICINES.length,
);
const SALT_COUNT = new Set(MEDICINES.map((m) => m.saltComposition.toLowerCase())).size;

/** Monthly bill for the sample prescription, branded vs generic. */
const SAMPLE = SAMPLE_CHRONIC_PRESCRIPTION.reduce(
  (acc, { id }) => {
    const m = getMedicine(id);
    if (!m) return acc;
    const qty = defaultQuantity(m);
    acc.branded += priceOf(m, "branded") * qty;
    acc.generic += priceOf(m, "generic") * qty;
    return acc;
  },
  { branded: 0, generic: 0 },
);

export function Hero({ onLoadSample }: { onLoadSample: () => void }) {
  return (
    <section className="relative overflow-hidden border-b border-teal-900/10 bg-gradient-to-br from-teal-800 via-teal-700 to-emerald-700 text-white">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -right-24 size-96 rounded-full bg-white/10 blur-3xl"
      />
      <div className="relative mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:px-6 sm:py-14 lg:grid-cols-[1.3fr_1fr] lg:items-center">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold tracking-wide ring-1 ring-white/25">
            <FlaskConical className="size-3.5" aria-hidden="true" />
            Same salt · Same strength · Same effect
          </p>
          <h1 className="mt-4 text-3xl leading-tight font-bold tracking-tight text-balance sm:text-4xl lg:text-5xl">
            Pay up to 80% less for the exact same medicine
          </h1>
          <p className="mt-4 max-w-xl text-base text-teal-50/90 sm:text-lg">
            Search any branded Indian medicine, see its active salt composition, and switch your
            whole cart to quality generics with an identical formula — in one click.
          </p>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
            <button
              type="button"
              onClick={onLoadSample}
              className="group inline-flex items-center justify-center gap-2 rounded-xl bg-white px-5 py-3.5 text-base font-semibold text-teal-800 shadow-lg shadow-teal-950/20 transition hover:bg-emerald-50 focus-visible:ring-4 focus-visible:ring-white/50 focus-visible:outline-none"
            >
              <Sparkles className="size-5 transition group-hover:rotate-12" aria-hidden="true" />
              Load Sample Chronic Prescription (4 Meds)
            </button>
            <p className="text-sm text-teal-50/80">Diabetes + BP + Cholesterol + Acidity</p>
          </div>

          <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-3 text-sm text-teal-50/90">
            <li className="flex items-center gap-2">
              <BadgeCheck className="size-4 text-emerald-200" aria-hidden="true" />
              {MEDICINES.length} medicines · {SALT_COUNT} salts
            </li>
            <li className="flex items-center gap-2">
              <BadgeCheck className="size-4 text-emerald-200" aria-hidden="true" />
              Average {AVG_SAVINGS}% savings
            </li>
            <li className="flex items-center gap-2">
              <Truck className="size-4 text-emerald-200" aria-hidden="true" />
              Free delivery on every order
            </li>
          </ul>
        </div>

        <div className="rounded-2xl bg-white/10 p-5 ring-1 ring-white/20 backdrop-blur-sm sm:p-6">
          <p className="text-xs font-semibold tracking-wide text-emerald-100 uppercase">
            Sample chronic patient · monthly bill
          </p>
          <ul className="mt-3 space-y-2 text-sm">
            {SAMPLE_CHRONIC_PRESCRIPTION.map(({ id, condition }) => {
              const m = getMedicine(id);
              if (!m) return null;
              return (
                <li key={id} className="flex items-center justify-between gap-3">
                  <span className="truncate">
                    <span className="font-semibold">{m.brandName}</span>
                    <span className="text-teal-50/70"> · {condition}</span>
                  </span>
                  <span className="shrink-0 rounded-full bg-emerald-400/20 px-2 py-0.5 text-xs font-semibold text-emerald-100">
                    {percentOff(m)}% off
                  </span>
                </li>
              );
            })}
          </ul>
          <div className="mt-4 grid grid-cols-2 gap-3 border-t border-white/15 pt-4">
            <div>
              <p className="text-xs text-teal-50/70">Branded</p>
              <p className="text-xl font-semibold text-teal-50/80 line-through decoration-2">
                {formatINR(SAMPLE.branded)}
              </p>
            </div>
            <div>
              <p className="text-xs text-teal-50/70">Generic</p>
              <p className="text-xl font-bold">{formatINR(SAMPLE.generic)}</p>
            </div>
          </div>
          <p className="mt-3 rounded-lg bg-emerald-50 px-3 py-2 text-sm font-semibold text-teal-800">
            Saves {formatINR(SAMPLE.branded - SAMPLE.generic)}/month ·{" "}
            {formatINR((SAMPLE.branded - SAMPLE.generic) * 12)}/year
          </p>
        </div>
      </div>
    </section>
  );
}
