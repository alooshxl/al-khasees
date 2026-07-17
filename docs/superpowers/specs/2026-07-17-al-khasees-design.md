# الخسيس (Al-Khasees) — Design Spec

**Date:** 2026-07-17  
**Revised:** 2026-07-17 (post multi-POV review)  
**Status:** Approved for implementation planning (v2)  
**Genre:** Local multiplayer social deduction (pass-one-phone)  
**Inspiration:** برة السالفة / Out of the Loop — adapted rules

---

## 0. Revision notes (v2)

Incorporated adversarial reviews from game-design, engineering, and product/UX POVs.

**Kept (user-locked):** single phone offline; no word-guess phase; free off-phone discussion; الجماد-only MVP; 1 or 2 villains; AR/EN; Vite stack; night mysterious tone; icons only.

**Changed in v2:**

| Area | Change |
|------|--------|
| Scoring | Deceit payout raised so الخسيس is not a points trap; round outcomes named |
| Words on reveal | Show **Arabic + English together** (fairness in mixed sessions) |
| Discussion UI | Host panel (not empty idle) |
| Pass ceremony | Progress indicator; faster confirm; shuffle pass order each round |
| Results | Score receipts + tie explainers; shoutable outcome line |
| Teaching | How-to + first-reveal / first-vote tips |
| Engineering | Transition table, PlayerId model, scoring preconditions, RNG port, persist in-progress round, storage port |
| Copy | Playful menace microcopy; 4p supported with “best at 5+” guidance |

---

## 1. Product summary

**الخسيس** is a party game for one shared phone. Most players see a secret word from the category **الجماد** (Inanimate). One or two players are **الخسيس** and do not see the word. After a free verbal discussion (phone used only as a host panel), everyone votes secretly for who they think the scoundrel is. There is **no word-guess phase**. Points come from correct votes and successful deceit (weighted so escape is worth seeking).

### Goals

- Fast to start at gatherings (no accounts, no network required)
- Excellent mobile pass-around UX (**fast** ceremony, not only private)
- Bilingual Arabic ↔ English UI; **words always shown in both languages** on reveal/results
- Mysterious but playful tone matching the name
- Icons only (Lucide) — no emojis

### Non-goals (MVP)

- Online multiplayer / rooms
- Extra word categories beyond الجماد
- Word guessing by الخسيس
- App Store / Play Store release (Capacitor packaging later)
- Accounts, ads, backend
- App-enforced question turns or hard discussion timers

---

## 2. Players & session rules

| Rule | Decision |
|------|----------|
| Players | 4–12 (UI tip: **best with 5–10**; 4 is chaos mode) |
| Identity | Each player has opaque `id` + `displayName` (logic never keys off raw name alone) |
| Villains default | 1 |
| Two villains | Optional when player count ≥ 8; count is **public** in settings |
| Villains know each other? | **No** |
| Session length | Open-ended rounds until **End session** |
| Between rounds | Same players & settings; **New round** from results |
| Languages | Full UI AR/EN toggle; **secret words always AR+EN on screen** |

---

## 3. Round flow

```
setup → dealing → discussion → voting → results
         ↑_________________________________|
                          (or sessionEnd)
```

1. **Setup** — Enter 4–12 unique display names; language; villains 1/(2 if ≥8); category fixed: الجماد. Optional: recall last roster from storage.
2. **Dealing (phone passes)** — Pass order is a **shuffled** permutation of players each round.
   - Gate: “Give phone to {name}” + progress `i / n` → confirm “I am {name}”
   - Reveal: **word in AR + EN** **or** “You are الخسيس” (no word)
   - Dismiss clears secret from UI/store visibility → next
3. **Discussion** — **Host panel** (not blank): category chip, public villain count, short “don’t peek / talk freely” line, large **Ready to vote**. No turn timer in MVP.
4. **Voting (phone passes)** — New **shuffled** order. Same gate pattern. Everyone votes, including villains. **Cannot vote for self.** Confirm step: “Your vote: X — Confirm.” Invariant: every player casts exactly one vote before results.
5. **Results** — Shoutable outcome → receipts → tallies → villains → word (AR+EN) → round deltas → session totals → **New round** or **End session**.

