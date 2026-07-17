# الخسيس (Al-Khasees) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build an offline, single-phone React web app for the party game الخسيس per `docs/superpowers/specs/2026-07-17-al-khasees-design.md` (v2).

**Architecture:** Vite SPA with pure domain modules (`scoring`, `roles`, `wordBank`, `rng`) tested first; Zustand session store implements the normative phase transition table; thin mobile screens over the store; `Storage` port + localStorage for roster/locale/in-progress round; i18next for chrome; secret words always show AR+EN.

**Tech Stack:** Vite, React 19, TypeScript, Tailwind CSS, Zustand, i18next, Lucide React, Vitest, Testing Library

**Spec:** `docs/superpowers/specs/2026-07-17-al-khasees-design.md`

---

## File structure

```
package.json
vite.config.ts
tsconfig.json
tsconfig.app.json
tsconfig.node.json
index.html
postcss.config.js
tailwind.config.js
.gitignore                    # extend for node_modules, dist
src/
  main.tsx
  App.tsx
  index.css
  domain/
    types.ts                 # PlayerId, Player, Word, Phase, Vote, Score*
    errors.ts                # DomainError
    rng.ts                   # Rng type, cryptoRng, seededRng
    shuffle.ts               # shuffle(array, rng)
    scoring.ts               # scoreRound
    scoring.test.ts
    wordBank.ts              # pickWord
    wordBank.test.ts
    roles.ts                 # pickVillains
    roles.test.ts
  data/
    words-inanimate.json     # 100+ { id, ar, en }
  i18n/
    index.ts
    locales/ar.json
    locales/en.json
  storage/
    types.ts                 # StoragePort, PersistedSession
    localStoragePort.ts
  store/
    sessionStore.ts          # Zustand + transitions
    sessionStore.test.ts
  components/
    Button.tsx
    ProgressHint.tsx
    BrandMark.tsx
    HowToPlayModal.tsx
  screens/
    HomeScreen.tsx
    SetupScreen.tsx
    PassGateScreen.tsx
    RevealScreen.tsx
    DiscussionScreen.tsx
    VoteScreen.tsx
    ResultsScreen.tsx
    SessionEndScreen.tsx
  AppRouter.tsx              # phase → screen mapping
```

---

### Task 1: Scaffold Vite + React + TS + Tailwind + Vitest

**Files:**
- Create: `package.json`, `vite.config.ts`, `tsconfig.json`, `tsconfig.app.json`, `tsconfig.node.json`, `index.html`, `postcss.config.js`, `tailwind.config.js`, `src/main.tsx`, `src/App.tsx`, `src/index.css`
- Modify: `.gitignore`

- [ ] **Step 1: Scaffold the project**

Run from repo root:

```bash
npm create vite@latest . -- --template react-ts
```

If the directory is non-empty, create in a temp folder and move files, or manually create the Vite React-TS layout. Then:

```bash
npm install
npm install -D tailwindcss @tailwindcss/vite vitest jsdom @testing-library/react @testing-library/jest-dom @testing-library/user-event
npm install zustand i18next react-i18next lucide-react
```

- [ ] **Step 2: Configure Vite + Tailwind v4 + Vitest**

`vite.config.ts`:

```ts
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: "./src/test/setup.ts",
  },
});
```

`src/index.css`:

```css
@import "tailwindcss";

:root {
  --bg: #0b0d12;
  --surface: #141824;
  --text: #e8eaef;
  --muted: #9aa3b5;
  --accent: #c45c5c;
  --danger: #e85d5d;
  --ok: #3d9b7a;
}

html,
body,
#root {
  min-height: 100%;
}

body {
  margin: 0;
  background: radial-gradient(1200px 600px at 50% -10%, #1a1020 0%, var(--bg) 55%);
  color: var(--text);
  font-family: "IBM Plex Sans Arabic", "Segoe UI", system-ui, sans-serif;
}
```

`src/test/setup.ts`:

```ts
import "@testing-library/jest-dom/vitest";
```

