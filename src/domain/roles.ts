import { DomainError } from "./errors";
import type { PlayerId, Rng } from "./types";
import { shuffle } from "./shuffle";

export function pickVillains(
  playerIds: readonly PlayerId[],
  count: 1 | 2,
  prevVillainIds: readonly PlayerId[],
  rng: Rng,
): PlayerId[] {
  if (count !== 1 && count !== 2) throw new DomainError("count must be 1 or 2");
  if (playerIds.length < count) throw new DomainError("not enough players");

  const prev = new Set(prevVillainIds);
  let eligible = playerIds.filter((id) => !prev.has(id));
  if (eligible.length < count) eligible = [...playerIds];

  return shuffle(eligible, rng).slice(0, count);
}
