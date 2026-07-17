import { pickVillains } from "./roles";
import { seededRng } from "./rng";
import { DomainError } from "./errors";

const players = ["a", "b", "c", "d", "e", "f"];

describe("pickVillains", () => {
  it("returns requested count", () => {
    const v = pickVillains(players, 1, [], seededRng(1));
    expect(v).toHaveLength(1);
    expect(players).toContain(v[0]);
  });

  it("prefers excluding previous villains when enough eligible", () => {
    const prev = ["a", "b"];
    for (let seed = 0; seed < 30; seed++) {
      const v = pickVillains(players, 1, prev, seededRng(seed));
      expect(prev).not.toContain(v[0]);
    }
  });

  it("falls back to full set when exclusion too large", () => {
    const v = pickVillains(["a", "b", "c", "d"], 2, ["a", "b", "c"], seededRng(2));
    expect(v).toHaveLength(2);
  });

  it("throws on invalid count", () => {
    expect(() =>
      pickVillains(players, 3 as 1 | 2, [], seededRng(1)),
    ).toThrow(DomainError);
  });
});