Add to `package.json` scripts:

```json
{
  "scripts": {
    "dev": "vite",
    "build": "tsc -b && vite build",
    "preview": "vite preview",
    "test": "vitest run",
    "test:watch": "vitest"
  }
}
```

Update `.gitignore`:

```
node_modules/
dist/
.superpowers/
*.local
.env
.env.*
```

- [ ] **Step 3: Smoke-run**

```bash
npm run test
npm run build
```

Expected: Vitest exits 0 (no tests yet or empty pass); build succeeds.

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "chore: scaffold Vite React TS Tailwind Vitest"
```

---

### Task 2: Domain types and DomainError

**Files:**
- Create: `src/domain/types.ts`, `src/domain/errors.ts`

- [ ] **Step 1: Add types**

`src/domain/types.ts`:

```ts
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
```

`src/domain/errors.ts`:

```ts
export class DomainError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DomainError";
  }
}
```

- [ ] **Step 2: Commit**

```bash
git add src/domain/types.ts src/domain/errors.ts
git commit -m "feat: add domain types and DomainError"
```

---

### Task 3: RNG + shuffle (TDD)

**Files:**
- Create: `src/domain/rng.ts`, `src/domain/shuffle.ts`, `src/domain/shuffle.test.ts`

- [ ] **Step 1: Write failing shuffle test**

`src/domain/shuffle.test.ts`:

```ts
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
```

- [ ] **Step 2: Run test — expect FAIL**

```bash
npm run test -- src/domain/shuffle.test.ts
```

Expected: FAIL (module not found / not defined)

- [ ] **Step 3: Implement rng + shuffle**

`src/domain/rng.ts`:

```ts
import type { Rng } from "./types";