---

## 4. Scoring

### Round outcomes (UI must show one primary label)

| Outcome | Condition | Plain meaning |
|---------|-----------|---------------|
| **EXPOSED** | Top set is exactly one player and that player is a villain | الخسيس انكشف |
| **ESCAPED** | No villain is in the top set | الخسيس نجا |
| **SPLIT** | Top set has 2+ players, and it intersects villains **or** is an all-way tie / mixed mess | تعادل / انكشاف جزئي |

Definition reminder: `max` = highest vote count; **top set** = all players with `max` votes.  
If every player received the same positive tally (e.g. all votes distinct → everyone has 1), top set = all players → deceit impossible → treat as **SPLIT**.

### Points

1. **Correct vote:** each voter whose `targetId ∈ villainIds` scores **+1**.
2. **Deceit:** each villain **not** in the top set scores  
   **`+ max(2, W)`** where `W` = number of voters whose target was **not** that villain.  
   (Escaping must beat farming +1s from the room.)
3. Villain **in** the top set (sole or tied): **no deceit**; voters who picked them still get +1 if applicable.

### Two-villain mode

- One vote per player (unchanged).
- Deceit evaluated **per villain** via top-set membership + formula above.
- `exposedNarrativeIds`: only if exactly one player has unique `max`; else empty (UI relies on outcome label + receipts, not a conflicting story).
- Results must include one fixed sentence: villains do not know each other; one vote each.

### No word guess

الخسيس never guesses the word. Closure: show the word on results so villains learn what they missed.

---

## 5. Randomness & fairness

- **Word:** uniform among unused this session; on exhaust, clear used set and reshuffle; if bank size > 1, avoid immediate repeat of the previous round’s word when possible.
- **Villain(s):** sample `count` from `players \ prevVillainIds` when `|eligible| >= count`; else from all players. Anti-repeat is per-player membership (not “same pair” logic beyond that).
- **Pass order:** shuffle independently for dealing and for voting each round.
- **RNG:** domain functions take injectable `rng: () => number` in `[0,1)`. Production: `crypto.getRandomValues`; tests: seeded PRNG.

---

## 6. UX & visual design

### Tone

Night / mysterious / tense surfaces with **playful menace** microcopy (not humorless). One restrained accent (deep crimson **or** cold teal — pick at implement). Brand **الخسيس** is hero-level on Home.

### Privacy + speed during pass-around

- Gate → confirm → reveal → dismiss (required).
- Progress `i / n`; primary CTA in thumb zone; short imperative copy.
- On `visibilitychange` / blur during reveal: hide secret immediately.
- Clear previous player’s secret from store/UI on dismiss; never leave it mounted.
- Prefer hold-friendly large hide control; avoid notification-prone long dwell (copy: pass quickly).

### Discussion host panel

Must include: category, villain count, one job sentence, **Ready to vote**. Not an empty black screen.

### Teaching (MVP)

1. Home: **How to play** ≤4 steps (host read-aloud), always reachable.
2. Setup: one-line scoring summary.
3. Once per session: coach mark on first reveal + first ballot.
4. Results: every point line answers **why** (templated strings).

### Results

- Header: outcome label (EXPOSED / ESCAPED / SPLIT) in AR/EN.
- **Score receipts** per player: vote target, +1?, deceit?, reason.
- Tie explainer copy when SPLIT.
- Full ballot list visible by default in receipts (honesty > mystery after round ends).
- Word shown AR+EN.

### Icons & mobile

Lucide only. Single-column, large targets, safe-area, dim-light readable, WCAG-minded contrast for primary text. Truncate long display names on gates.

### Name entry

Trim + normalize for duplicate detection (Arabic variants best-effort); chips; last-roster recall; warn on duplicates.

---

## 7. Architecture

### Stack (MVP)

