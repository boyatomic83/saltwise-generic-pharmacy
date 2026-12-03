"use client";

import { useEffect, useRef } from "react";
import { ArrowUpDown, Search, X } from "lucide-react";
import { CATEGORIES, type Category, type SortOption } from "@/types";
import { MEDICINES, SUGGESTED_SALTS } from "@/lib/medicines";
import { CategoryIcon } from "./CategoryIcon";

const CATEGORY_COUNTS = Object.fromEntries(
  CATEGORIES.map((c) => [c, MEDICINES.filter((m) => m.category === c).length]),
) as Record<Category, number>;

interface SearchControlsProps {
  query: string;
  onQueryChange: (query: string) => void;
  category: Category | "All";
  onCategoryChange: (category: Category | "All") => void;
  sort: SortOption;
  onSortChange: (sort: SortOption) => void;
}

export function SearchControls({
  query,
  onQueryChange,
  category,
  onCategoryChange,
  sort,
  onSortChange,
}: SearchControlsProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  // Press "/" anywhere to jump to search
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const typing =
        target?.tagName === "INPUT" || target?.tagName === "TEXTAREA" || target?.isContentEditable;
      if (e.key === "/" && !typing) {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const pills: (Category | "All")[] = ["All", ...CATEGORIES];

  return (
    <div className="space-y-4">
      <div>
        <label htmlFor="medicine-search" className="sr-only">
          Search by brand name or salt composition
        </label>
        <div className="relative">
          <Search
            className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            ref={inputRef}
            id="medicine-search"
            type="search"
            inputMode="search"
            autoComplete="off"
            spellCheck={false}
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") onQueryChange("");
            }}
            placeholder="Search brand or salt — e.g. Telma 40, Metformin, Pantoprazole"
            className="h-14 w-full rounded-2xl border border-slate-200 bg-white pr-12 pl-12 text-base text-slate-900 shadow-sm transition outline-none placeholder:text-slate-400 focus:border-teal-600 focus:ring-4 focus:ring-teal-600/15 [&::-webkit-search-cancel-button]:hidden"
          />
          {query ? (
            <button
              type="button"
              onClick={() => {
                onQueryChange("");
                inputRef.current?.focus();
              }}
              aria-label="Clear search"
              className="absolute top-1/2 right-3 -translate-y-1/2 rounded-full p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="size-4" />
            </button>
          ) : (
            <kbd className="absolute top-1/2 right-4 hidden -translate-y-1/2 rounded-md border border-slate-200 px-1.5 py-0.5 font-sans text-xs text-slate-400 sm:block">
              /
            </kbd>
          )}
        </div>

        {!query && (
          <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
            <span className="text-slate-500">Popular salts:</span>
            {SUGGESTED_SALTS.slice(0, 6).map((salt) => (
              <button
                key={salt}
                type="button"
                onClick={() => onQueryChange(salt)}
                className="rounded-full border border-slate-200 px-2.5 py-1 text-slate-700 transition hover:border-teal-600 hover:bg-emerald-50 hover:text-teal-800"
              >
                {salt}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div
          role="group"
          aria-label="Filter by category"
          className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0 [&::-webkit-scrollbar]:hidden"
        >
          {pills.map((pill) => {
            const active = pill === category;
            const count = pill === "All" ? MEDICINES.length : CATEGORY_COUNTS[pill];
            return (
              <button
                key={pill}
                type="button"
                aria-pressed={active}
                onClick={() => onCategoryChange(pill)}
                className={`flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-2 text-sm font-medium whitespace-nowrap transition focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:outline-none ${
                  active
                    ? "border-teal-700 bg-teal-700 text-white shadow-sm"
                    : "border-slate-200 bg-white text-slate-700 hover:border-teal-600 hover:text-teal-800"
                }`}
              >
                <CategoryIcon category={pill} className="size-4" />
                {pill}
                <span className={`text-xs ${active ? "text-teal-100" : "text-slate-400"}`}>{count}</span>
              </button>
            );
          })}
        </div>

        <label className="flex shrink-0 items-center gap-2 text-sm text-slate-600">
          <ArrowUpDown className="size-4" aria-hidden="true" />
          <span className="sr-only sm:not-sr-only">Sort</span>
          <select
            value={sort}
            onChange={(e) => onSortChange(e.target.value as SortOption)}
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-sm font-medium text-slate-800 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20"
          >
            <option value="relevance">Relevance</option>
            <option value="savings">Highest % savings</option>
            <option value="price-low">Lowest generic price</option>
          </select>
        </label>
      </div>
    </div>
  );
}