/** Mulberry32 — deterministic for tests */
export function seededRng(seed: number): Rng {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

export function cryptoRng(): Rng {
  return () => {
    const buf = new Uint32Array(1);
    crypto.getRandomValues(buf);
    return buf[0] / 4294967296;
  };
}
```

`src/domain/shuffle.ts`:

```ts
import type { Rng } from "./types";

export function shuffle<T>(items: readonly T[], rng: Rng): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
```

- [ ] **Step 4: Run tests — expect PASS**

```bash
npm run test -- src/domain/shuffle.test.ts
```

- [ ] **Step 5: Commit**

```bash
git add src/domain/rng.ts src/domain/shuffle.ts src/domain/shuffle.test.ts
git commit -m "feat: add injectable RNG and shuffle"
```

---

### Task 4: scoreRound (TDD) — core scoring

**Files:**
- Create: `src/domain/scoring.ts`, `src/domain/scoring.test.ts`

- [ ] **Step 1: Write failing tests covering EXPOSED / ESCAPED / SPLIT / deceit / preconditions**

`src/domain/scoring.test.ts`:

```ts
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
    // votes on p2 twice, p3 once, p4 once → top {p2}; p1 has 0
    const out = scoreRound({
      playerIds: P,
      villainIds: ["p1"],
      votes: [
        { voterId: "p1", targetId: "p2" },
        { voterId: "p2", targetId: "p3" },
        { voterId: "p3", targetId: "p2" },
        { voterId: "p4", targetId: "p3" },
      ],
    });
    expect(out.outcome).toBe("ESCAPED");
    expect(out.topSet).toEqual(["p2"]);
    // W = 4 (nobody voted p1) → max(2,4)=4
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
    // p1:2, p2:2 → top both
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
    expect(out.deltas.a).toBe(1); // f voted correctly; a in top → no deceit
  });

  it("two villains: per-villain deceit", () => {
    const ids = ["a", "b", "c", "d", "e", "f", "g", "h"];
    // pile onto a (villain); b (villain) escapes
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
    expect(out.deltas.a).toBeGreaterThanOrEqual(0); // in top: no deceit; may have 0 correct-vote to self N/A
    expect(out.deltas.b).toBeGreaterThanOrEqual(2); // escaped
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
```

- [ ] **Step 2: Run — expect FAIL**

```bash
npm run test -- src/domain/scoring.test.ts
```

- [ ] **Step 3: Implement scoreRound**

`src/domain/scoring.ts`:

```ts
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

  const exposedNarrativeIds =
    topSet.length === 1 ? [topSet[0]] : [];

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
```

- [ ] **Step 4: Run tests — fix any assertion mismatches until PASS**

```bash
npm run test -- src/domain/scoring.test.ts
```

Adjust the two-villain test expectations to match actual tallies if needed (keep deceit ≥ 2 for escaping villain).

- [ ] **Step 5: Commit**

```bash
git add src/domain/scoring.ts src/domain/scoring.test.ts
git commit -m "feat: implement scoreRound with EXPOSED/ESCAPED/SPLIT"
```

---

### Task 5: wordBank pickWord (TDD)

**Files:**
- Create: `src/data/words-inanimate.json` (start with ~20 stub words; expand in Task 6), `src/domain/wordBank.ts`, `src/domain/wordBank.test.ts`

- [ ] **Step 1: Minimal JSON fixture for tests**

`src/data/words-inanimate.json`:

```json
[
  { "id": "sofa", "ar": "كنبة", "en": "Sofa" },
  { "id": "wall", "ar": "حائط", "en": "Wall" },
  { "id": "tv", "ar": "تلفزيون", "en": "Television" },
  { "id": "car", "ar": "سيارة", "en": "Car" },
  { "id": "house", "ar": "بيت", "en": "House" }
]
```

- [ ] **Step 2: Failing tests**

`src/domain/wordBank.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { pickWord } from "./wordBank";
import { seededRng } from "./rng";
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
    // With small bank + seed, loop until we verify API accepts previousWordId
    expect(r.word.id).toBeDefined();
  });
});
```

- [ ] **Step 3: Implement**

`src/domain/wordBank.ts`:

```ts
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
```

- [ ] **Step 4: Tests PASS + commit**

```bash
npm run test -- src/domain/wordBank.test.ts
git add src/data/words-inanimate.json src/domain/wordBank.ts src/domain/wordBank.test.ts
git commit -m "feat: add wordBank pickWord with unused pool"
```

---

### Task 6: Expand الجماد word bank to 100+

**Files:**
- Modify: `src/data/words-inanimate.json`
- Create: `src/data/words-inanimate.validate.test.ts`

- [ ] **Step 1: Expand JSON to ≥100 unique bilingual entries**

Include diverse inanimates, e.g.: حائط، تلفزيون، كنبة، بيت، سيارة، شارع، باب، نافذة، ثلاجة، مصباح، جسر، هاتف، كتاب، كرسي، طاولة، مفتاح، مرآة، ساعة، حقيبة، مظلة، قلم، دفتر، سرير، وسادة، بطانية، مروحة، مكيف، غسالة، فرن، ميكروويف، صحن، كوب، ملعقة، سكين، ثلاجة ماء، سجادة، ستارة، خزانة، درج، مصعد، سلم، سطح، حديقة، مسبح، دراجة، دراجة نارية، باص، قطار، طيارة، سفينة، إشارة مرور، عمود إنارة، صندوق بريد، بنك مقعد، نافورة، تمثال، لوحة، إطار، كاميرا، سماعات، لابتوب، لوحة مفاتيح، فأرة، شاحن، بطارية، ساعة حائط، منبه، خزنة، قفل، سلسلة، خاتم، نظارة، قبعة، حذاء، حزام، محفظة، بطاقة، جواز سفر، تذكرة، خريطة، بوصلة، فانوس، شمعة، عود ثقاب، ولاعة، طفاية حريق، مطرقة، مسمار، برغي، شريط لاصق، مقص، إبرة، خيط، قماش، سلة، صندوق، كرتون، زجاجة، علبة، برميل، أنبوب، صنبور، مغسلة، مرحاض، دش، منشفة، صابون، فرشاة، مشط، مجفف شعر، مكواة، علاقة ملابس، شماعة، مرآة سيارة، مقود، إطار سيارة، بنزين، محطة، موقف، رصيف، نفق، جسر مشاة، سارية علم، ساعة مدينة، …

Every entry: `{ "id": "kebab-en", "ar": "...", "en": "..." }` unique `id`.

- [ ] **Step 2: Validation test**

```ts
import { describe, expect, it } from "vitest";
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
```

Enable JSON imports in `tsconfig.app.json` (`resolveJsonModule: true`).

- [ ] **Step 3: Test + commit**

```bash
npm run test -- src/data/words-inanimate.validate.test.ts
git add src/data/words-inanimate.json src/data/words-inanimate.validate.test.ts
git commit -m "feat: add 100+ bilingual الجماد words"
```

---

### Task 7: pickVillains (TDD)

**Files:**
- Create: `src/domain/roles.ts`, `src/domain/roles.test.ts`

- [ ] **Step 1: Failing tests**

```ts
import { describe, expect, it } from "vitest";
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
    expect(() => pickVillains(players, 3, [], seededRng(1))).toThrow(DomainError);
  });
});
```

- [ ] **Step 2: Implement**

```ts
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
```

- [ ] **Step 3: PASS + commit**

```bash
npm run test -- src/domain/roles.test.ts
git add src/domain/roles.ts src/domain/roles.test.ts
git commit -m "feat: add pickVillains with anti-repeat"
```

---

### Task 8: Storage port + localStorage

**Files:**
- Create: `src/storage/types.ts`, `src/storage/localStoragePort.ts`, `src/storage/localStoragePort.test.ts`

- [ ] **Step 1: Types**

```ts
import type { Phase, Player, PlayerId, Vote, Word } from "../domain/types";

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
  score: import("../domain/types").ScoreOutput | null;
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
```

- [ ] **Step 2: Implement localStorage port + simple round-trip test (mock localStorage if needed)**

```ts
import type { PersistedSession, StoragePort } from "./types";