| Layer | Choice |
|-------|--------|
| App | Vite + React + TypeScript |
| Styling | Tailwind CSS (**logical properties** for RTL: `ms`/`me`, `ps`/`pe`, `start`/`end`) |
| State | Zustand + **explicit event/transition table** (below) |
| i18n | i18next; set `lang` + `dir` on `<html>` together |
| Icons | Lucide React (mirror only directional icons) |
| Words | Static JSON bilingual bank; CI validate unique ids |
| Storage | **`Storage` port** → `localStorage` now; Capacitor Preferences later |
| Persist | locale, roster `{id,displayName}`, sessionScores, usedWordIds, prevVillainIds, **in-progress round blob** |
| Later | Capacitor; hardware back → phase-safe handler |

No backend. Offline-first.

### Modules

1. **wordBank** — pick unused word (`rng`)
2. **roles** — assign villains (`rng`, anti-repeat)
3. **scoring** — pure `scoreRound(input) → output` (throws on precondition fail)
4. **sessionStore** — phase machine + players + tallies
5. **storage** — port implementation
6. **ui screens** — thin views

### Player model

```ts
type PlayerId = string; // opaque (e.g. ulid)
type Player = { id: PlayerId; displayName: string };
```

### Scoring API (normative)

```ts
type ScoreInput = {
  playerIds: PlayerId[];
  villainIds: PlayerId[]; // length 1 or 2, subset of playerIds
  votes: { voterId: PlayerId; targetId: PlayerId }[];
};

type ScoreOutput = {
  tallies: Record<PlayerId, number>;
  maxVotes: number;
  topSet: PlayerId[];
  outcome: "EXPOSED" | "ESCAPED" | "SPLIT";
  deltas: Record<PlayerId, number>;
  exposedNarrativeIds: PlayerId[]; // unique max only; else []
  reasons: Record<PlayerId, string[]>; // machine keys for i18n templates
};

// Preconditions (DomainError):
// - votes.length === playerIds.length
// - unique voterIds covering all players
// - no self-votes; every targetId ∈ playerIds
// - villainIds valid length/subset
```

### Phase transition table (normative)

| From | Event | Guard | To | Effects |
|------|-------|-------|-----|---------|
| `setup` | `START_ROUND` | 4–12 players; unique names; villainCount valid | `dealing` | assign word+villains; shuffle deal order; `passIndex=0`; clear votes/reveal |
| `dealing` | `CONFIRM_IDENTITY` | current pass player | `dealing` | `revealUnlocked=true` |
| `dealing` | `DISMISS_REVEAL` | `revealUnlocked` | `dealing` or `discussion` | clear reveal; `passIndex++` or advance when done |
| `discussion` | `READY_TO_VOTE` | — | `voting` | shuffle vote order; `passIndex=0`; votes=[] |
| `voting` | `CAST_VOTE` | not self; not yet voted; valid target | `voting` | append vote (pending confirm) |
| `voting` | `CONFIRM_VOTE` | pending vote exists | `voting` | lock vote; clear secret UI |
| `voting` | `DISMISS_AFTER_VOTE` | vote locked | `voting` or `results` | `passIndex++` or `scoreRound` + phase |
| `results` | `NEW_ROUND` | — | `dealing` | keep session scores + used words + prevVillains; re-roll |
| `results` | `END_SESSION` | — | `sessionEnd` | freeze rankings |
| `*` | `ABORT_ROUND` | user confirm | `setup` | discard unfinished round points; keep session scores |

**Invariants:** at most one reveal unlocked; after dismiss, no secret fields readable in UI state; cannot vote/deal out of phase (no-op + optional dev assert).

### Guards (setup)

- Block start if &lt;4, &gt;12, empty/duplicate display names
- Two-villain control disabled unless `players.length >= 8`
- Vote requires selected other player + confirm

---

## 8. Content: category الجماد

Target **100+** bilingual inanimate entries.

```json
{ "id": "sofa", "ar": "كنبة", "en": "Sofa" }
```

Reveal/results show **both** `ar` and `en` every time (UI chrome language independent).

Prefer diverse sub-flavors inside the list (furniture, transit, buildings, tools, etc.) so consecutive rounds feel different even within one category.

---

## 9. i18n

