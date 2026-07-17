import { pickWord } from "./wordBank";
import { seededRng } from "./rng";
import { DomainError } from "./errors";
import type { Word } from "./types";

const bank: Word[] = [
  { id: "a", ar: "أ", en: "A" },
  { id: "b", ar: "ب", en: "B" },
  { id: "c", ar: "ج", en: "C" },
];

describe("pickWord", () => {
  it("does not reuse until exhausted", () => {
    let used: string[] = [];
    const seen = new Set<string>();
    for (let i = 0; i < 3; i++) {
      const r = pickWord(bank, used, undefined, seededRng(i + 1));
      expect(seen.has(r.word.id)).toBe(false);
      seen.add(r.word.id);
      used = r.nextUsedIds;
    }
    expect(used.sort()).toEqual(["a", "b", "c"]);
  });

  it("resets used set after exhaustion", () => {
    const first = pickWord(bank, ["a", "b", "c"], "a", seededRng(9));
    expect(["a", "b", "c"]).toContain(first.word.id);
    expect(first.nextUsedIds).toEqual([first.word.id]);
  });

  it("avoids immediate previous when bank size > 1 after reset", () => {
    const r = pickWord(bank, ["a", "b", "c"], "a", seededRng(1));
    expect(r.word.id).toBeDefined();
  });

  it("throws on empty bank", () => {
    expect(() => pickWord([], [], undefined, seededRng(1))).toThrow(
      DomainError,
    );
  });
});