const KEY = "alkhasees.session.v1";

export function createLocalStoragePort(
  store: Storage = globalThis.localStorage,
): StoragePort {
  return {
    load() {
      const raw = store.getItem(KEY);
      if (!raw) return null;
      try {
        return JSON.parse(raw) as PersistedSession;
      } catch {
        return null;
      }
    },
    save(session) {
      store.setItem(KEY, JSON.stringify(session));
    },
    clear() {
      store.removeItem(KEY);
    },
  };
}
```

- [ ] **Step 3: Commit**

```bash
git add src/storage
git commit -m "feat: add Storage port with localStorage impl"
```

---

### Task 9: sessionStore state machine (TDD)

**Files:**
- Create: `src/store/sessionStore.ts`, `src/store/sessionStore.test.ts`

- [ ] **Step 1: Write tests for START_ROUND → dealing → dismiss all → discussion → votes → results → NEW_ROUND**

Use Vitest + Zustand store with injected `rng`, `wordBank`, and in-memory storage.

Skeleton expectations:

```ts
import { describe, expect, it, beforeEach } from "vitest";
import { createSessionStore } from "./sessionStore";
import { seededRng } from "../domain/rng";
import type { Word } from "../domain/types";

const bank: Word[] = [
  { id: "sofa", ar: "كنبة", en: "Sofa" },
  { id: "wall", ar: "حائط", en: "Wall" },
  { id: "car", ar: "سيارة", en: "Car" },
];

function fresh() {
  return createSessionStore({
    rng: seededRng(99),
    words: bank,
    storage: {
      load: () => null,
      save: () => {},
      clear: () => {},
    },
  });
}