- All chrome strings in `ar` / `en`
- Default: Arabic (RTL) first launch
- Switching language updates chrome immediately; words already bilingual on secret screens
- Outcome + receipt reason strings are i18n keys driven by `ScoreOutput.reasons`

---

## 10. Error handling & persistence

- Inline validation on setup
- Anti-repeat fallback documented in §5
- Word bank load failure blocks start
- **Refresh mid-round:** restore in-progress blob (phase, indices, votes, secrets, scores). Socially required for MVP — not deferred.
- `beforeunload` warning while `dealing` or `voting`
- Android/Capacitor later: back button must not bypass guards

---

## 11. Testing strategy

- **Unit:** `scoreRound` — single/two villains; EXPOSED/ESCAPED/SPLIT; all-distinct votes; deceit `max(2,W)`; precondition throws
- **Unit:** word picker unused/exhaust/avoid-immediate-repeat; villain anti-repeat with injected rng
- **Unit:** transition guards (illegal events no-op)
- **Smoke:** full round happy path + new round
- **Manual:** pass-around on real phone; blur hides reveal; bilingual word readable

---

## 12. Screen inventory

1. Home (brand + Start + language + How to play)
2. Players editor (ids under the hood)
3. Round settings (can be combined with setup in UI)
4. Pass gate (+ progress)
5. Role reveal (AR+EN word or villain)
6. Discussion **host panel**
7. Vote gate + ballot + confirm
8. Results (outcome + receipts + totals)
9. Session end ranking
10. How to play (modal or route)

---

## 13. Future (explicitly later)

- More categories
- Capacitor iOS/Android builds
- Optional soft discussion timer
- Optional guided question turns
- Simultaneous look-away rituals / haptics
- Category rotation tags as first-class filters

---

## 14. Decision log

| Topic | Choice |
|-------|--------|
| Play mode | Single phone, offline |
| MVP categories | الجماد only |
| Discussion | Off-phone free talk + host panel |
| Voting | Secret individual + confirm |
| Word guess | **Removed** (word shown on results only) |
| Villain score | Deceit if not in top set; **`+max(2,W)`** |
| Round labels | EXPOSED / ESCAPED / SPLIT |
| Word display | **AR+EN always** on reveal/results |
| Players | 4–12 (tip best 5–10); 2 villains optional at 8+ |
| Session end | Manual; open rounds |
| Villain votes | Yes; cannot self-vote |
| Top set | Highest vote count |
| Tie with villain | SPLIT; no deceit for those in top set |
| Two villains | Blind to each other; per-villain deceit |
| Villain count public | Yes |
| Reveal privacy | Gate + tap + blur hide |
| Pass order | **Shuffle** each deal/vote |
| Word reuse | No until pool exhausted |
| Villain streak | Avoid previous-round villains when possible |
| Persistence | **In-progress round MVP** |
| Delivery | Web first, Capacitor later |
| Stack | Vite + React + TS + Tailwind + Zustand + i18next |
| Visual | Night / mysterious + playful menace |

---

## 15. Review synthesis (for history)

Three Cursor Grok 4.5 High reviewers challenged the v1 spec:

1. **[Game design](8aa4dff8-b15f-4174-a6af-447ae9977edc)** — Word-guess removal weakens villain agency; undirected discussion; scoring trap; 2-villain confusion; 4p fragility.
2. **[Engineering](f307897c-7c60-4e62-9c32-dbf409599d24)** — Missing transition table, scoring edge cases, mid-deal persistence, PlayerId, RNG injection, privacy beyond ceremony.
3. **[Product/UX](f0be4685-3cc7-49e8-8589-2fc38d1656a7)** — Pass tax at 12p; empty discussion screen; bilingual word fairness; receipts; teaching; kill-list tradeoffs.

**Accepted into v2:** deceit rebalance, outcomes, bilingual words, host panel, teaching, receipts, shuffle, engineering contract, persist round, pass progress/speed, playful copy.  
**Rejected / deferred (user intent):** restoring word-guess; mandatory guided Q&A; removing 2-villain mode; raising hard minimum above 4; extra categories in MVP.
