import { createStore, type StoreApi } from "zustand/vanilla";
import { pickWord } from "../domain/wordBank";
import { pickVillains } from "../domain/roles";
import { scoreRound } from "../domain/scoring";
import { shuffle } from "../domain/shuffle";
import type {
  Phase,
  Player,
  PlayerId,
  Rng,
  ScoreOutput,
  Vote,
  Word,
} from "../domain/types";
import type { PersistedSession, StoragePort } from "../storage/types";

export type SessionDeps = {
  rng: Rng;
  words: readonly Word[];
  storage: StoragePort;
};

function isRoundInProgress(phase: Phase): boolean {
  return phase !== "setup" && phase !== "sessionEnd";
}

export function serialize(state: SessionState): PersistedSession {
  return {
    version: 1,
    locale: state.locale,
    players: state.players.map((p) => ({ ...p })),
    villainCount: state.villainCount,
    sessionScores: { ...state.sessionScores },
    usedWordIds: [...state.usedWordIds],
    prevVillainIds: [...state.prevVillainIds],
    tips: { ...state.tips },
    round: {
      phase: state.phase,
      word: state.word ? { ...state.word } : null,
      villainIds: [...state.villainIds],
      dealOrder: [...state.dealOrder],
      voteOrder: [...state.voteOrder],
      passIndex: state.passIndex,
      revealUnlocked: state.revealUnlocked,
      votes: state.votes.map((v) => ({ ...v })),
      pendingTargetId: state.pendingTargetId,
      score: state.lastScore,
      previousWordId: state.previousWordId,
    },
  };
}

export function applyPersisted(
  session: PersistedSession,
  set: StoreApi<SessionState>["setState"],
): void {
  const round = session.round;
  const phase = round?.phase ?? "setup";
  const inProgress = isRoundInProgress(phase);

  let voteConfirmedForCurrent = false;
  if (round && phase === "voting") {
    const voterId = round.voteOrder[round.passIndex];
    if (voterId) {
      voteConfirmedForCurrent = round.votes.some((v) => v.voterId === voterId);
    }
  }

  let boot: SessionState["boot"] = "home";
  let uiRoute: SessionState["uiRoute"] = "home";
  if (inProgress || phase === "sessionEnd") {
    boot = "app";
    uiRoute = "play";
  } else if (session.players.length > 0) {
    boot = "app";
    uiRoute = "setup";
  }

  set({
    locale: session.locale,
    players: session.players.map((p) => ({ ...p })),
    villainCount: session.villainCount,
    sessionScores: { ...session.sessionScores },
    usedWordIds: [...session.usedWordIds],
    prevVillainIds: [...session.prevVillainIds],
    tips: { ...session.tips },
    phase,
    word: round?.word ? { ...round.word } : null,
    villainIds: round ? [...round.villainIds] : [],
    dealOrder: round ? [...round.dealOrder] : [],
    voteOrder: round ? [...round.voteOrder] : [],
    passIndex: round?.passIndex ?? 0,
    revealUnlocked: round?.revealUnlocked ?? false,
    votes: round ? round.votes.map((v) => ({ ...v })) : [],
    pendingTargetId: round?.pendingTargetId ?? null,
    lastScore: round?.score ?? null,
    previousWordId: round?.previousWordId ?? null,
    voteConfirmedForCurrent,
    boot,
    uiRoute,
  });
}

export type SecretView =
  | { type: "villain" }
  | { type: "word"; word: Word }
  | null;

export type SessionState = {
  phase: Phase;
  players: Player[];
  villainCount: 1 | 2;
  locale: "ar" | "en";
  sessionScores: Record<PlayerId, number>;
  usedWordIds: string[];
  prevVillainIds: PlayerId[];
  word: Word | null;
  villainIds: PlayerId[];
  dealOrder: PlayerId[];
  voteOrder: PlayerId[];
  passIndex: number;
  revealUnlocked: boolean;
  votes: Vote[];
  pendingTargetId: PlayerId | null;
  voteConfirmedForCurrent: boolean;
  lastScore: ScoreOutput | null;
  previousWordId: string | null;
  tips: { sawRevealTip: boolean; sawVoteTip: boolean };
  boot: "home" | "app";
  uiRoute: "home" | "setup" | "play";

  setPlayers: (players: Player[]) => void;
  addPlayer: (player: Player) => void;
  removePlayer: (id: PlayerId) => void;
  setVillainCount: (count: 1 | 2) => void;
  setLocale: (locale: "ar" | "en") => void;

  startRound: () => void;
  confirmIdentity: () => void;
  dismissReveal: () => void;
  lockReveal: () => void;
  readyToVote: () => void;
  selectTarget: (targetId: PlayerId) => void;
  confirmVote: () => void;
  dismissAfterVote: () => void;
  newRound: () => void;
  endSession: () => void;
  abortRound: () => void;
  startNewSession: () => void;
  markRevealTipSeen: () => void;
  markVoteTipSeen: () => void;

  currentPlayerId: () => PlayerId | null;
  currentSecret: () => SecretView;
  playerName: (id: PlayerId) => string;

  persist: () => void;
  hydrate: () => void;
};

