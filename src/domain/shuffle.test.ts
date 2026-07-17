import { describe, expect, it } from "vitest";
import { shuffle } from "./shuffle";
import { seededRng } from "./rng";

describe("shuffle", () => {
  it("is deterministic with the same seed", () => {
    const a = shuffle([1, 2, 3, 4, 5], seededRng(42));
    const b = shuffle([1, 2, 3, 4, 5], seededRng(42));
    expect(a).toEqual(b);
  });

  it("returns a permutation of the input", () => {
    const input = ["a", "b", "c", "d"];
    const out = shuffle(input, seededRng(7));
    expect([...out].sort()).toEqual([...input].sort());
    expect(out).not.toBe(input);
  });
});
