import { createLocalStoragePort } from "./localStoragePort";
import type { PersistedSession } from "./types";

function createMemoryStorage(): Storage {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    clear() {
      map.clear();
    },
    getItem(key: string) {
      return map.get(key) ?? null;
    },
    key(index: number) {
      return [...map.keys()][index] ?? null;
    },
    removeItem(key: string) {
      map.delete(key);
    },
    setItem(key: string, value: string) {
      map.set(key, value);
    },
  };
}

function sampleSession(): PersistedSession {
  return {
    version: 1,
    locale: "ar",
    players: [
      { id: "1", displayName: "أحمد" },
      { id: "2", displayName: "سارة" },
    ],
    villainCount: 1,
    sessionScores: { "1": 2, "2": 0 },
    usedWordIds: ["sofa"],
    prevVillainIds: ["2"],
    round: {
      phase: "dealing",
      word: { id: "sofa", ar: "كنبة", en: "Sofa" },
      villainIds: ["2"],
      dealOrder: ["1", "2"],
      voteOrder: ["1", "2"],
      passIndex: 0,
      revealUnlocked: false,
      votes: [],
      pendingTargetId: null,
      score: null,
      previousWordId: null,
    },
    tips: { sawRevealTip: false, sawVoteTip: true },
  };
}

describe("createLocalStoragePort", () => {
  it("returns null when nothing is stored", () => {
    const port = createLocalStoragePort(createMemoryStorage());
    expect(port.load()).toBeNull();
  });

  it("round-trips save and load", () => {
    const store = createMemoryStorage();
    const port = createLocalStoragePort(store);
    const session = sampleSession();

    port.save(session);
    expect(port.load()).toEqual(session);
  });

  it("clear removes persisted session", () => {
    const store = createMemoryStorage();
    const port = createLocalStoragePort(store);

    port.save(sampleSession());
    port.clear();

    expect(port.load()).toBeNull();
    expect(store.getItem("alkhasees.session.v1")).toBeNull();
  });

  it("returns null for invalid JSON", () => {
    const store = createMemoryStorage();
    store.setItem("alkhasees.session.v1", "{not json");
    const port = createLocalStoragePort(store);

    expect(port.load()).toBeNull();
  });
});
