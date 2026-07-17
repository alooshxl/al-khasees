import { useStore } from "zustand";
import { cryptoRng } from "../domain/rng";
import wordsJson from "../data/words-inanimate.json";
import { createLocalStoragePort } from "../storage/localStoragePort";
import {
  createSessionStore,
  type SessionState,
} from "./sessionStore";
import type { Word } from "../domain/types";

export const sessionStore = createSessionStore({
  rng: cryptoRng(),
  words: wordsJson as Word[],
  storage: createLocalStoragePort(),
});

export function useSessionStore<T>(selector: (state: SessionState) => T): T {
  return useStore(sessionStore, selector);
}

export function goToHome() {
  sessionStore.setState({ boot: "home", uiRoute: "home" });
}

export function goToSetup() {
  sessionStore.setState({ boot: "app", uiRoute: "setup" });
}
