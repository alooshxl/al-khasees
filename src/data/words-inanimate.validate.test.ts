import words from "../data/words-inanimate.json";

describe("words-inanimate", () => {
  it("has at least 100 unique ids with ar and en", () => {
    expect(words.length).toBeGreaterThanOrEqual(100);
    const ids = words.map((w) => w.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const w of words) {
      expect(w.ar.trim().length).toBeGreaterThan(0);
      expect(w.en.trim().length).toBeGreaterThan(0);
    }
  });
});
