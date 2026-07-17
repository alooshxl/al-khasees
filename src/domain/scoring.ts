import { DomainError } from "./errors";
import type { PlayerId, ScoreInput, ScoreOutput, RoundOutcome } from "./types";

function assertPreconditions(input: ScoreInput): void {
  const { playerIds, villainIds, votes } = input;
  if (votes.length !== playerIds.length) {
    throw new DomainError("votes.length must equal playerIds.length");
  }
  const voterSet = new Set<PlayerId>();
  for (const v of votes) {
    if (voterSet.has(v.voterId)) throw new DomainError("duplicate voter");
    voterSet.add(v.voterId);
    if (!playerIds.includes(v.voterId)) throw new DomainError("unknown voter");
    if (!playerIds.includes(v.targetId)) throw new DomainError("unknown target");
    if (v.voterId === v.targetId) throw new DomainError("self-vote forbidden");
  }
  if (voterSet.size !== playerIds.length) {
    throw new DomainError("every player must vote exactly once");
  }
  if (villainIds.length !== 1 && villainIds.length !== 2) {
    throw new DomainError("villainIds length must be 1 or 2");
  }
  for (const id of villainIds) {
    if (!playerIds.includes(id)) throw new DomainError("villain not in players");
  }
  if (new Set(villainIds).size !== villainIds.length) {
    throw new DomainError("duplicate villains");
  }
}

export function scoreRound(input: ScoreInput): ScoreOutput {
  assertPreconditions(input);
  const { playerIds, villainIds, votes } = input;

  const tallies: Record<PlayerId, number> = {};
  for (const id of playerIds) tallies[id] = 0;
  for (const v of votes) tallies[v.targetId] += 1;

  const maxVotes = Math.max(...playerIds.map((id) => tallies[id]));
  const topSet = playerIds.filter((id) => tallies[id] === maxVotes);

  const villainSet = new Set(villainIds);
  const deltas: Record<PlayerId, number> = {};
  const reasons: Record<PlayerId, string[]> = {};
  for (const id of playerIds) {
    deltas[id] = 0;
    reasons[id] = [];
  }

  for (const v of votes) {
    if (villainSet.has(v.targetId)) {
      deltas[v.voterId] += 1;
      reasons[v.voterId].push("reason.correctVote");
    }
  }

  for (const villainId of villainIds) {
    if (!topSet.includes(villainId)) {
      const W = votes.filter((v) => v.targetId !== villainId).length;
      const gain = Math.max(2, W);
      deltas[villainId] += gain;
      reasons[villainId].push("reason.deceit");
    }
  }

  const topVillains = topSet.filter((id) => villainSet.has(id));
  let outcome: RoundOutcome;
  if (topSet.length === 1 && villainSet.has(topSet[0])) {
    outcome = "EXPOSED";
  } else if (topVillains.length === 0) {
    outcome = "ESCAPED";
  } else {
    outcome = "SPLIT";
  }

  const exposedNarrativeIds = topSet.length === 1 ? [topSet[0]] : [];

  return {
    tallies,
    maxVotes,
    topSet,
    outcome,
    deltas,
    exposedNarrativeIds,
    reasons,
  };
}
