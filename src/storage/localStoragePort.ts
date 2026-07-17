import type { PersistedSession, StoragePort } from "./types";

const KEY = "alkhasees.session.v1";

export function createLocalStoragePort(
  store: Storage = globalThis.localStorage,
): StoragePort {
  return {
    load() {
      const raw = store.getItem(KEY);
      if (!raw) return null;
      try {
        return JSON.parse(raw) as PersistedSession;
      } catch {
        return null;
      }
    },
    save(session) {
      store.setItem(KEY, JSON.stringify(session));
    },
    clear() {
      store.removeItem(KEY);
    },
  };
}