function uniqueTrimmedNames(players: readonly Player[]): boolean {
  const names = players.map((p) => p.displayName.trim());
  if (names.some((n) => n.length === 0)) return false;
  return new Set(names).size === names.length;
}

function canStartRound(players: readonly Player[], villainCount: 1 | 2): boolean {
  const n = players.length;
  if (n < 4 || n > 12) return false;
  if (!uniqueTrimmedNames(players)) return false;
  if (villainCount === 2 && n < 8) return false;
  return true;
}

function clearRoundFields(): Pick<
  SessionState,
  | "word"
  | "villainIds"
  | "dealOrder"
  | "voteOrder"
  | "passIndex"
  | "revealUnlocked"
  | "votes"
  | "pendingTargetId"
  | "voteConfirmedForCurrent"
  | "lastScore"
> {
  return {
    word: null,
    villainIds: [],
    dealOrder: [],
    voteOrder: [],
    passIndex: 0,
    revealUnlocked: false,
    votes: [],
    pendingTargetId: null,
    voteConfirmedForCurrent: false,
    lastScore: null,
  };
}

function beginRound(
  deps: SessionDeps,
  get: () => SessionState,
  commit: (partial: Partial<SessionState>) => void,
): void {
  const state = get();
  const players = state.players;
  let villainCount = state.villainCount;
  if (villainCount === 2 && players.length < 8) villainCount = 1;
  if (!canStartRound(players, villainCount)) return;

  const playerIds = players.map((p) => p.id);
  // Prefer last-round villains still on state (results → newRound), else stored prev
  const prevVillains =
    state.villainIds.length > 0 ? state.villainIds : state.prevVillainIds;

  const { word, nextUsedIds } = pickWord(
    deps.words,
    state.usedWordIds,
    state.previousWordId ?? undefined,
    deps.rng,
  );
  const villainIds = pickVillains(
    playerIds,
    villainCount,
    prevVillains,
    deps.rng,
  );
  const dealOrder = shuffle(playerIds, deps.rng);

  const scores: Record<PlayerId, number> = { ...state.sessionScores };
  for (const id of playerIds) {
    if (scores[id] === undefined) scores[id] = 0;
  }

  commit({
    phase: "dealing",
    villainCount,
    word,
    villainIds,
    dealOrder,
    voteOrder: [],
    passIndex: 0,
    revealUnlocked: false,
    votes: [],
    pendingTargetId: null,
    voteConfirmedForCurrent: false,
    lastScore: null,
    usedWordIds: nextUsedIds,
    prevVillainIds: prevVillains,
    sessionScores: scores,
    boot: "app",
    uiRoute: "play",
  });
}

