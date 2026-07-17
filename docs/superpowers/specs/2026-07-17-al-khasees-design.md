# الخسيس (Al-Khasees) — Design Spec

**Date:** 2026-07-17  
**Status:** Approved for implementation planning  
**Genre:** Local multiplayer social deduction (pass-one-phone)  
**Inspiration:** برة السالفة / Out of the Loop — adapted rules

---

## 1. Product summary

**الخسيس** is a party game for one shared phone. Most players see a secret word from the category **الجماد** (Inanimate). One or two players are **الخسيس** and do not see the word. After a free verbal discussion (phone not used), everyone votes secretly for who they think the scoundrel is. There is **no word-guess phase**. Points come from correct votes and successful deceit.

### Goals

- Fast to start at gatherings (no accounts, no network required)
- Excellent mobile one-handed / pass-around UX
- Bilingual Arabic ↔ English UI and word display
- Mysterious, tense visual mood matching the name
- Icons only (Lucide) — no emojis

### Non-goals (MVP)

- Online multiplayer / rooms
- Extra word categories beyond الجماد
- Word guessing by الخسيس
- App Store / Play Store release (Capacitor packaging later)
- Accounts, ads, backend

---

## 2. Players & session rules

| Rule | Decision |
|------|----------|
| Players | 4–12 |
| Villains default | 1 |
| Two villains | Optional when player count ≥ 8; count is **public** in round settings |
| Villains know each other? | **No** — each only sees they are الخسيس |
| Session length | Open-ended rounds until **End session** |
| Between rounds | Same players & settings; **New round** from results |
| Languages | Full UI AR/EN toggle; words shown in active UI language |

---

## 3. Round flow

```
setup → dealing → discussion → voting → results
         ↑_________________________________|
                          (or sessionEnd)
```

1. **Setup** — Enter 4–12 unique names; choose language; choose 1 or 2 villains (2 only if ≥8); category fixed: الجماد.
2. **Dealing (phone passes)** — For each player in list order:
   - Gate screen: “Give phone to {name}” → confirm “I am {name}”
   - Reveal: secret word **or** “You are الخسيس” (no word)
   - Hide and pass to next
3. **Discussion** — Idle screen only (“Discuss freely”). No turn timer, no in-app Q&A. Host taps **Ready to vote** when the group agrees.
4. **Voting (phone passes)** — Same gate pattern. Everyone votes, including villains. **Cannot vote for self.** One target each.
5. **Results** — Show vote tallies, top accused, who the villain(s) were, round points, session totals → **New round** or **End session** (final ranking).

---

## 4. Scoring

### Per round

1. Tally votes. Let `max` be the highest vote count. **Top set** = all players with `max` votes.
2. **Correct vote:** each voter whose target is in `villainIds` scores **+1**.
3. **Deceit:** each villain scores **+1** only if they are **not** in the top set.
4. If a villain **is** in the top set (alone or tied), they score **no** deceit point; voters who picked them still get +1.

### Two-villain mode

- Players still cast **one** vote each.
- Narrative “exposed” focus: the single highest-voted player (if unique).
- Deceit still applies **per villain** via the top-set rule (a non-top villain can still score deceit).

### No word guess

الخسيس never guesses the word. Deceit is the only villain scoring path.

---

## 5. Randomness & fairness

- **Word:** uniform random among words not yet used this session; when the pool is exhausted, reset used set and reshuffle.
- **Villain(s):** uniform among eligible players; **exclude** anyone who was villain in the **immediately previous** round when enough other players exist.
- **Order:** player list order from setup for dealing and voting (stable).

---

## 6. UX & visual design

### Tone

Night / mysterious / tense — dark surfaces, restrained accent (e.g. deep crimson or cold teal — pick one accent, not purple-default clichés), strong typography. Brand name **الخسيس** is hero-level on the home screen.

### Privacy during pass-around

Always: **name gate → explicit reveal tap → content → dismiss before next.** Never show the word/role without confirmation.

### Icons

Lucide (or equivalent SVG icon set). No emoji characters in UI copy or chrome.

