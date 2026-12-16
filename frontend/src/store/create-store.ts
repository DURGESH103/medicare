import { useSyncExternalStore } from "react";

export interface Store<T> {
  get: () => T;
  set: (next: T | ((current: T) => T)) => void;
  subscribe: (listener: () => void) => () => void;
  initial: T;
}

/** A minimal external store. Enough for this app, so no state library needed. */
export function createStore<T>(initial: T): Store<T> {
  let state = initial;
  const listeners = new Set<() => void>();
  return {
    initial,
    get: () => state,
    set(next) {
      state = typeof next === "function" ? (next as (current: T) => T)(state) : next;
      listeners.forEach((listener) => listener());
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

/**
 * A store saved to localStorage and synced between tabs. `sanitise` receives
 * whatever was in storage and must return a valid value.
 */
export function createPersistentStore<T>(key: string, initial: T, sanitise: (raw: unknown) => T): Store<T> {
  const read = () => {
    try {
      const raw = localStorage.getItem(key);
      return raw === null ? initial : sanitise(JSON.parse(raw));
    } catch {
      return initial;
    }
  };

  // Created on first use in the browser, so saved state is never read on the server.
  let store: Store<T> | undefined;
  const open = () => {
    if (!store) {
      const opened = createStore(read());
      window.addEventListener("storage", (event) => {
        if (event.key === key || event.key === null) opened.set(read());
      });
      store = opened;
    }
    return store;
  };

  return {
    initial,
    get: () => open().get(),
    subscribe: (listener) => open().subscribe(listener),
    set(next) {
      open().set(next);
      try {
        localStorage.setItem(key, JSON.stringify(open().get()));
      } catch {
        // Storage can be full or blocked; the in-memory state still works.
      }
    },
  };
}

export function useStore<T>(store: Store<T>): T {
  return useSyncExternalStore(store.subscribe, store.get, () => store.initial);
}

const noop = () => () => {};

/** False during server rendering and hydration, true once saved state is readable. */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );
}