export function createSessionStore(
  deps: SessionDeps,
): StoreApi<SessionState> {
  return createStore<SessionState>((set, get) => {
    const commit = (partial: Partial<SessionState>) => {
      set(partial);
      deps.storage.save(serialize(get()));
    };

    return {
    phase: "setup",
    players: [],
    villainCount: 1,
    locale: "ar",
    sessionScores: {},
    usedWordIds: [],
    prevVillainIds: [],
    word: null,
    villainIds: [],
    dealOrder: [],
    voteOrder: [],
    passIndex: 0,
    revealUnlocked: false,
    votes: [],
    pendingTargetId: null,
    voteConfirmedForCurrent: false,
    lastScore: null,
    previousWordId: null,
    tips: { sawRevealTip: false, sawVoteTip: false },
    boot: "home",
    uiRoute: "setup",

    setPlayers(players) {
      commit({ players: [...players] });
    },

    addPlayer(player) {
      const { players } = get();
      if (players.length >= 12) return;
      if (players.some((p) => p.id === player.id)) return;
      commit({ players: [...players, player] });
    },

    removePlayer(id) {
      const { players, phase } = get();
      if (phase !== "setup") return;
      commit({ players: players.filter((p) => p.id !== id) });
    },

    setVillainCount(count) {
      if (count !== 1 && count !== 2) return;
      if (count === 2 && get().players.length < 8) return;
      commit({ villainCount: count });
    },

    setLocale(locale) {
      if (locale !== "ar" && locale !== "en") return;
      commit({ locale });
    },

    startRound() {
      if (get().phase !== "setup") return;
      beginRound(deps, get, commit);
    },

    confirmIdentity() {
      const { phase, revealUnlocked } = get();
      if (revealUnlocked) return;
      if (phase !== "dealing" && phase !== "voting") return;
      commit({ revealUnlocked: true });
    },

    dismissReveal() {
      const { phase, revealUnlocked, passIndex, dealOrder } = get();
      if (phase !== "dealing" || !revealUnlocked) return;
      const nextIndex = passIndex + 1;
      if (nextIndex >= dealOrder.length) {
        commit({
          revealUnlocked: false,
          passIndex: 0,
          phase: "discussion",
        });
        return;
      }
      commit({ revealUnlocked: false, passIndex: nextIndex });
    },

    lockReveal() {
      if (!get().revealUnlocked) return;
      commit({ revealUnlocked: false });
    },

    readyToVote() {
      const { phase, players } = get();
      if (phase !== "discussion") return;
      const voteOrder = shuffle(
        players.map((p) => p.id),
        deps.rng,
      );
      commit({
        phase: "voting",
        voteOrder,
        passIndex: 0,
        votes: [],
        pendingTargetId: null,
        voteConfirmedForCurrent: false,
        revealUnlocked: false,
      });
    },

    selectTarget(targetId) {
      const { phase, voteConfirmedForCurrent, players } = get();
      if (phase !== "voting" || voteConfirmedForCurrent) return;
      const voterId = get().currentPlayerId();
      if (!voterId) return;
      if (targetId === voterId) return;
      if (!players.some((p) => p.id === targetId)) return;
      commit({ pendingTargetId: targetId });
    },

    confirmVote() {
      const {
        phase,
        pendingTargetId,
        voteConfirmedForCurrent,
        votes,
      } = get();
      if (phase !== "voting" || voteConfirmedForCurrent) return;
      if (pendingTargetId === null) return;
      const voterId = get().currentPlayerId();
      if (!voterId) return;
      if (votes.some((v) => v.voterId === voterId)) return;
      commit({
        votes: [...votes, { voterId, targetId: pendingTargetId }],
        voteConfirmedForCurrent: true,
        pendingTargetId: null,
      });
    },

    dismissAfterVote() {
      const {
        phase,
        voteConfirmedForCurrent,
        passIndex,
        voteOrder,
        votes,
        players,
        villainIds,
        sessionScores,
        word,
      } = get();
      if (phase !== "voting" || !voteConfirmedForCurrent) return;

      const nextIndex = passIndex + 1;
      if (nextIndex >= voteOrder.length) {
        const score = scoreRound({
          playerIds: players.map((p) => p.id),
          villainIds,
          votes,
        });
        const nextScores = { ...sessionScores };
        for (const id of Object.keys(score.deltas)) {
          nextScores[id] = (nextScores[id] ?? 0) + score.deltas[id];
        }
        commit({
          phase: "results",
          passIndex: 0,
          voteConfirmedForCurrent: false,
          pendingTargetId: null,
          lastScore: score,
          sessionScores: nextScores,
          prevVillainIds: [...villainIds],
          previousWordId: word?.id ?? get().previousWordId,
        });
        return;
      }
      commit({
        passIndex: nextIndex,
        voteConfirmedForCurrent: false,
        pendingTargetId: null,
        revealUnlocked: false,
      });
    },

    newRound() {
      if (get().phase !== "results") return;
      beginRound(deps, get, commit);
    },

    endSession() {
      if (get().phase !== "results") return;
      commit({ phase: "sessionEnd" });
    },

    abortRound() {
      const { phase } = get();
      if (phase === "setup" || phase === "sessionEnd") return;
      commit({
        phase: "setup",
        ...clearRoundFields(),
        uiRoute: "setup",
      });
    },

    startNewSession() {
      if (get().phase !== "sessionEnd") return;
      commit({
        phase: "setup",
        ...clearRoundFields(),
        sessionScores: {},
        usedWordIds: [],
        prevVillainIds: [],
        previousWordId: null,
        boot: "home",
        uiRoute: "home",
      });
    },

    markRevealTipSeen() {
      const { tips } = get();
      if (tips.sawRevealTip) return;
      commit({ tips: { ...tips, sawRevealTip: true } });
    },

    markVoteTipSeen() {
      const { tips } = get();
      if (tips.sawVoteTip) return;
      commit({ tips: { ...tips, sawVoteTip: true } });
    },

    currentPlayerId() {
      const { phase, dealOrder, voteOrder, passIndex } = get();
      if (phase === "dealing") {
        return dealOrder[passIndex] ?? null;
      }
      if (phase === "voting") {
        return voteOrder[passIndex] ?? null;
      }
      return null;
    },

    currentSecret() {
      const { revealUnlocked, phase, villainIds, word } = get();
      if (!revealUnlocked || phase !== "dealing") return null;
      const playerId = get().currentPlayerId();
      if (!playerId) return null;
      if (villainIds.includes(playerId)) return { type: "villain" };
      if (!word) return null;
      return { type: "word", word };
    },

    playerName(id) {
      return get().players.find((p) => p.id === id)?.displayName ?? "";
    },

    persist() {
      deps.storage.save(serialize(get()));
    },

    hydrate() {
      const session = deps.storage.load();
      if (!session || session.version !== 1) return;
      applyPersisted(session, set);
    },
  };
  });
}
