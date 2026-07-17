import { describe, expect, it } from "vitest";
import { scoreRound } from "./scoring";
import { DomainError } from "./errors";

const P = ["p1", "p2", "p3", "p4"];

describe("scoreRound", () => {
  it("EXPOSED: unique top is villain; voters +1; no deceit", () => {
    const out = scoreRound({
      playerIds: P,
      villainIds: ["p1"],
      votes: [
        { voterId: "p1", targetId: "p2" },
        { voterId: "p2", targetId: "p1" },
        { voterId: "p3", targetId: "p1" },
        { voterId: "p4", targetId: "p1" },
      ],
    });
    expect(out.outcome).toBe("EXPOSED");
    expect(out.deltas.p1).toBe(0);
    expect(out.deltas.p2).toBe(1);
    expect(out.deltas.p3).toBe(1);
    expect(out.deltas.p4).toBe(1);
    expect(out.exposedNarrativeIds).toEqual(["p1"]);
  });

  it("ESCAPED: deceit is max(2, W) where W = votes not on that villain", () => {
    const out = scoreRound({
      playerIds: P,
      villainIds: ["p1"],
      votes: [
        { voterId: "p1", targetId: "p2" },
        { voterId: "p2", targetId: "p3" },
        { voterId: "p3", targetId: "p2" },
        { voterId: "p4", targetId: "p2" },
      ],
    });
    expect(out.outcome).toBe("ESCAPED");
    expect(out.topSet).toEqual(["p2"]);
    expect(out.deltas.p1).toBe(4);
    expect(out.deltas.p2).toBe(0);
    expect(out.deltas.p3).toBe(0);
    expect(out.deltas.p4).toBe(0);
  });

  it("SPLIT: tie including villain — no deceit for villain in top set", () => {
    const out = scoreRound({
      playerIds: P,
      villainIds: ["p1"],
      votes: [
        { voterId: "p1", targetId: "p2" },
        { voterId: "p2", targetId: "p1" },
        { voterId: "p3", targetId: "p1" },
        { voterId: "p4", targetId: "p2" },
      ],
    });
    expect(out.outcome).toBe("SPLIT");
    expect(out.topSet.sort()).toEqual(["p1", "p2"]);
    expect(out.deltas.p1).toBe(0);
    expect(out.deltas.p2).toBe(1);
    expect(out.deltas.p3).toBe(1);
    expect(out.exposedNarrativeIds).toEqual([]);
  });

  it("SPLIT: all distinct votes — everyone in top set", () => {
    const six = ["a", "b", "c", "d", "e", "f"];
    const out = scoreRound({
      playerIds: six,
      villainIds: ["a"],
      votes: [
        { voterId: "a", targetId: "b" },
        { voterId: "b", targetId: "c" },
        { voterId: "c", targetId: "d" },
        { voterId: "d", targetId: "e" },
        { voterId: "e", targetId: "f" },
        { voterId: "f", targetId: "a" },
      ],
    });
    expect(out.outcome).toBe("SPLIT");
    expect(out.deltas.f).toBe(1);
  });

  it("two villains: per-villain deceit", () => {
    const ids = ["a", "b", "c", "d", "e", "f", "g", "h"];
    const votes = ids.map((id) => ({
      voterId: id,
      targetId: id === "a" ? "c" : "a",
    }));
    const out = scoreRound({
      playerIds: ids,
      villainIds: ["a", "b"],
      votes,
    });
    expect(out.topSet).toEqual(["a"]);
    expect(out.deltas.b).toBeGreaterThanOrEqual(2);
  });

  it("throws on self-vote", () => {
    expect(() =>
      scoreRound({
        playerIds: P,
        villainIds: ["p1"],
        votes: [
          { voterId: "p1", targetId: "p1" },
          { voterId: "p2", targetId: "p1" },
          { voterId: "p3", targetId: "p1" },
          { voterId: "p4", targetId: "p1" },
        ],
      }),
    ).toThrow(DomainError);
  });

  it("throws if vote count mismatch", () => {
    expect(() =>
      scoreRound({
        playerIds: P,
        villainIds: ["p1"],
        votes: [{ voterId: "p1", targetId: "p2" }],
      }),
    ).toThrow(DomainError);
  });
});
