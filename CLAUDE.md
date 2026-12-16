# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

- `npm install` — install dependencies
- `npm run dev` — Vite dev server (serves at `/acls-practice/` because of the hardcoded base)
- `npm run build` — `vite build` only (produces `dist/`; does NOT type-check)
- `npm run typecheck` — `tsc --noEmit`
- `npm test` — run all Vitest tests
- `npm test -- src/ecg/rhythms.test.ts` — run a single test file
- `npm run preview` — serve the built `dist/` locally

There is no linter configured.

## Architecture

A single-page React 18 + TypeScript app with no router (bottom-tab navigation is component state in `src/App.tsx`) and no backend. All user data lives in the browser via IndexedDB (Dexie).

- `src/types.ts` — shared types: `Question`, `Category`, `Level`, `RhythmId`, `Scenario`, `SrsState`, etc.
- `src/data/bank.ts` — the bundled question bank and megacode scenarios (data-driven; append objects to add content)
- `src/db/db.ts` — Dexie schema (tables: `userQuestions`, `overrides`, `deletedIds`, `srs`, `stats`, `settings`)
- `src/engine/` — pure, testable logic:
  - `grading.ts` — answer normalization, abbreviation expansion, keyword matching
  - `srs.ts` — Leitner spaced repetition and `levelForBox`
  - `loadQuestions.ts` — merges bundled questions with user overrides/deletions/additions into the effective set
- `src/ecg/` — ECG rhythm strips drawn as inline SVG (`rhythms.ts` builds path data; `EcgStrip.tsx` renders it)
- `src/components/` — `QuestionCard`, `StudySession`, `ScenarioPlayer`, `Editor`, `Stats`, `Browse`, `AnswerReveal`
- `src/utils/shuffle.ts` — Fisher–Yates `shuffledIndices`
- `src/styles.css` — all styling (single file, dark theme via CSS variables)

## Quiz model (non-obvious rules)

- **MC correct answer is `choices[0]` in the data.** It is shuffled at render time (`shuffledIndices`), with correctness tracked by original index 0.
- **Difficulty is derived from Leitner box, not user-selected:** box 0 → multiple choice, boxes 1–2 → fill-in (hint shown), box 3+ → open recall. See `levelForBox()` in `src/engine/srs.ts`.
- **Hybrid grading:** typed answers are auto-checked against `Question.keywords`, but the user's "I knew it" / "I missed it" self-judgment is what updates the SRS. Keywords are a hint, not authoritative.
- `StudySession` runs due cards normally; in `testMode` it shuffles and runs every card in scope (used by the Browse "Test this category" button).

## Gotchas

- **Card state reset:** `QuestionCard` and the scenario `StepCard` hold `revealed`/`selected` state. They MUST be remounted per card via `key={index}` / `key={stepIndex}` (in `StudySession.tsx` and `ScenarioPlayer.tsx`), or the revealed answer leaks into the next card. This bug has recurred after refactors — keep the `key`.
- **Hardcoded base path:** `base: "/acls-practice/"` in `vite.config.ts` for GitHub Pages. The manifest `start_url`/`scope` and the `index.html` favicon are also base-prefixed. Renaming the repo requires updating all three, or assets 404.
- **ECG strips are synthetic/illustrative**, generated programmatically, not real tracings. `rhythms.test.ts` traces the SVG path geometry and asserts invariants (beat returns to baseline, stays in viewBox, VF tiles forward-only). Preserve those when editing `rhythms.ts`.
- **`vite build` does not type-check** — run `npm run typecheck` explicitly, or CI may not catch type errors (the deploy workflow only runs `npm run build`).

## Deployment

GitHub Pages, deployed automatically by `.github/workflows/deploy.yml` on every push to `main` (builds `dist/` with `npm ci && npm run build`). Live URL: `https://ekwokcc.github.io/acls-practice/`. No manual deploy step.
