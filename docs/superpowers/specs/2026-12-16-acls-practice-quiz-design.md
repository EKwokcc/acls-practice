# ACLS Practice Quiz App — Design Spec

- **Date:** 2026-12-16
- **Status:** Approved
- **Audience:** single personal user (the author), for private study use

## 1. Goal

A personal, mobile-first practice/quiz web app to reinforce ACLS (Advanced Cardiac Life Support) knowledge after passing the AHA course. The app emphasizes active recall: the user prefers **typed answers over multiple choice** to force memory, but starts from **multiple choice** and progressively moves to open recall.

## 2. Success criteria

- Runs in a phone browser and can be **installed to the home screen** (PWA) and used **fully offline** after the first visit.
- Ships with a **ready-made ACLS question bank** covering the full curriculum.
- Supports **typed open-ended answers** with hybrid grading (auto keyword check + self-judgment).
- Includes **ECG rhythm image questions**.
- Provides **spaced repetition** so missed facts resurface sooner and mastered facts are spaced out.
- Lets the user **add, edit, and delete** questions, including modifying bundled ones.
- All user data lives **on-device** (IndexedDB); no backend, no login, no account.

## 3. Content source & scope

- **Source:** both — a pre-loaded starter bank authored for this app, plus user-authored questions.
- **Scope:** full ACLS curriculum, organized into categories:
  - Cardiac arrest (VF/pVT, asystole/PEA)
  - Bradycardia
  - Tachycardia
  - Post-cardiac arrest care
  - Drug doses & administration
  - Rhythms / ECG recognition
  - H's & T's (reversible causes)
  - Stroke
  - ACS (acute coronary syndromes)

## 4. Architecture & tech stack

- **React 18 + Vite + TypeScript** single-page app, compiled to static files.
- **PWA** via `vite-plugin-pwa` (service worker + web manifest).
- **Dexie** (IndexedDB) for on-device user data.
- **Inline SVG** for ECG rhythm strips (no external image assets).
- **Vitest** for unit/component tests.
- **Deployment:** static hosting (Netlify / Vercel / GitHub Pages).

## 5. Data model

### 5.1 Bundled question bank (static JSON, shipped with the app)

Each question:

```ts
interface Question {
  id: string;                 // stable unique id
  category: Category;         // one of the 9 categories
  topic: string;              // human-readable sub-topic
  prompt: string;             // question stem text
  answer: string;             // canonical answer
  keywords: string[];         // required terms for auto-grading
  choices?: string[];         // 4 options (correct first) for MC level
  hint?: string;              // shown at fill-in level
  blank?: string;             // optional: the word blanked out in prompt for fill-in
  ecg?: string;               // optional: inline SVG rhythm strip
  source: "bundled" | "user";
}
```

### 5.2 User data (IndexedDB via Dexie)

| Table | Purpose |
|-------|---------|
| `userQuestions` | questions the user added (`source: "user"`) |
| `overrides` | user edits to bundled questions, keyed by question id |
| `deletedIds` | bundled question ids the user deleted |
| `srs` | per-question Leitner state: `{ questionId, box, dueAt, lastReviewed, streak }` |
| `stats` | cumulative counts: `{ correct, incorrect }` plus per-category tallies |
| `settings` | `{ enabledLevels, cardsPerSession }` |

**Effective question set** is computed at load time:

```
bundled JSON → apply overrides → remove deletedIds → add userQuestions
```

## 6. Quiz mechanics

### 6.1 Difficulty levels (same fact can be asked at any level)

1. **Multiple choice** — prompt + 4 choices, tap to answer.
2. **Fill-in (cued recall)** — text input with a hint shown; where `blank` is set, render a true blank in the prompt.
3. **Open recall** — text input, no hint.
4. **Megacode scenario mode** — a separate chained experience: a case unfolds step-by-step (recognize rhythm → next action → drug/dose → reassess), each step graded individually.

### 6.2 Hybrid grading (fill-in and open levels)

On submit, the app:
1. Normalizes the answer (lowercase, strip punctuation/extra whitespace, expand common abbreviations such as "epi" → "epinephrine", "defib" → "defibrillation").
2. Checks normalized text against `keywords`.
3. Shows a **"looks right" / "missing something"** hint.
4. Always reveals the full canonical `answer`.
5. The user makes the final call with **"I knew it"** or **"I missed it"** — this self-judgment (not the auto-check) drives the SRS.

### 6.3 Spaced repetition (Leitner)

- Boxes 0–5. New cards start in box 0.
- Correct → up one box; interval grows: same-day → 1d → 3d → 7d → 14d → 30d.
- Missed → back to box 0.
- A session pulls every card whose `dueAt` has passed; session size is user-configurable (10 / 20 / 50 / all).

## 7. ECG images

- Inline SVG rhythm strips for common rhythms: sinus, sinus brady/tachy, SVT, atrial fibrillation, atrial flutter, VT, VF, asystole, PEA rhythms, and key AV blocks.
- Illustrative synthetic strips (classic textbook morphology), not real patient tracings.
- ECG questions show the strip and ask the user to identify the rhythm or the next action.

## 8. Screens (bottom-tab navigation on phone)

- **Study** — run due cards at the configured level(s).
- **Browse** — by category/topic with per-topic mastery.
- **Scenarios** — megacode drills.
- **Stats** — per-category %, SRS box distribution, cumulative correct/incorrect.
- **Editor** — add / edit / delete questions (including bundled ones).

## 9. Content plan (starter bank)

- ~120–150 questions across the 9 categories, each with `choices`, `keywords`, `hint`, and canonical `answer`.
- ~8–12 megacode scenario chains.
- ~12–15 ECG rhythm questions with strips.

## 10. Error handling & offline

- First visit requires network; afterwards everything is cached and works offline.
- IndexedDB unavailable (rare private-browsing case) → app still runs with a visible "progress won't save" notice.
- Corrupt/partial user records → skipped on load with a warning, never breaking the session.
- Empty states ("nothing due", "no cards match") get friendly screens, not errors.

## 11. Testing

- **Unit tests (Vitest):** SRS engine and grading/normalization engine (the pure logic where correctness matters most).
- **Component tests:** `QuestionCard` rendering at each difficulty level.
- **Manual phone QA:** install to home screen, go offline, run a session.

## 12. Out of scope (YAGNI)

- No accounts, authentication, or cross-device sync.
- No analytics, no social features.
- No real patient ECG tracings (synthetic illustrative strips only).
- No algorithm that requires a server.
