/**
 * Minimal client cache for per-user API data, built for useSyncExternalStore.
 * Keyed by user id so one account never sees another's cached data.
 */
export interface RemoteState<T> {
  key: string | null;
  status: "idle" | "loading" | "ready" | "error";
  data: T | null;
  error: string | null;
}

export interface RemoteResource<T> {
  subscribe: (listener: () => void) => () => void;
  getSnapshot: () => RemoteState<T>;
  getServerSnapshot: () => RemoteState<T>;
  /** Point the resource at a user (or null when signed out); refetches on change. */
  setKey: (key: string | null) => void;
  /** Fetch now, even if a request is already in flight (use after a mutation). */
  refresh: () => Promise<void>;
  /** Fetch unless a request is already in flight (use for focus/poll). */
  revalidate: () => Promise<void>;
  /** Ref-counted polling: many components can ask, only one timer runs. */
  poll: (intervalMs: number) => () => void;
}

const IDLE = { key: null, status: "idle", data: null, error: null } as const;

export function createRemoteResource<T>(url: string, pick: (body: unknown) => T): RemoteResource<T> {
  let state: RemoteState<T> = IDLE;
  let inflight: Promise<void> | null = null;
  let generation = 0;
  let pollers = 0;
  let pollTimer: ReturnType<typeof setInterval> | undefined;
  const listeners = new Set<() => void>();

  const update = (patch: Partial<RemoteState<T>>) => {
    state = { ...state, ...patch };
    listeners.forEach((l) => l());
  };

  const load = (): Promise<void> => {
    if (!state.key) return Promise.resolve();
    if (inflight) return inflight;
    const gen = generation;
    inflight = (async () => {
      try {
        const res = await fetch(url, { cache: "no-store", credentials: "same-origin" });
        const body: unknown = await res.json().catch(() => null);
        if (gen !== generation) return;
        if (!res.ok) {
          const message = (body as { message?: string } | null)?.message ?? `Request failed (${res.status})`;
          update({ status: "error", error: message });
        } else {
          update({ status: "ready", data: pick(body), error: null });
        }
      } catch {
        if (gen === generation) update({ status: "error", error: "Network error — check your connection" });
      } finally {
        if (gen === generation) inflight = null;
      }
    })();
    return inflight;
  };

  return {
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    getSnapshot: () => state,
    getServerSnapshot: () => IDLE,
    setKey: (key) => {
      if (key === state.key) return;
      generation++;
      inflight = null;
      update({ key, status: key ? "loading" : "idle", data: null, error: null });
      void load();
    },
    refresh: () => (inflight ? inflight.then(load) : load()),
    revalidate: load,
    poll: (intervalMs) => {
      pollers++;
      if (pollers === 1) {
        pollTimer = setInterval(() => {
          if (document.visibilityState === "visible") void load();
        }, intervalMs);
      }
      return () => {
        pollers--;
        if (pollers === 0) clearInterval(pollTimer);
      };
    },
  };
}