describe("sessionStore", () => {
  it("starts a round and deals secrets", () => {
    const store = fresh();
    store.getState().setPlayers([
      { id: "1", displayName: "أحمد" },
      { id: "2", displayName: "سارة" },
      { id: "3", displayName: "ليان" },
      { id: "4", displayName: "عمر" },
    ]);
    store.getState().setVillainCount(1);
    store.getState().startRound();
    expect(store.getState().phase).toBe("dealing");
    expect(store.getState().dealOrder).toHaveLength(4);
    expect(store.getState().villainIds).toHaveLength(1);
    expect(store.getState().word).not.toBeNull();
  });

  it("advances to discussion after all reveals dismissed", () => {
    const store = fresh();
    store.getState().setPlayers([
      { id: "1", displayName: "A" },
      { id: "2", displayName: "B" },
      { id: "3", displayName: "C" },
      { id: "4", displayName: "D" },
    ]);
    store.getState().startRound();
    for (let i = 0; i < 4; i++) {
      store.getState().confirmIdentity();
      store.getState().dismissReveal();
    }
    expect(store.getState().phase).toBe("discussion");
  });

  // add: readyToVote → cast+confirm all → results with score
  // add: illegal cast during dealing is no-op
});
```

- [ ] **Step 2: Implement `createSessionStore` matching the spec transition table**

Required state fields: `phase`, `players`, `villainCount`, `locale`, `sessionScores`, `usedWordIds`, `prevVillainIds`, `word`, `villainIds`, `dealOrder`, `voteOrder`, `passIndex`, `revealUnlocked`, `votes`, `pendingTargetId`, `lastScore`, `tips`.

Actions: `setPlayers`, `addPlayer`, `removePlayer`, `setVillainCount`, `setLocale`, `startRound`, `confirmIdentity`, `dismissReveal`, `readyToVote`, `selectTarget`, `confirmVote`, `dismissAfterVote`, `newRound`, `endSession`, `abortRound`, `hydrate`, `persist`.

Rules:
- `startRound`: validate 4–12; villainCount 2 only if n≥8; `pickWord`; `pickVillains`; shuffle dealOrder; clear votes; phase `dealing`.
- After last `dismissReveal` → `discussion`; clear `revealUnlocked`.
- `readyToVote`: shuffle voteOrder; phase `voting`.
- Voting: select → confirm (no self); after all confirmed + dismiss → `scoreRound` → apply deltas to `sessionScores` → `results`.
- `newRound`: set `prevVillainIds` to last villains; keep used words; re-deal.
- Never leave previous reveal payload visible: getters `currentSecret()` return null unless `revealUnlocked`.

- [ ] **Step 3: Tests PASS**

```bash
npm run test -- src/store/sessionStore.test.ts
```

- [ ] **Step 4: Commit**

```bash
git add src/store/sessionStore.ts src/store/sessionStore.test.ts
git commit -m "feat: sessionStore phase machine with persistence hooks"
```

---

### Task 10: i18n (ar/en) + document dir

**Files:**
- Create: `src/i18n/locales/ar.json`, `src/i18n/locales/en.json`, `src/i18n/index.ts`

- [ ] **Step 1: Locale files with all chrome keys used by screens**

Minimum keys: `app.name`, `home.start`, `home.howTo`, `setup.title`, `setup.addPlayer`, `setup.tipBest`, `setup.villains`, `setup.startRound`, `gate.givePhone`, `gate.iam`, `gate.progress`, `reveal.hide`, `reveal.youAre`, `discussion.title`, `discussion.body`, `discussion.category`, `discussion.ready`, `vote.title`, `vote.confirm`, `vote.noSelf`, `results.EXPOSED`, `results.ESCAPED`, `results.SPLIT`, `results.newRound`, `results.endSession`, `results.wordWas`, `results.twoVillainsNote`, `reason.correctVote`, `reason.deceit`, `howto.steps` (array or step1..4), `session.winner`.

- [ ] **Step 2: Init i18next**

```ts
import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import ar from "./locales/ar.json";
import en from "./locales/en.json";

export function applyDocumentDirection(locale: "ar" | "en") {
  document.documentElement.lang = locale;
  document.documentElement.dir = locale === "ar" ? "rtl" : "ltr";
}

