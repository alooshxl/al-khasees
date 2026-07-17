import { createSessionStore } from "./sessionStore";
import { seededRng } from "../domain/rng";
import type { Word } from "../domain/types";

const bank: Word[] = [
  { id: "sofa", ar: "كنبة", en: "Sofa" },
  { id: "wall", ar: "حائط", en: "Wall" },
  { id: "car", ar: "سيارة", en: "Car" },
];

const noopStorage = {
  load: () => null,
  save: () => {},
  clear: () => {},
};

function fresh() {
  return createSessionStore({
    rng: seededRng(99),
    words: bank,
    storage: noopStorage,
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
});
