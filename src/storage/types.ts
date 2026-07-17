import type { Phase, Player, PlayerId, Vote, Word, ScoreOutput } from "../domain/types";

export type PersistedRound = {
  phase: Phase;
  word: Word | null;
  villainIds: PlayerId[];
  dealOrder: PlayerId[];
  voteOrder: PlayerId[];
  passIndex: number;
  revealUnlocked: boolean;
  votes: Vote[];
  pendingTargetId: PlayerId | null;
  score: ScoreOutput | null;
  previousWordId: string | null;
};

export type PersistedSession = {
  version: 1;
  locale: "ar" | "en";
  players: Player[];
  villainCount: 1 | 2;
  sessionScores: Record<PlayerId, number>;
  usedWordIds: string[];
  prevVillainIds: PlayerId[];
  round: PersistedRound | null;
  tips: { sawRevealTip: boolean; sawVoteTip: boolean };
};

export type StoragePort = {
  load(): PersistedSession | null;
  save(session: PersistedSession): void;
  clear(): void;
};
