import { createSessionStore } from "./sessionStore";
import { seededRng } from "../domain/rng";
import { createLocalStoragePort } from "../storage/localStoragePort";
import type { StoragePort } from "../storage/types";
import type { Word } from "../domain/types";

const bank: Word[] = [
  { id: "sofa", ar: "كنبة", en: "Sofa" },
  { id: "wall", ar: "حائط", en: "Wall" },
  { id: "car", ar: "سيارة", en: "Car" },
];

const noopStorage: StoragePort = {
  load: () => null,
  save: () => {},
  clear: () => {},
};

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

function fresh(storage: StoragePort = noopStorage) {
  return createSessionStore({
    rng: seededRng(99),
    words: bank,
    storage,
  });
}

function fourPlayers() {
  return [
    { id: "1", displayName: "أحمد" },
    { id: "2", displayName: "سارة" },
    { id: "3", displayName: "ليان" },
    { id: "4", displayName: "عمر" },
  ];
}

function completeRoundToResults(store: ReturnType<typeof fresh>) {
  for (let i = 0; i < 4; i++) {
    store.getState().confirmIdentity();
    store.getState().dismissReveal();
  }
  store.getState().readyToVote();
  const { voteOrder, villainIds } = store.getState();
  for (let i = 0; i < voteOrder.length; i++) {
    const voterId = store.getState().currentPlayerId();
    const targetId =
      villainIds[0] !== voterId
        ? villainIds[0]
        : voteOrder.find((id) => id !== voterId)!;
    store.getState().selectTarget(targetId);
    store.getState().confirmVote();
    store.getState().dismissAfterVote();
  }
}

