"use client";

import { useEffect, useSyncExternalStore } from "react";
import type { Order, PrescriptionRecord } from "@/types";
import { createRemoteResource, type RemoteResource } from "@/lib/remote";

export const prescriptionsResource = createRemoteResource<PrescriptionRecord[]>(
  "/api/prescriptions",
  (body) => (body as { prescriptions: PrescriptionRecord[] }).prescriptions,
);

export const ordersResource = createRemoteResource<Order[]>(
  "/api/orders",
  (body) => (body as { orders: Order[] }).orders,
);

const PENDING_POLL_MS = 5000;

function useResource<T>(resource: RemoteResource<T>, userId: string | null) {
  useEffect(() => resource.setKey(userId), [resource, userId]);
  const state = useSyncExternalStore(resource.subscribe, resource.getSnapshot, resource.getServerSnapshot);
  // Until the effect above runs, the cache may still belong to a previous user.
  const current = state.key === userId;
  return {
    data: current ? state.data : null,
    loading: userId !== null && (!current || state.status === "loading"),
    error: current ? state.error : null,
    refresh: resource.refresh,
  };
}

/** The user's prescriptions; polls while any is awaiting pharmacist review. */
export function usePrescriptions(userId: string | null) {
  const result = useResource(prescriptionsResource, userId);
  const hasPending = result.data?.some((p) => p.status === "pending") ?? false;

  useEffect(() => {
    if (!userId) return;
    const onFocus = () => void prescriptionsResource.revalidate();
    window.addEventListener("focus", onFocus);
    const stopPolling = hasPending ? prescriptionsResource.poll(PENDING_POLL_MS) : undefined;
    return () => {
      window.removeEventListener("focus", onFocus);
      stopPolling?.();
    };
  }, [userId, hasPending]);

  return { ...result, prescriptions: result.data ?? [] };
}

export function useOrders(userId: string | null) {
  const result = useResource(ordersResource, userId);
  return { ...result, orders: result.data ?? [] };
}
