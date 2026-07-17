import type { PersistedSession, StoragePort } from "./types";

const KEY = "alkhasees.session.v1";

export function createLocalStoragePort(
  store: Storage | undefined = globalThis.localStorage,
): StoragePort {
  return {
    load() {
      if (!store) return null;
      const raw = store.getItem(KEY);
      if (!raw) return null;
      try {
        return JSON.parse(raw) as PersistedSession;
      } catch {
        return null;
      }
    },
    save(session) {
      if (!store) return;
      store.setItem(KEY, JSON.stringify(session));
    },
    clear() {
      if (!store) return;
      store.removeItem(KEY);
    },
  };
}