describe("sessionStore", () => {
  it("starts a round and deals secrets", () => {
    const store = fresh();
    store.getState().setPlayers(fourPlayers());
    store.getState().setVillainCount(1);
    store.getState().startRound();

    expect(store.getState().phase).toBe("dealing");
    expect(store.getState().dealOrder).toHaveLength(4);
    expect(store.getState().villainIds).toHaveLength(1);
    expect(store.getState().word).not.toBeNull();
  });

  it("advances to discussion after all reveals dismissed", () => {
    const store = fresh();
    store.getState().setPlayers(fourPlayers());
    store.getState().startRound();

    for (let i = 0; i < 4; i++) {
      store.getState().confirmIdentity();
      store.getState().dismissReveal();
    }

    expect(store.getState().phase).toBe("discussion");
    expect(store.getState().passIndex).toBe(0);
    expect(store.getState().revealUnlocked).toBe(false);
  });

  it("readyToVote then cast+confirm+dismiss all yields results with lastScore", () => {
    const store = fresh();
    store.getState().setPlayers(fourPlayers());
    store.getState().startRound();

    for (let i = 0; i < 4; i++) {
      store.getState().confirmIdentity();
      store.getState().dismissReveal();
    }

    store.getState().readyToVote();
    expect(store.getState().phase).toBe("voting");
    expect(store.getState().voteOrder).toHaveLength(4);

    const { voteOrder, villainIds } = store.getState();
    for (let i = 0; i < voteOrder.length; i++) {
      const voterId = store.getState().currentPlayerId();
      expect(voterId).toBe(voteOrder[i]);
      const targetId =
        villainIds[0] !== voterId
          ? villainIds[0]
          : voteOrder.find((id) => id !== voterId)!;
      store.getState().selectTarget(targetId);
      store.getState().confirmVote();
      store.getState().dismissAfterVote();
    }

    expect(store.getState().phase).toBe("results");
    expect(store.getState().lastScore).not.toBeNull();
    expect(store.getState().prevVillainIds).toEqual(villainIds);
  });

  it("illegal cast during dealing is a no-op", () => {
    const store = fresh();
    store.getState().setPlayers(fourPlayers());
    store.getState().startRound();

    expect(store.getState().phase).toBe("dealing");
    store.getState().selectTarget("2");
    store.getState().confirmVote();

    expect(store.getState().pendingTargetId).toBeNull();
    expect(store.getState().votes).toEqual([]);
    expect(store.getState().phase).toBe("dealing");
  });

  it("rejects self-vote without setting pending or changing votes", () => {
    const store = fresh();
    store.getState().setPlayers(fourPlayers());
    store.getState().startRound();

    for (let i = 0; i < 4; i++) {
      store.getState().confirmIdentity();
      store.getState().dismissReveal();
    }
    store.getState().readyToVote();

    const voterId = store.getState().currentPlayerId();
    expect(voterId).not.toBeNull();
    store.getState().selectTarget(voterId!);

    expect(store.getState().pendingTargetId).toBeNull();
    expect(store.getState().votes).toEqual([]);
  });

  it("startRound is a no-op with fewer than 4 players", () => {
    const store = fresh();
    store.getState().setPlayers([
      { id: "1", displayName: "أحمد" },
      { id: "2", displayName: "سارة" },
      { id: "3", displayName: "ليان" },
    ]);

    store.getState().startRound();

    expect(store.getState().phase).toBe("setup");
    expect(store.getState().dealOrder).toEqual([]);
    expect(store.getState().word).toBeNull();
  });

  it("setVillainCount(2) is a no-op when players < 8", () => {
    const store = fresh();
    store.getState().setPlayers(fourPlayers());

    store.getState().setVillainCount(2);

    expect(store.getState().villainCount).toBe(1);
  });

  it("currentSecret is null when locked, reveals after confirmIdentity, and lockReveal hides without advancing passIndex", () => {
    const store = fresh();
    store.getState().setPlayers(fourPlayers());
    store.getState().startRound();

    expect(store.getState().currentSecret()).toBeNull();

    store.getState().confirmIdentity();
    const secret = store.getState().currentSecret();
    expect(secret).not.toBeNull();
    expect(secret!.type === "villain" || secret!.type === "word").toBe(true);

    const passIndexBefore = store.getState().passIndex;
    store.getState().lockReveal();

    expect(store.getState().currentSecret()).toBeNull();
    expect(store.getState().passIndex).toBe(passIndexBefore);
    expect(store.getState().revealUnlocked).toBe(false);
  });

  it("newRound from results returns to dealing", () => {
    const store = fresh();
    store.getState().setPlayers(fourPlayers());
    store.getState().startRound();
    completeRoundToResults(store);

    expect(store.getState().phase).toBe("results");

    store.getState().newRound();

    expect(store.getState().phase).toBe("dealing");
    expect(store.getState().dealOrder).toHaveLength(4);
    expect(store.getState().word).not.toBeNull();
    expect(store.getState().villainIds).toHaveLength(1);
  });

  it("endSession transitions to sessionEnd from results", () => {
    const store = fresh();
    store.getState().setPlayers(fourPlayers());
    store.getState().startRound();
    completeRoundToResults(store);

    store.getState().endSession();

    expect(store.getState().phase).toBe("sessionEnd");
  });

  it("startNewSession from sessionEnd clears scores and returns home", () => {
    const store = fresh();
    store.getState().setPlayers(fourPlayers());
    store.getState().startRound();
    completeRoundToResults(store);
    store.getState().endSession();

    expect(store.getState().sessionScores).not.toEqual({});

    store.getState().startNewSession();

    expect(store.getState().phase).toBe("setup");
    expect(store.getState().boot).toBe("home");
    expect(store.getState().uiRoute).toBe("home");
    expect(store.getState().sessionScores).toEqual({});
    expect(store.getState().word).toBeNull();
    expect(store.getState().players).toHaveLength(4);
  });

  it("abortRound from dealing returns to setup preserving sessionScores", () => {
    const store = fresh();
    store.getState().setPlayers(fourPlayers());
    store.getState().startRound();
    completeRoundToResults(store);
    store.getState().newRound();

    const scoresBeforeAbort = { ...store.getState().sessionScores };

    store.getState().abortRound();

    expect(store.getState().phase).toBe("setup");
    expect(store.getState().sessionScores).toEqual(scoresBeforeAbort);
    expect(store.getState().word).toBeNull();
    expect(store.getState().dealOrder).toEqual([]);
    expect(store.getState().villainIds).toEqual([]);
    expect(store.getState().uiRoute).toBe("setup");
  });

  it("readyToVote during dealing is a no-op", () => {
    const store = fresh();
    store.getState().setPlayers(fourPlayers());
    store.getState().startRound();

    store.getState().readyToVote();

    expect(store.getState().phase).toBe("dealing");
    expect(store.getState().voteOrder).toEqual([]);
  });

  it("persist then hydrate on a new store restores mid-round state", () => {
    const memory = createLocalStoragePort(createMemoryStorage());
    const store = fresh(memory);
    store.getState().setPlayers(fourPlayers());
    store.getState().setLocale("en");
    store.getState().startRound();
    store.getState().confirmIdentity();
    store.getState().dismissReveal();
    store.getState().markRevealTipSeen();

    const snapshot = store.getState();
    expect(snapshot.phase).toBe("dealing");
    expect(snapshot.passIndex).toBe(1);

    const restored = fresh(memory);
    restored.getState().hydrate();
    const next = restored.getState();

    expect(next.phase).toBe("dealing");
    expect(next.passIndex).toBe(1);
    expect(next.villainIds).toEqual(snapshot.villainIds);
    expect(next.word?.id).toBe(snapshot.word?.id);
    expect(next.dealOrder).toEqual(snapshot.dealOrder);
    expect(next.players).toEqual(snapshot.players);
    expect(next.locale).toBe("en");
    expect(next.usedWordIds).toEqual(snapshot.usedWordIds);
    expect(next.prevVillainIds).toEqual(snapshot.prevVillainIds);
    expect(next.sessionScores).toEqual(snapshot.sessionScores);
    expect(next.tips.sawRevealTip).toBe(true);
    expect(next.boot).toBe("app");
    expect(next.uiRoute).toBe("play");
  });
});