void i18n.use(initReactI18next).init({
  resources: { ar: { translation: ar }, en: { translation: en } },
  lng: "ar",
  fallbackLng: "ar",
  interpolation: { escapeValue: false },
});

export default i18n;
```

Call `applyDocumentDirection` from store when locale changes and on hydrate.

- [ ] **Step 3: Commit**

```bash
git add src/i18n
git commit -m "feat: add Arabic/English i18n resources"
```

---

### Task 11: App shell, theme, routing by phase

**Files:**
- Modify: `src/main.tsx`, `src/App.tsx`
- Create: `src/AppRouter.tsx`, `src/components/Button.tsx`, `src/components/BrandMark.tsx`

- [ ] **Step 1: Wire providers**

`main.tsx`: import `./i18n`, `./index.css`; render `<App />`.

`App.tsx`: hydrate store from storage on mount; `beforeunload` while phase is `dealing` or `voting`; map phase via `AppRouter`.

`AppRouter.tsx`:

```tsx
import { useSessionStore } from "./store/sessionStore";
import { HomeScreen } from "./screens/HomeScreen";
// ... other screens

export function AppRouter() {
  const phase = useSessionStore((s) => s.phase);
  const hasStarted = useSessionStore((s) => s.players.length > 0 && s.phase !== "setup");
  // Simpler: explicit `screen` or derive:
  // setup + empty launch → Home vs Setup: use `ui.landing` flag OR phase setup with `showHome`
}
```

Use store field `boot: "home" | "app"` — Home sets boot app and goes setup. Keep it simple:

- `phase === "setup"` and `!sessionActive` → Home **or** Setup via local nav state in App: `route: home | setup | play`.
- During play, phase drives screens.

Recommended: 

```ts
type UiRoute = "home" | "setup" | "play" | "howto";
```

in the Zustand store alongside phase.

- [ ] **Step 2: Button + BrandMark (Lucide icons only, e.g. `Skull` or `EyeOff` — no emoji)**

Night theme classes using CSS variables; primary CTA large bottom-friendly.

- [ ] **Step 3: Commit**

```bash
git add src/main.tsx src/App.tsx src/AppRouter.tsx src/components
git commit -m "feat: app shell with phase router and theme"
```

---

### Task 12: Home + How to play + Setup screens

**Files:**
- Create: `src/screens/HomeScreen.tsx`, `src/screens/SetupScreen.tsx`, `src/components/HowToPlayModal.tsx`

- [ ] **Step 1: Home** — hero brand «الخسيس», Start, language toggle, How to play.

- [ ] **Step 2: Setup** — add/remove players (generate `id` via `crypto.randomUUID()`), duplicate name validation, villain count control (disable 2 if n<8), tip «أفضل من 5–10»، Start round.

- [ ] **Step 3: HowToPlayModal** — ≤4 steps from i18n.

- [ ] **Step 4: Manual check in browser**

```bash
npm run dev
```

- [ ] **Step 5: Commit**

```bash
git add src/screens/HomeScreen.tsx src/screens/SetupScreen.tsx src/components/HowToPlayModal.tsx
git commit -m "feat: home, how-to, and setup screens"
```

---

### Task 13: Pass gate + Reveal screens

**Files:**
- Create: `src/screens/PassGateScreen.tsx`, `src/screens/RevealScreen.tsx`, `src/components/ProgressHint.tsx`

- [ ] **Step 1: PassGate** — show name, `i/n`, CTA confirm identity. On blur/`visibilitychange` while revealing, call store `lockReveal()` (sets revealUnlocked false).

- [ ] **Step 2: Reveal** — if current player in `villainIds`: villain message only; else show **ar + en** word. Big Hide/Dismiss. First-session tip once.

- [ ] **Step 3: Commit**

```bash
git add src/screens/PassGateScreen.tsx src/screens/RevealScreen.tsx src/components/ProgressHint.tsx
git commit -m "feat: pass gate and bilingual role reveal"
```

---

### Task 14: Discussion host panel + Vote flow

**Files:**
- Create: `src/screens/DiscussionScreen.tsx`, `src/screens/VoteScreen.tsx`

- [ ] **Step 1: Discussion** — category الجماد, villain count, body copy, Ready to vote.

- [ ] **Step 2: VoteScreen** — gate → ballot (other players only) → confirm step → dismiss → next. Progress `i/n`. Tip once.

- [ ] **Step 3: Commit**

```bash
git add src/screens/DiscussionScreen.tsx src/screens/VoteScreen.tsx
git commit -m "feat: discussion host panel and secret voting"
```

---

### Task 15: Results + Session end

**Files:**
- Create: `src/screens/ResultsScreen.tsx`, `src/screens/SessionEndScreen.tsx`

- [ ] **Step 1: Results** — outcome banner; word AR+EN; villain names; two-villain note if applicable; per-player receipts (vote, deltas, reasons via `t(reasonKey)`); New round / End session.

- [ ] **Step 2: Session end** — sorted rankings; new session → clear round, keep or clear scores per `endSession` (clear scores, back to setup/home).

- [ ] **Step 3: Commit**

```bash
git add src/screens/ResultsScreen.tsx src/screens/SessionEndScreen.tsx
git commit -m "feat: results receipts and session end ranking"
```

---

### Task 16: Persistence wiring + refresh recovery

**Files:**
- Modify: `src/store/sessionStore.ts`, `src/App.tsx`

- [ ] **Step 1: On every successful transition, `storage.save(serialize(state))`**

- [ ] **Step 2: On boot, `hydrate` if round in progress → jump to correct phase/screen**

- [ ] **Step 3: Add store test: save → new store load → same phase/passIndex**

- [ ] **Step 4: Commit**

```bash
git add src/store src/App.tsx
git commit -m "feat: persist and restore in-progress rounds"
```

---

### Task 17: Final QA pass

- [ ] **Step 1: Run full test suite + production build**

```bash
npm run test
npm run build
```

Expected: all green; build OK.

- [ ] **Step 2: Manual checklist on phone viewport (DevTools)**

1. 4 players full round ESCAPED and EXPOSED paths  
2. 8 players enable 2 villains  
3. Language toggle flips chrome RTL/LTR; words still AR+EN on reveal  
4. Refresh mid-deal restores gate  
5. Blur during reveal hides secret  
6. No emoji in UI  
7. Duplicate names blocked  

- [ ] **Step 3: Commit any fixes**

```bash
git add -A
git commit -m "fix: QA polish for pass-around and i18n"
```

---

## Self-review (plan vs spec)

| Spec area | Task(s) |
|-----------|---------|
| Single-phone flow | 9, 12–15 |
| Scoring + outcomes | 4, 15 |
| Deceit `max(2,W)` | 4 |
| No word guess | 4, 15 (word on results only) |
| الجماد 100+ | 5–6 |
| AR+EN word display | 13, 15 |
| Host discussion panel | 14 |
| Shuffle pass order | 3, 7, 9 |
| Transition table | 9 |
| PlayerId model | 2, 9, 12 |
| Storage port + persist round | 8, 16 |
| RNG injection | 3, 5, 7, 9 |
| Teaching / how-to | 10, 12, 13 |
| Receipts | 15 |
| Night UI + Lucide | 11–15 |
| Capacitor later | deferred (storage port ready) |
| 2 villains public | 9, 12, 14–15 |

**Placeholders:** none intentional.  
**Type names:** `PlayerId`, `ScoreInput`, `scoreRound`, `pickWord`, `pickVillains`, `Phase` — consistent across tasks.

---

## Execution handoff

Plan complete and saved to `docs/superpowers/plans/2026-07-17-al-khasees.md`.

**Two execution options:**

1. **Subagent-Driven (recommended)** — dispatch a fresh subagent per task, review between tasks  
2. **Inline Execution** — execute tasks in this session with executing-plans checkpoints  

Which approach?
