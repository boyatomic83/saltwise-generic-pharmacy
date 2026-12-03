/**
 * Tiny localStorage-backed store designed for React's useSyncExternalStore.
 *
 * - Server render and hydration use `initial`, so markup always matches.
 * - The first client read loads (and sanitises) whatever is in localStorage.
 * - Writes persist immediately and notify every subscriber.
 * - Changes made in other tabs are picked up through the `storage` event.
 */
export interface PersistedStore<T> {
  getSnapshot: () => T;
  getServerSnapshot: () => T;
  subscribe: (listener: () => void) => () => void;
  setState: (next: T | ((prev: T) => T)) => void;
}

export function readStorage(key: string): unknown {
  if (typeof window === "undefined") return undefined;
  try {
    const raw = window.localStorage.getItem(key);
    return raw === null ? undefined : JSON.parse(raw);
  } catch {
    return undefined;
  }
}

/** Returns false if the browser refused the write (quota, private mode). */
export function writeStorage(key: string, value: unknown): boolean {
  if (typeof window === "undefined") return false;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function createPersistedStore<T>(
  key: string,
  initial: T,
  /** Turn untrusted stored JSON into a valid T (drop bad entries, etc.). */
  sanitize: (stored: unknown) => T,
): PersistedStore<T> {
  let state = initial;
  let loaded = false;
  const listeners = new Set<() => void>();

  const load = () => {
    if (loaded || typeof window === "undefined") return;
    loaded = true;
    const stored = readStorage(key);
    state = stored === undefined ? initial : sanitize(stored);
  };

  const emit = () => listeners.forEach((l) => l());

  const onStorage = (event: StorageEvent) => {
    if (event.key !== key) return;
    const stored = readStorage(key);
    state = stored === undefined ? initial : sanitize(stored);
    emit();
  };

  return {
    getSnapshot: () => {
      load();
      return state;
    },
    getServerSnapshot: () => initial,
    subscribe: (listener) => {
      if (listeners.size === 0 && typeof window !== "undefined") {
        window.addEventListener("storage", onStorage);
      }
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
        if (listeners.size === 0 && typeof window !== "undefined") {
          window.removeEventListener("storage", onStorage);
        }
      };
    },
    setState: (next) => {
      load();
      state = typeof next === "function" ? (next as (prev: T) => T)(state) : next;
      writeStorage(key, state);
      emit();
    },
  };
}
