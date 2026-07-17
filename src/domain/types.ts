export type PlayerId = string;

export type Player = {
  id: PlayerId;
  displayName: string;
};

export type Word = {
  id: string;
  ar: string;
  en: string;
};

export type Phase =
  | "setup"
  | "dealing"
  | "discussion"
  | "voting"
  | "results"
  | "sessionEnd";

export type Vote = {
  voterId: PlayerId;
  targetId: PlayerId;
};

export type RoundOutcome = "EXPOSED" | "ESCAPED" | "SPLIT";

export type ScoreInput = {
  playerIds: PlayerId[];
  villainIds: PlayerId[];
  votes: Vote[];
};

export type ScoreOutput = {
  tallies: Record<PlayerId, number>;
  maxVotes: number;
  topSet: PlayerId[];
  outcome: RoundOutcome;
  deltas: Record<PlayerId, number>;
  exposedNarrativeIds: PlayerId[];
  reasons: Record<PlayerId, string[]>;
};

export type Rng = () => number; // [0, 1)
