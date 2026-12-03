"use client";

import { useCallback, useDeferredValue, useMemo, useRef, useState } from "react";
import type { Category, Medicine, SortOption, Variant } from "@/types";
import { useCart, useOrders, usePrescriptions } from "@/hooks/useStores";
import { MEDICINES, SAMPLE_CHRONIC_PRESCRIPTION } from "@/lib/medicines";
import { searchMedicines } from "@/lib/salt";
import { addToCart, loadSampleChronicPrescription } from "@/lib/stores";
import { Drawer } from "./ui/Modal";
import { useToast } from "./ui/Toast";
import { Header } from "./Header";
import { Hero } from "./Hero";
import { SearchControls } from "./SearchControls";
import { MedicineCard } from "./MedicineCard";
import { EmptyState, SaltInsightBanner } from "./SearchFeedback";
import { CartPanel } from "./cart/CartPanel";
import { MobileCartBar } from "./cart/MobileCartBar";
import { CheckoutModal } from "./checkout/CheckoutModal";
import { OrdersModal } from "./checkout/OrdersModal";

const DESKTOP_QUERY = "(min-width: 1024px)";

export function Storefront() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<Category | "All">("All");
  const [sort, setSort] = useState<SortOption>("relevance");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [ordersOpen, setOrdersOpen] = useState(false);
  const [highlightCart, setHighlightCart] = useState(0);

  const { items, lines, totals } = useCart();
  const { active: activeRx } = usePrescriptions();
  const orders = useOrders();
  const notify = useToast();
  const catalogueRef = useRef<HTMLElement>(null);
  const sidebarRef = useRef<HTMLElement>(null);

  const deferredQuery = useDeferredValue(query);
  const results = useMemo(
    () => searchMedicines(deferredQuery, category, sort),
    [deferredQuery, category, sort],
  );

  const cartById = useMemo(() => new Map(items.map((i) => [i.medicineId, i])), [items]);

  /** Desktop: draw attention to the sticky sidebar. Mobile: open the drawer. */
  const revealCart = useCallback(() => {
    if (window.matchMedia(DESKTOP_QUERY).matches) {
      sidebarRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
      setHighlightCart((n) => n + 1);
    } else {
      setDrawerOpen(true);
    }
  }, []);

  const handleAdd = useCallback(
    (medicine: Medicine, variant: Variant) => {
      const outcome = addToCart(medicine, variant);
      const label = variant === "generic" ? `${medicine.genericName}` : medicine.brandName;
      if (outcome === "added") notify(`Added ${label}`);
      else if (outcome === "incremented") notify(`Added another pack of ${label}`);
      else if (outcome === "switched")
        notify(`Switched ${medicine.brandName} to ${variant === "generic" ? "generic" : "branded"} in your cart`, "info");
      else notify("Maximum 20 packs per medicine", "info");
    },
    [notify],
  );

  const handleSearch = useCallback((value: string) => {
    setQuery(value);
    setCategory("All");
    catalogueRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  const handleLoadSample = useCallback(() => {
    loadSampleChronicPrescription();
    notify(`Loaded ${SAMPLE_CHRONIC_PRESCRIPTION.length} branded chronic medicines (30-day supply)`);
    revealCart();
  }, [notify, revealCart]);

  const openCheckout = useCallback(() => {
    setDrawerOpen(false);
    setCheckoutOpen(true);
  }, []);

  const isFiltered = Boolean(deferredQuery.trim()) || category !== "All";

  return (
    <>
      <Header
        cartCount={totals.lineCount}
        orderCount={orders.length}
        onOpenCart={revealCart}
        onOpenOrders={() => setOrdersOpen(true)}
      />

      <Hero onLoadSample={handleLoadSample} />

      <main className={`mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 ${totals.lineCount > 0 ? "pb-32 lg:pb-8" : ""}`}>
        <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_400px] lg:items-start lg:gap-8">
          <section ref={catalogueRef} aria-labelledby="catalogue-heading" className="scroll-mt-20">
            <div className="mb-5">
              <h2 id="catalogue-heading" className="text-2xl font-bold tracking-tight text-slate-900">
                Find your medicine
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Search by brand or salt. Every generic has the identical active salt and strength.
              </p>
            </div>

            <SearchControls
              query={query}
              onQueryChange={setQuery}
              category={category}
              onCategoryChange={setCategory}
              sort={sort}
              onSortChange={setSort}
            />

            <div className="mt-6 space-y-4">
              <p className="text-sm text-slate-500" aria-live="polite">
                {isFiltered ? (
                  <>
                    Showing <span className="font-semibold text-slate-800">{results.medicines.length}</span> of{" "}
                    {MEDICINES.length} medicines
                    {deferredQuery.trim() && (
                      <>
                        {" "}
                        for &ldquo;<span className="font-medium text-slate-800">{deferredQuery.trim()}</span>&rdquo;
                      </>
                    )}
                    {category !== "All" && <> in {category}</>}
                  </>
                ) : (
                  <>All {MEDICINES.length} medicines</>
                )}
              </p>

              {results.saltInsight && <SaltInsightBanner insight={results.saltInsight} />}

              {results.medicines.length === 0 ? (
                <EmptyState
                  query={deferredQuery.trim()}
                  categoryFiltered={category !== "All"}
                  onSearch={handleSearch}
                  onReset={() => {
                    setQuery("");
                    setCategory("All");
                  }}
                />
              ) : (
                <div className="grid gap-4 sm:grid-cols-2">
                  {results.medicines.map((medicine) => (
                    <MedicineCard
                      key={medicine.id}
                      medicine={medicine}
                      inCart={cartById.get(medicine.id)}
                      onAdd={handleAdd}
                      onSearch={handleSearch}
                    />
                  ))}
                </div>
              )}
            </div>
          </section>

          <aside
            ref={sidebarRef}
            aria-label="Shopping cart"
            className="sticky top-20 hidden h-[calc(100dvh-6rem)] scroll-mt-20 lg:block"
          >
            <div
              key={highlightCart}
              className={`h-full overflow-hidden rounded-3xl border border-slate-200 bg-slate-50/50 shadow-sm ${
                highlightCart > 0 ? "animate-highlight" : ""
              }`}
            >
              <CartPanel headingId="cart-heading-desktop" onCheckout={openCheckout} onLoadSample={handleLoadSample} />
            </div>
          </aside>
        </div>
      </main>

      <footer className="border-t border-slate-200 bg-slate-50">
        <div className="mx-auto max-w-7xl px-4 py-8 text-xs leading-relaxed text-slate-500 sm:px-6">
          <p className="font-semibold text-slate-700">SaltWise — generic medicine price comparator (prototype)</p>
          <p className="mt-2">
            Prices are indicative MRPs for demonstration and may differ from current market prices. Orders,
            payments and prescription verification are simulated; no data leaves your browser. Generic substitution
            should always be done with your doctor&apos;s or pharmacist&apos;s advice.
          </p>
        </div>
      </footer>

      <MobileCartBar totals={totals} onOpen={() => setDrawerOpen(true)} />

      <Drawer open={drawerOpen} onClose={() => setDrawerOpen(false)} labelledBy="cart-heading-mobile">
        <CartPanel
          headingId="cart-heading-mobile"
          onCheckout={openCheckout}
          onLoadSample={handleLoadSample}
          onClose={() => setDrawerOpen(false)}
        />
      </Drawer>

      {checkoutOpen && (
        <CheckoutModal
          onClose={() => setCheckoutOpen(false)}
          lines={lines}
          totals={totals}
          prescription={activeRx}
          lastOrder={orders[0]}
        />
      )}

      <OrdersModal open={ordersOpen} onClose={() => setOrdersOpen(false)} />
    </>
  );
}
