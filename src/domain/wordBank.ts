import type { Rng, Word } from "./types";
import { DomainError } from "./errors";

export function pickWord(
  bank: readonly Word[],
  usedIds: readonly string[],
  previousWordId: string | undefined,
  rng: Rng,
): { word: Word; nextUsedIds: string[] } {
  if (bank.length === 0) throw new DomainError("empty word bank");

  let pool = bank.filter((w) => !usedIds.includes(w.id));
  let nextUsed = [...usedIds];

  if (pool.length === 0) {
    pool = [...bank];
    nextUsed = [];
    if (previousWordId && pool.length > 1) {
      const withoutPrev = pool.filter((w) => w.id !== previousWordId);
      if (withoutPrev.length > 0) pool = withoutPrev;
    }
  }

  const idx = Math.floor(rng() * pool.length);
  const word = pool[idx];
  return { word, nextUsedIds: [...nextUsed, word.id] };
}
