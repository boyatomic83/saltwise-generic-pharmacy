"use client";

import { useMemo, useSyncExternalStore } from "react";
import type { CartLine, Prescription } from "@/types";
import { getMedicine } from "@/lib/medicines";
import { computeCartTotals } from "@/lib/pricing";
import type { PersistedStore } from "@/lib/storage";
import { cartStore, orderStore, prescriptionStore } from "@/lib/stores";

function useStore<T>(store: PersistedStore<T>): T {
  return useSyncExternalStore(store.subscribe, store.getSnapshot, store.getServerSnapshot);
}

const noopSubscribe = () => () => {};

/** False during SSR and hydration, true once running on the client. */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
}

export function useCart() {
  const items = useStore(cartStore);

  const lines = useMemo<CartLine[]>(
    () =>
      items.flatMap((item) => {
        const medicine = getMedicine(item.medicineId);
        return medicine ? [{ ...item, medicine }] : [];
      }),
    [items],
  );

  const totals = useMemo(() => computeCartTotals(lines), [lines]);

  return { items, lines, totals };
}

export function usePrescriptions() {
  const state = useStore(prescriptionStore);
  const active: Prescription | null = state.saved.find((p) => p.id === state.activeId) ?? null;
  return { saved: state.saved, active };
}

export function useOrders() {
  return useStore(orderStore);
}