### Mobile

Single-column, large tap targets, safe-area padding, readable in dim light (gatherings).

---

## 7. Architecture

### Stack (MVP)

| Layer | Choice |
|-------|--------|
| App | Vite + React + TypeScript |
| Styling | Tailwind CSS |
| State | Zustand (session state machine) |
| i18n | i18next (+ `document.dir` rtl/ltr) |
| Icons | Lucide React |
| Words | Static JSON bilingual bank |
| Persist | `localStorage` for language (+ optional last names) |
| Later | Capacitor wrapper for stores |

No backend. Offline-first; works as installed PWA optionally later.

### Modules (deep / testable)

1. **wordBank** — load category الجماد; pick unused word.
2. **roles** — assign villain id(s) with anti-repeat rule.
3. **scoring** — pure function: votes + villainIds → point deltas.
4. **sessionStore** — phase machine + players + tallies.
5. **ui screens** — thin views over store.

### Phases

`setup | dealing | discussion | voting | results | sessionEnd`

### Guards

- Cannot start with &lt;4, &gt;12, empty/duplicate names
- Two-villain control disabled unless `players.length >= 8`
- Vote requires a selected other player
- Reveal requires gate confirmation

---

## 8. Content: category الجماد

Large bilingual list of inanimate objects/places/things, e.g. wall, TV, sofa, house, car, street, door, window, fridge, lamp, bridge, phone, book, chair, table, keys, mirror, clock, suitcase, umbrella, etc. (expand to a rich set at implementation — target **100+** entries for MVP).

Schema:

```json
{ "id": "sofa", "ar": "كنبة", "en": "Sofa" }
```

Display the field matching active locale.

---

## 9. i18n

- All chrome strings in `ar` and `en` resource files
- Default: Arabic (RTL) on first launch; user can switch anytime
- Switching language updates word labels on subsequent reveals/results

---

## 10. Error handling & empty states

- Inline validation on setup (duplicates, count)
- If anti-repeat cannot be satisfied (edge: tiny eligible set), fall back to full random among all players
- If word bank fails to load, block start with clear error (should not happen with bundled JSON)
- Browser refresh mid-round: MVP may reset session (acceptable); optional later: persist round snapshot

---

## 11. Testing strategy

- **Unit:** `scoring` (single villain, two villains, ties in top set, correct/incorrect votes)
- **Unit:** word picker unused/exhaust/reset; villain anti-repeat
- **Component/smoke:** phase transitions setup → … → results → new round
- Manual: pass-around privacy taps on a real phone viewport

---

## 12. Screen inventory

1. Home (brand + Start + language)
2. Players editor
3. Round settings
4. Pass gate
5. Role reveal
6. Discussion idle
7. Vote gate + ballot
8. Results
9. Session end ranking

---

## 13. Future (explicitly later)

- More categories
- Capacitor iOS/Android builds
- Optional timed discussion
- Persist in-progress round across refresh
- Optional guided question turns (not in MVP)

---

## 14. Decision log (from brainstorm + grill)

| Topic | Choice |
|-------|--------|
| Play mode | Single phone, offline |
| MVP categories | الجماد only |
| Discussion | Off-phone, free |
| Voting | Secret individual |
| Word guess | Removed |
| Villain score | Deceit if not in top vote set |
| Players | 4–12; 2 villains optional at 8+ |
| Session end | Manual end; open rounds |
| Villain votes | Yes; cannot self-vote |
| Majority meaning | Highest vote count (top set) |
| Tie including villain | Partial expose: no deceit; correct voters +1 |
| Two villains scoring | Per-villain top-set deceit rule |
| Villains know each other | No |
| Villain count public | Yes |
| Reveal privacy | Gate + tap |
| Word reuse | No until pool exhausted |
| Villain streak | Avoid same villain next round |
| After results | New round or end |
| Delivery | Web first, Capacitor later |
| Stack | Vite + React + TS + Tailwind + Zustand + i18next |
| Visual | Night / mysterious |
