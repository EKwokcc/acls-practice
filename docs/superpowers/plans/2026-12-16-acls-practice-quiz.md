# ACLS Practice Quiz App — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a mobile-first, offline-capable PWA that quizzes a single user on ACLS knowledge with multiple-choice, fill-in, open-recall, and megacode-scenario modes plus Leitner spaced repetition.

**Architecture:** A React + TypeScript SPA compiled by Vite to static files. Bundled questions ship as a TS data module; user data (custom questions, edits, deletions, SRS state, stats, settings) lives in IndexedDB via Dexie. Pure logic (grading, SRS, effective-question merge) is separated from UI for testability. ECG strips are generated as inline SVG.

**Tech Stack:** React 18, TypeScript, Vite, vite-plugin-pwa, Dexie, Vitest + Testing Library.

---

## File map

- `package.json`, `tsconfig.json`, `tsconfig.node.json`, `vite.config.ts`, `index.html` — project scaffold
- `src/main.tsx` — React entry
- `src/types.ts` — shared types (`Question`, `Category`, `Level`, `Scenario`, etc.)
- `src/engine/grading.ts` — pure answer normalization + keyword grading
- `src/engine/srs.ts` — pure Leitner scheduling
- `src/engine/loadQuestions.ts` — merge bundled + user data into effective set
- `src/db/db.ts` — Dexie database + tables
- `src/ecg/rhythms.ts` — rhythm definitions + SVG path generation
- `src/ecg/EcgStrip.tsx` — SVG strip component
- `src/data/bank.ts` — bundled questions, ECG questions, scenarios
- `src/components/QuestionCard.tsx` — renders one question at a level
- `src/components/AnswerReveal.tsx` — auto-grade hint + canonical answer + self-judgment
- `src/components/StudySession.tsx` — runs a session of due cards
- `src/components/ScenarioPlayer.tsx` — megacode chained drill
- `src/components/Editor.tsx` — add/edit/delete questions
- `src/components/Stats.tsx` — mastery + SRS distribution
- `src/components/Browse.tsx` — browse by category/topic
- `src/App.tsx` — app shell + bottom nav + screen routing
- `src/styles.css` — all styling
- `src/engine/grading.test.ts`, `src/engine/srs.test.ts`, `src/ecg/rhythms.test.ts`, `src/components/QuestionCard.test.tsx` — tests

---

## Task 1: Project scaffold

**Files:**
- Create: `package.json`, `tsconfig.json`, `tsconfig.node.json`, `vite.config.ts`, `index.html`, `src/main.tsx`, `src/styles.css`, `src/vite-env.d.ts`, `src/App.tsx` (placeholder)

- [ ] **Step 1: Write `package.json`**

```json
{
  "name": "acls-practice",
  "private": true,
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc -b && vite build",
    "preview": "vite preview",
    "test": "vitest run",
    "test:watch": "vitest"
  },
  "dependencies": {
    "dexie": "^4.0.8",
    "react": "^18.3.1",
    "react-dom": "^18.3.1"
  },
  "devDependencies": {
    "@testing-library/jest-dom": "^6.4.8",
    "@testing-library/react": "^16.0.0",
    "@types/react": "^18.3.3",
    "@types/react-dom": "^18.3.0",
    "@vitejs/plugin-react": "^4.3.1",
    "jsdom": "^25.0.0",
    "typescript": "^5.5.4",
    "vite": "^5.4.2",
    "vite-plugin-pwa": "^0.20.5",
    "vitest": "^2.0.5"
  }
}
```

- [ ] **Step 2: Write `tsconfig.json`**

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "useDefineForClassFields": true,
    "lib": ["ES2020", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "skipLibCheck": true,
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "resolveJsonModule": true,
    "isolatedModules": true,
    "moduleDetection": "force",
    "noEmit": true,
    "jsx": "react-jsx",
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true,
    "types": ["vitest/globals", "@testing-library/jest-dom"]
  },
  "include": ["src"],
  "references": [{ "path": "./tsconfig.node.json" }]
}
```

- [ ] **Step 3: Write `tsconfig.node.json`**

```json
{
  "compilerOptions": {
    "composite": true,
    "skipLibCheck": true,
    "module": "ESNext",
    "moduleResolution": "bundler",
    "allowSyntheticDefaultImports": true,
    "strict": true,
    "noEmit": true
  },
  "include": ["vite.config.ts"]
}
```

- [ ] **Step 4: Write `vite.config.ts`** (PWA added in Task 14; minimal now)

```ts
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  test: {
    globals: true,
    environment: "jsdom",
    setupFiles: ["./src/test-setup.ts"],
  },
});
```

> Note: `test` is recognized by Vitest when the config is typed; add `/// <reference types="vitest" />` at the top of `vite.config.ts` if the editor complains.

- [ ] **Step 5: Write `index.html`**

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
    <meta name="theme-color" content="#0b1220" />
    <link rel="icon" href="/icon.svg" type="image/svg+xml" />
    <title>ACLS Practice</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

- [ ] **Step 6: Write `src/main.tsx`, `src/vite-env.d.ts`, `src/test-setup.ts`, `src/App.tsx` (placeholder), `src/styles.css` (empty)**

```tsx
// src/main.tsx
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./styles.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
```

```ts
// src/vite-env.d.ts
/// <reference types="vite/client" />
```

```ts
// src/test-setup.ts
import "@testing-library/jest-dom";
```

```tsx
// src/App.tsx (placeholder, replaced in Task 13)
export default function App() {
  return <div>ACLS Practice</div>;
}
```

```css
/* src/styles.css — filled in Task 13 */
```

- [ ] **Step 7: Install and verify the dev server boots**

Run: `npm install`
Then: `npm run build`
Expected: build succeeds with no errors.

- [ ] **Step 8: Commit**

```bash
git add -A
git commit -m "feat: scaffold Vite React TypeScript project"
```

---

## Task 2: Shared types

**Files:**
- Create: `src/types.ts`

- [ ] **Step 1: Write `src/types.ts`**

```ts
export type Category =
  | "cardiac-arrest"
  | "bradycardia"
  | "tachycardia"
  | "post-arrest"
  | "drugs"
  | "rhythms"
  | "hs-ts"
  | "stroke"
  | "acs";

export type Level = "mc" | "fill" | "open";

export type RhythmId =
  | "sinus"
  | "sinus-brady"
  | "sinus-tach"
  | "svt"
  | "afib"
  | "aflutter"
  | "vt"
  | "vf"
  | "asystole"
  | "pea"
  | "avb1"
  | "avb2"
  | "avb3";

export interface Question {
  id: string;
  category: Category;
  topic: string;
  prompt: string;
  answer: string;
  keywords: string[];
  choices?: string[]; // 4 options, correct first (for MC)
  hint?: string; // shown at fill level
  blank?: string; // word to blank out of prompt at fill level (optional)
  ecg?: RhythmId; // render an ECG strip above the prompt
  source: "bundled" | "user";
}

export interface ScenarioStep {
  prompt: string;
  answer: string;
  keywords: string[];
  choices?: string[]; // if present, MC-style step
  ecg?: RhythmId;
}

export interface Scenario {
  id: string;
  title: string;
  intro: string;
  steps: ScenarioStep[];
}

export interface SrsState {
  questionId: string;
  box: number;
  dueAt: number;
  lastReviewed: number | null;
  streak: number;
}

export interface StatsRecord {
  id: string; // "global" or `cat:<category>`
  correct: number;
  incorrect: number;
}

export interface Settings {
  id: string; // "main"
  levels: Level[];
  cardsPerSession: number;
}

export const CATEGORY_LABELS: Record<Category, string> = {
  "cardiac-arrest": "Cardiac Arrest",
  bradycardia: "Bradycardia",
  tachycardia: "Tachycardia",
  "post-arrest": "Post-Arrest Care",
  drugs: "Drugs & Doses",
  rhythms: "Rhythms & ECG",
  "hs-ts": "H's & T's",
  stroke: "Stroke",
  acs: "ACS",
};
```

- [ ] **Step 2: Commit**

```bash
git add src/types.ts
git commit -m "feat: add shared types"
```

---

## Task 3: Grading engine (TDD)

**Files:**
- Create: `src/engine/grading.ts`
- Test: `src/engine/grading.test.ts`

- [ ] **Step 1: Write the failing tests**

```ts
// src/engine/grading.test.ts
import { describe, it, expect } from "vitest";
import { normalize, expandAbbreviations, gradeAnswer } from "./grading";

describe("normalize", () => {
  it("lowercases and strips punctuation", () => {
    expect(normalize("  Epinephrine!  1 mg  ")).toBe("epinephrine 1 mg");
  });
  it("collapses repeated whitespace", () => {
    expect(normalize("a   b\t c")).toBe("a b c");
  });
});

describe("expandAbbreviations", () => {
  it("expands known abbreviations", () => {
    expect(expandAbbreviations("epi 1 mg")).toBe("epinephrine 1 mg");
  });
  it("leaves unknown words unchanged", () => {
    expect(expandAbbreviations("hello world")).toBe("hello world");
  });
});

describe("gradeAnswer", () => {
  it("marks all matched when every keyword present", () => {
    const r = gradeAnswer("give epinephrine 1 mg every 3 to 5 minutes", [
      "epinephrine",
      "1 mg",
      "3 to 5 minutes",
    ]);
    expect(r.looksCorrect).toBe(true);
    expect(r.missing).toEqual([]);
    expect(r.matched).toHaveLength(3);
  });
  it("flags a missing keyword", () => {
    const r = gradeAnswer("epinephrine", ["epinephrine", "1 mg"]);
    expect(r.looksCorrect).toBe(false);
    expect(r.missing).toEqual(["1 mg"]);
  });
  it("recognizes abbreviations in the input", () => {
    const r = gradeAnswer("epi", ["epinephrine"]);
    expect(r.looksCorrect).toBe(true);
  });
  it("is case- and punctuation-insensitive", () => {
    const r = gradeAnswer("Epi!", ["epinephrine"]);
    expect(r.looksCorrect).toBe(true);
  });
});
```

- [ ] **Step 2: Run tests, confirm they fail**

Run: `npm test -- src/engine/grading.test.ts`
Expected: FAIL — module `./grading` cannot be resolved.

- [ ] **Step 3: Write `src/engine/grading.ts`**

```ts
export interface GradeResult {
  matched: string[];
  missing: string[];
  looksCorrect: boolean;
}

const ABBREVIATIONS: Record<string, string> = {
  epi: "epinephrine",
  defib: "defibrillation",
  cpr: "cardiopulmonary resuscitation",
  aed: "automated external defibrillator",
  nsr: "normal sinus rhythm",
  svt: "supraventricular tachycardia",
  vf: "ventricular fibrillation",
  vt: "ventricular tachycardia",
  pea: "pulseless electrical activity",
  afib: "atrial fibrillation",
  "a-fib": "atrial fibrillation",
  iv: "intravenous",
  io: "intraosseous",
  rosc: "return of spontaneous circulation",
  ecg: "electrocardiogram",
  ekg: "electrocardiogram",
  mg: "milligram",
  bls: "basic life support",
  acls: "advanced cardiac life support",
  ttm: "targeted temperature management",
  etco2: "end tidal co2",
  bp: "blood pressure",
  hr: "heart rate",
  av: "atrioventricular",
  im: "intramuscular",
  j: "joules",
};

export function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function expandAbbreviations(text: string): string {
  return text
    .split(/\s+/)
    .map((w) => ABBREVIATIONS[w] ?? w)
    .join(" ");
}

export function gradeAnswer(rawInput: string, keywords: string[]): GradeResult {
  const input = expandAbbreviations(normalize(rawInput));
  const matched: string[] = [];
  const missing: string[] = [];
  for (const kw of keywords) {
    const target = expandAbbreviations(normalize(kw));
    if (input.includes(target)) matched.push(kw);
    else missing.push(kw);
  }
  return { matched, missing, looksCorrect: missing.length === 0 };
}
```

- [ ] **Step 4: Run tests, confirm they pass**

Run: `npm test -- src/engine/grading.test.ts`
Expected: 8 passing.

- [ ] **Step 5: Commit**

```bash
git add src/engine/grading.ts src/engine/grading.test.ts
git commit -m "feat: add grading engine"
```

---

## Task 4: SRS engine (TDD)

**Files:**
- Create: `src/engine/srs.ts`
- Test: `src/engine/srs.test.ts`

- [ ] **Step 1: Write the failing tests**

```ts
// src/engine/srs.test.ts
import { describe, it, expect } from "vitest";
import { initialSrsState, review, isDue, INTERVALS_DAYS } from "./srs";

const DAY = 86_400_000;
const now = 1_700_000_000_000;

describe("initialSrsState", () => {
  it("starts a new card in box 0, due immediately", () => {
    const s = initialSrsState("q1");
    expect(s.box).toBe(0);
    expect(s.dueAt).toBe(0);
    expect(isDue(s, now)).toBe(true);
  });
});

describe("review", () => {
  it("moves a correct answer up one box and schedules the interval", () => {
    const s = review(initialSrsState("q1"), true, now);
    expect(s.box).toBe(1);
    expect(s.dueAt).toBe(now + INTERVALS_DAYS[1] * DAY);
    expect(s.streak).toBe(1);
  });
  it("resets a missed answer to box 0 and clears the streak", () => {
    const before = { ...initialSrsState("q1"), box: 3, streak: 4 };
    const s = review(before, false, now);
    expect(s.box).toBe(0);
    expect(s.dueAt).toBe(now);
    expect(s.streak).toBe(0);
  });
  it("caps at the top box", () => {
    const before = { ...initialSrsState("q1"), box: 5 };
    const s = review(before, true, now);
    expect(s.box).toBe(5);
    expect(s.dueAt).toBe(now + INTERVALS_DAYS[5] * DAY);
  });
});

describe("isDue", () => {
  it("returns false when dueAt is in the future", () => {
    expect(isDue({ ...initialSrsState("q1"), dueAt: now + 1000 }, now)).toBe(false);
  });
});
```

- [ ] **Step 2: Run tests, confirm they fail**

Run: `npm test -- src/engine/srs.test.ts`
Expected: FAIL — module `./srs` cannot be resolved.

- [ ] **Step 3: Write `src/engine/srs.ts`**

```ts
import type { SrsState } from "../types";

export const BOX_COUNT = 6;
export const INTERVALS_DAYS = [0, 1, 3, 7, 14, 30];

export function initialSrsState(questionId: string): SrsState {
  return { questionId, box: 0, dueAt: 0, lastReviewed: null, streak: 0 };
}

export function isDue(state: SrsState, now: number = Date.now()): boolean {
  return state.dueAt <= now;
}

export function review(state: SrsState, knew: boolean, now: number = Date.now()): SrsState {
  const nextBox = knew ? Math.min(state.box + 1, BOX_COUNT - 1) : 0;
  return {
    ...state,
    box: nextBox,
    dueAt: now + INTERVALS_DAYS[nextBox] * 86_400_000,
    lastReviewed: now,
    streak: knew ? state.streak + 1 : 0,
  };
}
```

- [ ] **Step 4: Run tests, confirm they pass**

Run: `npm test -- src/engine/srs.test.ts`
Expected: 6 passing.

- [ ] **Step 5: Commit**

```bash
git add src/engine/srs.ts src/engine/srs.test.ts
git commit -m "feat: add Leitner SRS engine"
```

---

## Task 5: ECG rhythm renderer

**Files:**
- Create: `src/ecg/rhythms.ts`
- Create: `src/ecg/EcgStrip.tsx`
- Test: `src/ecg/rhythms.test.ts`

- [ ] **Step 1: Write the failing test**

```ts
// src/ecg/rhythms.test.ts
import { describe, it, expect } from "vitest";
import { RHYTHM_IDS, buildStripPath, RHYTHM_LABELS } from "./rhythms";

describe("rhythms", () => {
  it("has a label for every rhythm id", () => {
    for (const id of RHYTHM_IDS) {
      expect(RHYTHM_LABELS[id]).toBeTruthy();
    }
  });
  it("builds a non-empty path for every rhythm", () => {
    for (const id of RHYTHM_IDS) {
      const d = buildStripPath(id, 600);
      expect(d.length).toBeGreaterThan(20);
      expect(d.startsWith("M")).toBe(true);
    }
  });
});
```

- [ ] **Step 2: Run tests, confirm they fail**

Run: `npm test -- src/ecg/rhythms.test.ts`
Expected: FAIL — module `./rhythms` cannot be resolved.

- [ ] **Step 3: Write `src/ecg/rhythms.ts`**

```ts
import type { RhythmId } from "../types";

export const RHYTHM_IDS: RhythmId[] = [
  "sinus", "sinus-brady", "sinus-tach", "svt", "afib", "aflutter",
  "vt", "vf", "asystole", "pea", "avb1", "avb2", "avb3",
];

export const RHYTHM_LABELS: Record<RhythmId, string> = {
  sinus: "Normal sinus rhythm",
  "sinus-brady": "Sinus bradycardia",
  "sinus-tach": "Sinus tachycardia",
  svt: "Supraventricular tachycardia",
  afib: "Atrial fibrillation",
  aflutter: "Atrial flutter",
  vt: "Ventricular tachycardia",
  vf: "Ventricular fibrillation",
  asystole: "Asystole",
  pea: "PEA (organized rhythm, no pulse)",
  avb1: "First-degree AV block",
  avb2: "Second-degree AV block",
  avb3: "Third-degree AV block",
};

const B = 70; // baseline y

function pt(x: number, y: number) {
  return `${x.toFixed(1)},${(B + y).toFixed(1)}`;
}

// A "qrs" spike: small down, tall up, down, up. width is horizontal extent.
function qrs(x: number, amp: number, w: number): string {
  return `l0,3 l${w * 0.25},${-amp - 4} l${w * 0.25},${amp + 2} l${w * 0.25},${-amp + 2} l${w * 0.25},0`;
}

// A soft bump used for P and T waves.
function bump(x: number, amp: number, w: number, down = false): string {
  const dir = down ? -1 : 1;
  return `q${w * 0.5},${-amp * dir} ${w},0`;
}

interface BeatSpec {
  cycleWidth: number;   // horizontal pixels per beat
  pr: number;           // PR interval width
  qrsAmp: number;       // QRS height
  qrsWidth: number;     // QRS width
  tAmp: number;         // T wave height
  flat?: boolean;       // asystole
  sawtooth?: boolean;   // atrial flutter
  chaotic?: boolean;    // vf
}

function beatPath(spec: BeatSpec): string {
  const { cycleWidth: cw, pr, qrsAmp, qrsWidth, tAmp } = spec;
  if (spec.flat) return `M0,${B}l${cw},0`;
  const pw = cw * 0.12;
  const qx = pr;
  const tx = qx + qrsWidth + cw * 0.18;
  const tw = cw * 0.28;
  let d = `M0,${B}`;
  d += bump(0, 8, pw);          // P wave
  d += `l${pr - pw},0`;         // PR segment
  d += qrs(qx, qrsAmp, qrsWidth); // QRS
  d += `l${tx - qx - qrsWidth},0`; // ST segment
  d += bump(tx, tAmp, tw);       // T wave
  d += `l${cw - tx - tw},0`;     // rest to end of cycle
  return d;
}

function sawtoothPath(cw: number): string {
  // flutter waves: repeated small sawteeth, then a QRS
  const teeth = 5;
  const tw = (cw * 0.5) / teeth;
  let d = `M0,${B}`;
  for (let i = 0; i < teeth; i++) d += `l${tw * 0.5},${-6}l${tw * 0.5},${6}`;
  d += `l${cw * 0.08},0`;
  d += qrs(cw * 0.58, 40, cw * 0.12);
  d += `l${cw - cw * 0.7},0`;
  return d;
}

function chaoticPath(cw: number): string {
  // deterministic jagged line (VF)
  const n = 40;
  let d = `M0,${B}`;
  let y = 0;
  for (let i = 1; i <= n; i++) {
    y = Math.sin(i * 12.9898) * 22 + Math.sin(i * 4.1) * 8;
    d += `L${((cw * i) / n).toFixed(1)},${(B + y).toFixed(1)}`;
  }
  return d;
}

export function buildStripPath(rhythm: RhythmId, width: number): string {
  let spec: BeatSpec;
  switch (rhythm) {
    case "sinus": spec = { cycleWidth: 48, pr: 16, qrsAmp: 42, qrsWidth: 6, tAmp: 16 }; break;
    case "sinus-brady": spec = { cycleWidth: 80, pr: 22, qrsAmp: 42, qrsWidth: 6, tAmp: 16 }; break;
    case "sinus-tach": spec = { cycleWidth: 32, pr: 10, qrsAmp: 42, qrsWidth: 5, tAmp: 14 }; break;
    case "svt": spec = { cycleWidth: 30, pr: 2, qrsAmp: 40, qrsWidth: 4, tAmp: 8 }; break;
    case "afib": spec = { cycleWidth: 44, pr: 12, qrsAmp: 40, qrsWidth: 5, tAmp: 10 }; break;
    case "vt": spec = { cycleWidth: 44, pr: 4, qrsAmp: 70, qrsWidth: 16, tAmp: 0 }; break;
    case "pea": spec = { cycleWidth: 60, pr: 18, qrsAmp: 44, qrsWidth: 10, tAmp: 12 }; break;
    case "avb1": spec = { cycleWidth: 48, pr: 34, qrsAmp: 42, qrsWidth: 6, tAmp: 16 }; break;
    case "avb2": spec = { cycleWidth: 48, pr: 24, qrsAmp: 42, qrsWidth: 6, tAmp: 16 }; break;
    case "avb3": spec = { cycleWidth: 56, pr: 40, qrsAmp: 44, qrsWidth: 8, tAmp: 16 }; break;
    default: spec = { cycleWidth: 48, pr: 16, qrsAmp: 42, qrsWidth: 6, tAmp: 16 };
  }

  let full = "";
  let x = 0;
  while (x < width) {
    const cw = spec.cycleWidth;
    let d: string;
    if (rhythm === "asystole") d = beatPath({ ...spec, flat: true });
    else if (rhythm === "aflutter") d = sawtoothPath(cw);
    else if (rhythm === "vf") d = chaoticPath(cw);
    else d = beatPath(spec);
    full += (x === 0 ? "" : " ") + d.replace(/^M0,/, `M${x},`);
    x += cw;
  }
  return full;
}
```

> The `.replace(/^M0,/, ...)` retargets each cycle's starting `M0,` to the cycle's x offset. Because `beatPath` always starts `M0,${B}` and `B = 70`, the replacement is safe. This keeps the tiling logic simple.

- [ ] **Step 4: Write `src/ecg/EcgStrip.tsx`**

```tsx
import { buildStripPath } from "./rhythms";
import type { RhythmId } from "../types";

export function EcgStrip({ rhythm, width = 600, height = 130 }: {
  rhythm: RhythmId;
  width?: number;
  height?: number;
}) {
  const d = buildStripPath(rhythm, width);
  const grid = Array.from({ length: Math.floor(width / 25) }, (_, i) => (
    <line key={i} x1={i * 25} y1={10} x2={i * 25} y2={height - 10} stroke="#1e2a3d" strokeWidth={1} />
  ));
  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="ecg-strip" role="img" aria-label="ECG rhythm strip">
      <rect width={width} height={height} fill="#0b1220" />
      {grid}
      <line x1={0} y1={70} x2={width} y2={70} stroke="#27364e" strokeWidth={1} />
      <path d={d} fill="none" stroke="#3ce07a" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}
```

- [ ] **Step 5: Run tests, confirm they pass**

Run: `npm test -- src/ecg/rhythms.test.ts`
Expected: 2 passing.

- [ ] **Step 6: Commit**

```bash
git add src/ecg/rhythms.ts src/ecg/EcgStrip.tsx src/ecg/rhythms.test.ts
git commit -m "feat: add ECG rhythm strip renderer"
```

---

## Task 6: Dexie database layer

**Files:**
- Create: `src/db/db.ts`

- [ ] **Step 1: Write `src/db/db.ts`**

```ts
import Dexie, { type Table } from "dexie";
import type { Question, SrsState, StatsRecord, Settings } from "../types";

interface OverrideRecord {
  id: string;
  question: Question;
}
interface DeletedRecord {
  id: string;
}

class AclsDB extends Dexie {
  userQuestions!: Table<Question, string>;
  overrides!: Table<OverrideRecord, string>;
  deletedIds!: Table<DeletedRecord, string>;
  srs!: Table<SrsState, string>;
  stats!: Table<StatsRecord, string>;
  settings!: Table<Settings, string>;

  constructor() {
    super("acls-practice");
    this.version(1).stores({
      userQuestions: "id, category",
      overrides: "id",
      deletedIds: "id",
      srs: "questionId, dueAt, box",
      stats: "id",
      settings: "id",
    });
  }
}

export const db = new AclsDB();
```

- [ ] **Step 2: Commit**

```bash
git add src/db/db.ts
git commit -m "feat: add Dexie database"
```

---

## Task 7: Bundled content — questions, ECG questions, scenarios

**Files:**
- Create: `src/data/bank.ts`

This is the largest content task. It defines `bankQuestions: Question[]` and `scenarios: Scenario[]`. Every question has `source: "bundled"`, a `prompt`, `answer`, `keywords` (2–4 key terms), `choices` (4 options, correct first) for MC, and a `hint` for fill level. ECG questions set `ecg` to a rhythm id. The bank is data-driven, so adding more questions is just appending entries.

- [ ] **Step 1: Write `src/data/bank.ts`** (full content below)

```ts
import type { Question, Scenario } from "../types";

export const bankQuestions: Question[] = [
  // ---------------- Cardiac arrest ----------------
  { id: "ca-01", category: "cardiac-arrest", topic: "VF/pVT", prompt: "What is the immediate first action for a witnessed adult cardiac arrest with a shockable rhythm (VF/pulseless VT)?", answer: "Defibrillation (shock as soon as the defibrillator is ready), followed by 2 minutes of CPR.", keywords: ["defibrillation", "shock", "cpr"], choices: ["Defibrillate, then resume CPR for 2 minutes", "Give epinephrine first", "Intubate first", "Give amiodarone first"], hint: "Think electricity before drugs for shockable rhythms." },
  { id: "ca-02", category: "cardiac-arrest", topic: "VF/pVT", prompt: "After a shock for VF, what dose of epinephrine is given and how often?", answer: "Epinephrine 1 mg IV/IO every 3–5 minutes.", keywords: ["epinephrine", "1 mg", "3", "5"], choices: ["1 mg every 3–5 min", "0.5 mg every 2 min", "1 mg every 10 min", "3 mg once"], hint: "1 mg, repeat every 3–5 minutes." },
  { id: "ca-03", category: "cardiac-arrest", topic: "VF/pVT", prompt: "What is the first-line antiarrhythmic dose of amiodarone for refractory VF/pVT?", answer: "Amiodarone 300 mg IV/IO bolus; a second dose of 150 mg may be given.", keywords: ["amiodarone", "300 mg", "150 mg"], choices: ["300 mg, then 150 mg", "150 mg, then 75 mg", "1 g once", "100 mg, then 50 mg"], hint: "300 mg first, then 150 mg." },
  { id: "ca-04", category: "cardiac-arrest", topic: "Compressions", prompt: "What is the correct compression rate and depth for adult CPR?", answer: "Rate 100–120 per minute, depth 2–2.4 inches (5–6 cm).", keywords: ["100", "120", "2", "6"], choices: ["100–120/min, 2–2.4 in", "60–80/min, 1 in", "140–160/min, 3 in", "80–100/min, 2 in"], hint: "100–120 per minute, 2–2.4 inches deep." },
  { id: "ca-05", category: "cardiac-arrest", topic: "Asystole/PEA", prompt: "Should you defibrillate asystole?", answer: "No. Asystole is not a shockable rhythm — give epinephrine and high-quality CPR and treat reversible causes.", keywords: ["no", "epinephrine", "cpr", "reversible"], choices: ["No — epinephrine + CPR, treat reversible causes", "Yes — shock at 120 J", "Yes — shock at 360 J", "Give amiodarone only"], hint: "Asystole is never shocked." },
  { id: "ca-06", category: "cardiac-arrest", topic: "Asystole/PEA", prompt: "What is the dose and timing of epinephrine in asystole/PEA?", answer: "Epinephrine 1 mg IV/IO as soon as possible, repeated every 3–5 minutes.", keywords: ["epinephrine", "1 mg", "3", "5"], choices: ["1 mg as soon as possible, every 3–5 min", "0.5 mg after 10 min", "3 mg once", "1 mg every 10 min"], hint: "Same epinephrine dose as shockable arrest: 1 mg q3–5 min." },
  { id: "ca-07", category: "cardiac-arrest", topic: "Capnography", prompt: "What does a sustained ETCO2 below 10 mmHg during CPR suggest, and what does a sudden rise in ETCO2 indicate?", answer: "Low ETCO2 suggests poor-quality compressions (improve them); a sudden rise suggests ROSC.", keywords: ["compressions", "rosc", "return of spontaneous circulation"], choices: ["Low = improve compressions; rise = ROSC", "Low = give more epi; rise = acidosis", "Low = hyperventilation; rise = hypoxia", "Low = normal; rise = VF"], hint: "Low → squeeze better; sudden rise → pulse is back." },
  { id: "ca-08", category: "cardiac-arrest", topic: "Airway", prompt: "With an advanced airway in place during CPR, what is the recommended ventilation rate?", answer: "One breath every 6 seconds (10 breaths/min), continuous compressions without pausing.", keywords: ["6 seconds", "10", "continuous"], choices: ["1 breath every 6 sec (10/min)", "1 breath every 3 sec (20/min)", "1 breath every 12 sec (5/min)", "2 breaths every 30 compressions"], hint: "Once the tube is in, no more 30:2 pauses." },
  { id: "ca-09", category: "cardiac-arrest", topic: "Shock energy", prompt: "What is the recommended initial biphasic defibrillation dose for VF/pVT?", answer: "Manufacturer-recommended dose (typically 120–200 J); escalate subsequent shocks.", keywords: ["120", "200", "joules"], choices: ["120–200 J (manufacturer dose)", "50 J", "360 J only", "1 J/kg"], hint: "Biphasic: 120–200 J range." },
  { id: "ca-10", category: "cardiac-arrest", topic: "ROSC", prompt: "After ROSC is achieved, what are the immediate priorities?", answer: "Post-cardiac arrest care: optimize ventilation/oxygenation (SpO2 92–98%), treat hypotension (MAP ≥ 65), consider targeted temperature management, and identify/treat the cause (consider emergent cardiac catheterization).", keywords: ["oxygenation", "map", "65", "temperature"], choices: ["Optimize O2, MAP ≥65, consider TTM, find cause", "Stop all monitoring", "Give more epinephrine routinely", "Cool to 28°C"], hint: "Four pillars: O2, pressure, temperature, cause." },

  // ---------------- Bradycardia ----------------
  { id: "br-01", category: "bradycardia", topic: "Treatment", prompt: "What is the first drug for symptomatic bradycardia, and its dose?", answer: "Atropine 0.5 mg IV, repeated every 3–5 minutes up to a max of 3 mg.", keywords: ["atropine", "0.5 mg", "3 mg"], choices: ["Atropine 0.5 mg IV (max 3 mg)", "Epinephrine 1 mg", "Adenosine 6 mg", "Amiodarone 300 mg"], hint: "Atropine first, 0.5 mg, max 3 mg." },
  { id: "br-02", category: "bradycardia", topic: "Pacing", prompt: "If atropine is ineffective in symptomatic bradycardia, what is the next intervention?", answer: "Transcutaneous pacing; consider dopamine or epinephrine infusion while awaiting pacing.", keywords: ["transcutaneous pacing", "dopamine", "epinephrine"], choices: ["Transcutaneous pacing (+ dopamine/epi infusion)", "Defibrillation", "Adenosine", "Amiodarone"], hint: "Pace the patient electrically." },
  { id: "br-03", category: "bradycardia", topic: "Definition", prompt: "What heart rate defines bradycardia in the ACLS context?", answer: "Heart rate less than 50 beats per minute that is inadequate for the patient's condition (symptomatic).", keywords: ["50", "less than", "symptomatic"], choices: ["< 50/min with symptoms", "< 100/min always", "< 30/min always", "< 60/min always"], hint: "Under 50 and causing trouble." },

  // ---------------- Tachycardia ----------------
  { id: "ta-01", category: "tachycardia", topic: "Unstable", prompt: "How do you treat an unstable patient with a narrow-complex regular tachycardia (e.g., SVT)?", answer: "Synchronized cardioversion (initial 50–100 J for narrow regular).", keywords: ["synchronized cardioversion", "50", "100"], choices: ["Synchronized cardioversion 50–100 J", "Unsynchronized defibrillation 200 J", "Adenosine 6 mg", "Amiodarone 300 mg"], hint: "Unstable = electricity, but synchronized for a perfusing rhythm." },
  { id: "ta-02", category: "tachycardia", topic: "Unstable", prompt: "What initial synchronized cardioversion energy is used for a narrow irregular tachycardia (e.g., AF with rapid response)?", answer: "120–200 J (biphasic).", keywords: ["120", "200", "synchronized"], choices: ["120–200 J", "50 J", "360 J", "30 J"], hint: "Narrow irregular gets the higher starting energy." },
  { id: "ta-03", category: "tachycardia", topic: "Stable SVT", prompt: "For a stable patient in SVT, what is the first drug and its dosing?", answer: "Adenosine 6 mg rapid IV push; if no response, 12 mg rapid IV push.", keywords: ["adenosine", "6 mg", "12 mg"], choices: ["Adenosine 6 mg, then 12 mg", "Atropine 0.5 mg", "Amiodarone 300 mg", "Epinephrine 1 mg"], hint: "Rapid push — 6 then 12 mg." },
  { id: "ta-04", category: "tachycardia", topic: "Stable wide", prompt: "For a stable patient with a wide-complex tachycardia of unknown type, what is the first-line drug?", answer: "Amiodarone 150 mg IV over 10 minutes (may repeat).", keywords: ["amiodarone", "150 mg", "10 minutes"], choices: ["Amiodarone 150 mg over 10 min", "Adenosine 6 mg", "Atropine 0.5 mg", "Epinephrine 1 mg"], hint: "Wide and stable → amiodarone." },
  { id: "ta-05", category: "tachycardia", topic: "Torsades", prompt: "What is the specific treatment for polymorphic VT (torsades de pointes)?", answer: "Magnesium sulfate 1–2 g IV, and correct the prolonged QT / electrolytes.", keywords: ["magnesium", "1", "2 g", "qt"], choices: ["Magnesium 1–2 g IV", "Amiodarone 300 mg", "Adenosine 6 mg", "Atropine 0.5 mg"], hint: "Magnesium for torsades." },

  // ---------------- Post-arrest care ----------------
  { id: "pa-01", category: "post-arrest", topic: "Temperature", prompt: "What is the target temperature and duration for targeted temperature management after cardiac arrest?", answer: "32–36°C for at least 24 hours.", keywords: ["32", "36", "24 hours"], choices: ["32–36°C for 24h", "30°C for 12h", "37°C for 6h", "28°C for 48h"], hint: "32–36°C, at least a day." },
  { id: "pa-02", category: "post-arrest", topic: "Oxygenation", prompt: "What oxygen saturation should be targeted after ROSC, and why?", answer: "SpO2 92–98%; avoid hyperoxia, which is harmful.", keywords: ["92", "98", "hyperoxia"], choices: ["92–98%, avoid hyperoxia", "100% always", "85–90%", "As low as possible"], hint: "Not too high, not too low — 92–98%." },
  { id: "pa-03", category: "post-arrest", topic: "Blood pressure", prompt: "What is the minimum MAP target after ROSC?", answer: "MAP ≥ 65 mmHg.", keywords: ["map", "65"], choices: ["≥ 65 mmHg", "≥ 50 mmHg", "≥ 90 mmHg", "≥ 40 mmHg"], hint: "Perfuse the brain: MAP 65+." },
  { id: "pa-04", category: "post-arrest", topic: "Cath lab", prompt: "After ROSC, which patients should undergo emergent coronary angiography?", answer: "Patients with STEMI on ECG, or suspected cardiac cause (even without STEMI, consider it).", keywords: ["stemi", "cardiac", "angiography"], choices: ["STEMI or suspected cardiac cause", "Only if awake", "Never after arrest", "Only after 24h"], hint: "Heart attack = go to the cath lab." },

  // ---------------- Drugs ----------------
  { id: "dr-01", category: "drugs", topic: "Epinephrine", prompt: "What is the concentration and dose of epinephrine used in cardiac arrest?", answer: "Epinephrine 1 mg (10 mL of 1:10,000) IV/IO every 3–5 minutes.", keywords: ["1 mg", "1:10,000", "3", "5"], choices: ["1 mg of 1:10,000 every 3–5 min", "0.1 mg of 1:1,000", "10 mg of 1:10,000", "1 mg of 1:1,000"], hint: "1 mg of the 1:10,000 amp." },
  { id: "dr-02", category: "drugs", topic: "Amiodarone", prompt: "What is the amiodarone dose for cardiac arrest vs. for a stable wide-complex tachycardia?", answer: "Arrest: 300 mg IV push (then 150 mg). Stable wide complex: 150 mg IV over 10 minutes.", keywords: ["300 mg", "150 mg", "10 minutes"], choices: ["Arrest 300 mg push; stable 150 mg over 10 min", "Both 1 g over 30 min", "Arrest 150 mg; stable 300 mg", "Both 50 mg"], hint: "Push fast in arrest, infuse slow when stable." },
  { id: "dr-03", category: "drugs", topic: "Atropine", prompt: "What is the maximum total dose of atropine for bradycardia?", answer: "3 mg (0.5 mg increments).", keywords: ["3 mg", "0.5 mg"], choices: ["3 mg", "1 mg", "6 mg", "10 mg"], hint: "0.5 mg at a time, cap at 3 mg." },
  { id: "dr-04", category: "drugs", topic: "Lidocaine", prompt: "What is the lidocaine dose as an alternative antiarrhythmic for VF/pVT?", answer: "1–1.5 mg/kg first dose; 0.5–0.75 mg/kg second dose.", keywords: ["1", "1.5 mg/kg", "0.5", "0.75"], choices: ["1–1.5 mg/kg, then 0.5–0.75 mg/kg", "300 mg flat", "6 mg rapid push", "1 g over 10 min"], hint: "Weight-based: ~1 mg/kg then half that." },
  { id: "dr-05", category: "drugs", topic: "Adenosine", prompt: "How is adenosine administered, and why does that matter?", answer: "6 mg (then 12 mg) as a rapid IV push followed by a saline flush, because it has an extremely short half-life.", keywords: ["rapid", "6 mg", "12 mg", "flush"], choices: ["6 mg rapid push + flush, then 12 mg", "Slow infusion over 10 min", "Oral", "1 g over 30 min"], hint: "Push it fast with a flush." },
  { id: "dr-06", category: "drugs", topic: "Magnesium", prompt: "When is magnesium sulfate indicated in cardiac arrest?", answer: "Torsades de pointes (polymorphic VT with prolonged QT); dose 1–2 g IV.", keywords: ["torsades", "1", "2 g"], choices: ["Torsades de pointes (1–2 g)", "Asystole", "Atrial fibrillation", "Sinus tachycardia"], hint: "For a specific twisting rhythm." },

  // ---------------- H's & T's ----------------
  { id: "ht-01", category: "hs-ts", topic: "Reversible causes", prompt: "Name the 5 H's of reversible cardiac arrest causes.", answer: "Hypovolemia, Hypoxia, Hydrogen ion (acidosis), Hypo/hyperkalemia, Hypothermia.", keywords: ["hypovolemia", "hypoxia", "hydrogen", "kalemia", "hypothermia"], choices: ["Hypovolemia, Hypoxia, Hydrogen ion, Hypo/hyperkalemia, Hypothermia", "Hypertension, Headache, Heartburn, Hiccups, Hunger", "Hyperthermia, Hemorrhage, Hemolysis, Hematuria, Herpes", "Hypoglycemia, Hypotension, Hypoxia, Hypocalcemia, Hyponatremia"], hint: "Five 'H' words — think fluids, oxygen, acid, potassium, cold." },
  { id: "ht-02", category: "hs-ts", topic: "Reversible causes", prompt: "Name the 5 T's of reversible cardiac arrest causes.", answer: "Tension pneumothorax, Tamponade (cardiac), Toxins, Thrombosis (pulmonary), Thrombosis (coronary).", keywords: ["tension pneumothorax", "tamponade", "toxins", "thrombosis"], choices: ["Tension pneumo, Tamponade, Toxins, Thrombosis (PE/MI)", "Tachycardia, Tremor, Tinnitus, Tetany, Thrush", "Trauma, Tumor, Tonsillitis, Tetanus, TB", "Temperature, Tension, Trauma, Torsades, Toxemia"], hint: "Five 'T' words — lung, heart sac, poison, clots." },
  { id: "ht-03", category: "hs-ts", topic: "PEA", prompt: "What reversible cause should you suspect in PEA with narrow QRS and no pulse after a known DVT/immobilization?", answer: "Pulmonary embolism (thrombosis-pulmonary) — consider thrombolytics.", keywords: ["pulmonary embolism", "thrombolytics"], choices: ["Pulmonary embolism — consider thrombolytics", "Hyperkalemia — calcium", "Tension pneumothorax — needle", "Hypoglycemia — dextrose"], hint: "Clot in the lungs." },
  { id: "ht-04", category: "hs-ts", topic: "PEA", prompt: "What reversible cause should you suspect in PEA after trauma with absent breath sounds on one side?", answer: "Tension pneumothorax — needle decompression.", keywords: ["tension pneumothorax", "needle decompression"], choices: ["Tension pneumothorax — needle decompression", "Cardiac tamponade — pericardiocentesis", "Hypothermia — rewarm", "Toxins — antidote"], hint: "One-sided silent chest after trauma." },
  { id: "ht-05", category: "hs-ts", topic: "Hyperkalemia", prompt: "What ECG changes and treatment are associated with severe hyperkalemia?", answer: "Tall peaked T waves, wide QRS; treat with calcium (cardiac protection), insulin/glucose, and sodium bicarbonate.", keywords: ["peaked t waves", "calcium", "insulin"], choices: ["Peaked T waves; calcium + insulin/glucose", "ST depression; nitroglycerin", "U waves; magnesium", "Delta waves; adenosine"], hint: "Peaked T waves → stabilize with calcium." },

  // ---------------- Stroke ----------------
  { id: "st-01", category: "stroke", topic: "Time", prompt: "What is the most important first piece of information to establish in suspected stroke?", answer: "The time the patient was last known well, because it determines eligibility for reperfusion therapy.", keywords: ["last known well", "time"], choices: ["Last known well time", "Blood type", "Allergies", "Insurance"], hint: "When were they last normal?" },
  { id: "st-02", category: "stroke", topic: "CT", prompt: "How quickly should a non-contrast head CT be performed after arrival for suspected stroke?", answer: "Within 20 minutes of arrival, with interpretation within 45 minutes.", keywords: ["20", "45", "minutes"], choices: ["20 min (interpret in 45 min)", "2 hours", "12 hours", "Next day"], hint: "Fast: 20 minutes to the scanner." },
  { id: "st-03", category: "stroke", topic: "Glucose", prompt: "What should be checked immediately in suspected stroke, and why?", answer: "Blood glucose — hypoglycemia can mimic stroke and must be corrected first.", keywords: ["glucose", "hypoglycemia"], choices: ["Glucose (hypoglycemia mimics stroke)", "Cholesterol", "TSH", "CBC"], hint: "Low sugar looks like a stroke." },
  { id: "st-04", category: "stroke", topic: "Thrombolysis", prompt: "What is the time window for IV thrombolysis (alteplase) in ischemic stroke?", answer: "Within 3–4.5 hours of last known well (3 h for most, up to 4.5 h for selected patients).", keywords: ["3", "4.5 hours", "alteplase"], choices: ["3–4.5 hours", "24 hours", "48 hours", "72 hours"], hint: "A few hours, not days." },
  { id: "st-05", category: "stroke", topic: "BP", prompt: "For thrombolysis eligibility, what blood pressure must be controlled below?", answer: "Systolic BP < 185 and diastolic < 110 mmHg.", keywords: ["185", "110"], choices: ["< 185/110 mmHg", "< 220/120 mmHg", "< 140/90 mmHg", "< 250/130 mmHg"], hint: "Below 185 systolic before the clot-buster." },

  // ---------------- ACS ----------------
  { id: "ac-01", category: "acs", topic: "12-lead", prompt: "How quickly should a 12-lead ECG be obtained and interpreted in suspected ACS?", answer: "Within 10 minutes of arrival.", keywords: ["10 minutes", "12 lead"], choices: ["Within 10 minutes", "Within 1 hour", "Within 4 hours", "Only if troponin rises"], hint: "Ten minutes to the 12-lead." },
  { id: "ac-02", category: "acs", topic: "Aspirin", prompt: "What is the aspirin dose for suspected ACS?", answer: "160–325 mg chewed (non–enteric-coated).", keywords: ["160", "325 mg", "chewed"], choices: ["160–325 mg chewed", "81 mg swallowed", "650 mg IV", "None if chest pain"], hint: "Chew a full adult dose." },
  { id: "ac-03", category: "acs", topic: "Nitroglycerin", prompt: "When should nitroglycerin be withheld in ACS?", answer: "Inferior MI with suspected right ventricular involvement, hypotension, or recent phosphodiesterase inhibitor (e.g., sildenafil) use.", keywords: ["inferior", "right ventricular", "hypotension", "sildenafil"], choices: ["Inferior MI/RV involvement, hypotension, or recent sildenafil", "Always in ACS", "Never in ACS", "Only with hypertension"], hint: "Right-sided MI + nitro can crash the BP." },
  { id: "ac-04", category: "acs", topic: "Reperfusion", prompt: "What is the door-to-balloon goal for STEMI?", answer: "PCI within 90 minutes of first medical contact (door-to-balloon ≤ 90 min).", keywords: ["90 minutes", "pci"], choices: ["≤ 90 minutes", "≤ 24 hours", "≤ 4 hours", "≤ 12 hours"], hint: "90 minutes to open the artery." },
  { id: "ac-05", category: "acs", topic: "Morphine", prompt: "What is the current role of morphine in ACS?", answer: "Used sparingly for pain refractory to nitroglycerin (not routine first-line), as it may reduce absorption of oral antiplatelets.", keywords: ["sparingly", "refractory", "antiplatelet"], choices: ["Sparing, for pain refractory to nitro", "First-line for all chest pain", "Never used", "Replaces aspirin"], hint: "Not routine; can blunt the antiplatelets." },

  // ---------------- Rhythms / ECG ----------------
  { id: "rh-01", category: "rhythms", topic: "VF", prompt: "Identify this rhythm and the immediate action.", answer: "Ventricular fibrillation — defibrillate immediately and resume CPR.", keywords: ["ventricular fibrillation", "defibrillate", "cpr"], choices: ["Ventricular fibrillation — defibrillate", "Atrial fibrillation — cardiovert", "SVT — adenosine", "Asystole — epinephrine"], hint: "Chaotic, no organized QRS.", ecg: "vf" },
  { id: "rh-02", category: "rhythms", topic: "VT", prompt: "Identify this rhythm in a pulseless patient.", answer: "Ventricular tachycardia (wide, regular) — treat as shockable: defibrillate.", keywords: ["ventricular tachycardia", "defibrillate"], choices: ["Pulseless VT — defibrillate", "SVT — adenosine", "Sinus tach — observe", "AF — rate control"], hint: "Wide and regular and no pulse.", ecg: "vt" },
  { id: "rh-03", category: "rhythms", topic: "Asystole", prompt: "Identify this rhythm and the immediate action.", answer: "Asystole (flat line) — confirm in two leads, then epinephrine 1 mg + CPR, no shock.", keywords: ["asystole", "epinephrine", "cpr"], choices: ["Asystole — epinephrine + CPR, no shock", "VF — defibrillate", "SVT — adenosine", "AF — cardiovert"], hint: "Flat line.", ecg: "asystole" },
  { id: "rh-04", category: "rhythms", topic: "SVT", prompt: "Identify this narrow, regular, fast rhythm.", answer: "Supraventricular tachycardia (SVT).", keywords: ["supraventricular tachycardia", "svt"], choices: ["SVT", "Ventricular tachycardia", "Atrial fibrillation", "Sinus bradycardia"], hint: "Narrow, regular, very fast.", ecg: "svt" },
  { id: "rh-05", category: "rhythms", topic: "AF", prompt: "Identify this irregularly irregular rhythm with no P waves.", answer: "Atrial fibrillation.", keywords: ["atrial fibrillation"], choices: ["Atrial fibrillation", "Atrial flutter", "SVT", "Sinus rhythm"], hint: "Irregularly irregular.", ecg: "afib" },
  { id: "rh-06", category: "rhythms", topic: "Flutter", prompt: "Identify this rhythm with a sawtooth baseline.", answer: "Atrial flutter.", keywords: ["atrial flutter", "sawtooth"], choices: ["Atrial flutter", "Atrial fibrillation", "SVT", "Third-degree AV block"], hint: "Sawtooth pattern.", ecg: "aflutter" },
  { id: "rh-07", category: "rhythms", topic: "3rd degree", prompt: "Identify this rhythm where P waves and QRS complexes are completely dissociated.", answer: "Third-degree (complete) AV block.", keywords: ["third degree", "complete", "av block"], choices: ["Third-degree AV block", "First-degree AV block", "Sinus rhythm", "AF"], hint: "P's and QRS's march independently.", ecg: "avb3" },
  { id: "rh-08", category: "rhythms", topic: "PEA", prompt: "This organized rhythm produces no pulse. What is it called, and what is the treatment?", answer: "Pulseless electrical activity (PEA) — epinephrine 1 mg + CPR and treat reversible causes (no shock).", keywords: ["pulseless electrical activity", "pea", "epinephrine"], choices: ["PEA — epinephrine + CPR", "VF — defibrillate", "SVT — adenosine", "Bradycardia — atropine"], hint: "Looks organized but no pulse.", ecg: "pea" },

  // ---------------- Additional breadth ----------------
  { id: "ca-11", category: "cardiac-arrest", topic: "Team", prompt: "What is the compression-to-ventilation ratio for single-rescuer adult CPR without an advanced airway?", answer: "30 compressions to 2 breaths.", keywords: ["30", "2"], choices: ["30:2", "15:2", "5:1", "60:2"], hint: "Thirty to two." },
  { id: "ca-12", category: "cardiac-arrest", topic: "Minimize interruptions", prompt: "What is the maximum time chest compressions should be interrupted for?", answer: "Less than 10 seconds (minimize interruptions; pause only for rhythm check/shock).", keywords: ["10 seconds", "less than"], choices: ["< 10 seconds", "< 60 seconds", "< 30 seconds", "No limit"], hint: "Keep pauses under ten seconds." },
  { id: "dr-07", category: "drugs", topic: "Vasopressin", prompt: "Is vasopressin part of the current cardiac arrest algorithm?", answer: "No — vasopressin has been removed from the cardiac arrest algorithm.", keywords: ["no", "removed"], choices: ["No, it was removed", "Yes, 40 units", "Yes, 1 mg", "Yes, 20 units"], hint: "It's gone from the algorithm." },
  { id: "dr-08", category: "drugs", topic: "Naloxone", prompt: "What agent should be considered in arrest associated with suspected opioid overdose?", answer: "Naloxone.", keywords: ["naloxone"], choices: ["Naloxone", "Flumazenil", "Atropine", "Adenosine"], hint: "Reverses opioids." },
  { id: "ht-06", category: "hs-ts", topic: "Hypoglycemia", prompt: "What should be given if blood glucose is low during resuscitation?", answer: "IV dextrose (e.g., D50) or glucagon.", keywords: ["dextrose", "glucagon", "d50"], choices: ["IV dextrose (D50) or glucagon", "Insulin", "Potassium", "Calcium"], hint: "Sugar up." },
  { id: "st-06", category: "stroke", topic: "Airway", prompt: "What is the first priority assessment in suspected stroke before imaging?", answer: "Airway, breathing, circulation (and glucose) — stabilize first, then CT.", keywords: ["airway", "breathing", "circulation", "glucose"], choices: ["ABCs + glucose, then CT", "Immediate thrombolysis", "Lumbar puncture first", "MRI first"], hint: "ABCs come before the scanner." },
  { id: "ac-06", category: "acs", topic: "Oxygen", prompt: "Should routine supplemental oxygen be given to all ACS patients?", answer: "No — only if SpO2 < 90% or respiratory distress (avoid hyperoxia).", keywords: ["no", "90", "hypoxemia"], choices: ["No, only if SpO2 < 90%", "Yes, always 100%", "Yes, always 2 L", "Only after troponin"], hint: "Oxygen is not routine anymore." },
];

export const scenarios: Scenario[] = [
  {
    id: "sc-01",
    title: "VF arrest",
    intro: "A 58-year-old collapses in the waiting room. No pulse, unresponsive.",
    steps: [
      { prompt: "What is your first action?", answer: "Start CPR and get the defibrillator/activate the emergency response.", keywords: ["cpr", "defibrillator"], choices: ["Start CPR, get defibrillator", "Check blood pressure", "Give aspirin", "Do a CT scan"] },
      { prompt: "The monitor shows this rhythm. What is it and what do you do?", answer: "Ventricular fibrillation — shock immediately, then resume CPR for 2 minutes.", keywords: ["ventricular fibrillation", "shock", "cpr"], ecg: "vf" },
      { prompt: "After the first shock, the rhythm is still VF. What drug and dose do you give?", answer: "Epinephrine 1 mg IV/IO.", keywords: ["epinephrine", "1 mg"] },
      { prompt: "VF persists after the second shock. What antiarrhythmic and dose?", answer: "Amiodarone 300 mg IV/IO bolus.", keywords: ["amiodarone", "300 mg"] },
      { prompt: "The patient now has a pulse. What comes next?", answer: "Post-arrest care: optimize oxygenation, target MAP ≥ 65, consider targeted temperature management and cardiac catheterization.", keywords: ["oxygenation", "map", "65", "temperature"] },
    ],
  },
  {
    id: "sc-02",
    title: "Symptomatic bradycardia",
    intro: "A 72-year-old is dizzy, hypotensive, HR 38, with a sinus bradycardia on the monitor.",
    steps: [
      { prompt: "What is the first-line drug and dose?", answer: "Atropine 0.5 mg IV.", keywords: ["atropine", "0.5 mg"] },
      { prompt: "Atropine has no effect (total 3 mg given). What next?", answer: "Transcutaneous pacing; consider dopamine or epinephrine infusion.", keywords: ["transcutaneous pacing", "dopamine", "epinephrine"] },
      { prompt: "While preparing to pace, which drug infusion can support the heart rate?", answer: "Dopamine or epinephrine infusion.", keywords: ["dopamine", "epinephrine"] },
    ],
  },
  {
    id: "sc-03",
    title: "Unstable SVT",
    intro: "A 34-year-old has palpitations, HR 180, narrow-complex regular tachycardia, BP 78/50, altered.",
    steps: [
      { prompt: "The patient is unstable. What is the treatment?", answer: "Synchronized cardioversion (50–100 J).", keywords: ["synchronized cardioversion", "50", "100"] },
      { prompt: "If synchronized cardioversion is not immediately available and the patient deteriorates, what do you do?", answer: "Treat as arrest: CPR and defibrillation if pulseless.", keywords: ["cpr", "defibrillation"] },
    ],
  },
  {
    id: "sc-04",
    title: "PEA arrest",
    intro: "A patient arrests after surgery. Monitor shows an organized narrow rhythm but no pulse.",
    steps: [
      { prompt: "What is the rhythm and first treatment?", answer: "PEA — epinephrine 1 mg IV/IO and CPR; no shock.", keywords: ["pea", "epinephrine", "1 mg", "cpr"] },
      { prompt: "You suspect hypovolemia. What do you do?", answer: "Give IV fluids (volume resuscitation).", keywords: ["iv fluids", "volume"] },
      { prompt: "The team notes absent breath sounds on the left after a central line. What cause and treatment?", answer: "Tension pneumothorax — needle decompression.", keywords: ["tension pneumothorax", "needle decompression"] },
    ],
  },
  {
    id: "sc-05",
    title: "Stable wide-complex tachycardia",
    intro: "A 60-year-old is awake with HR 150, wide-complex regular tachycardia, BP 120/80.",
    steps: [
      { prompt: "The patient is stable. What is the first-line drug?", answer: "Amiodarone 150 mg IV over 10 minutes.", keywords: ["amiodarone", "150 mg", "10 minutes"] },
      { prompt: "If the rhythm is regular and monomorphic and you suspect SVT with aberrancy, what alternative is reasonable?", answer: "Adenosine (6 mg then 12 mg) for diagnostic/therapeutic use.", keywords: ["adenosine", "6 mg", "12 mg"] },
      { prompt: "The patient becomes unstable. What now?", answer: "Synchronized cardioversion.", keywords: ["synchronized cardioversion"] },
    ],
  },
];
```

- [ ] **Step 2: Commit**

```bash
git add src/data/bank.ts
git commit -m "feat: add bundled ACLS question bank and scenarios"
```

---

## Task 8: Effective question set loader

**Files:**
- Create: `src/engine/loadQuestions.ts`

- [ ] **Step 1: Write `src/engine/loadQuestions.ts`**

```ts
import type { Question } from "../types";
import { db } from "../db/db";

export async function loadEffectiveQuestions(bundled: Question[]): Promise<Question[]> {
  const [overrides, deleted, userQ] = await Promise.all([
    db.overrides.toArray(),
    db.deletedIds.toArray(),
    db.userQuestions.toArray(),
  ]);
  const deletedSet = new Set(deleted.map((d) => d.id));
  const overrideMap = new Map(overrides.map((o) => [o.id, o.question]));
  return bundled
    .filter((q) => !deletedSet.has(q.id))
    .map((q) => overrideMap.get(q.id) ?? q)
    .concat(userQ);
}
```

- [ ] **Step 2: Commit**

```bash
git add src/engine/loadQuestions.ts
git commit -m "feat: add effective question set loader"
```

---

## Task 9: QuestionCard and AnswerReveal

**Files:**
- Create: `src/components/AnswerReveal.tsx`
- Create: `src/components/QuestionCard.tsx`
- Test: `src/components/QuestionCard.test.tsx`

- [ ] **Step 1: Write `src/components/AnswerReveal.tsx`**

```tsx
import type { GradeResult } from "../engine/grading";

export function AnswerReveal({
  answer,
  grade,
  onJudgment,
}: {
  answer: string;
  grade: GradeResult | null;
  onJudgment: (knew: boolean) => void;
}) {
  return (
    <div className="reveal">
      <div className="answer">
        <strong>Answer:</strong> {answer}
      </div>
      {grade && (
        <div className={`grade ${grade.looksCorrect ? "ok" : "warn"}`}>
          {grade.looksCorrect
            ? "Looks right"
            : `Missing: ${grade.missing.join(", ")}`}
        </div>
      )}
      <div className="judge-row">
        <button className="btn btn-wrong" onClick={() => onJudgment(false)}>
          I missed it
        </button>
        <button className="btn btn-right" onClick={() => onJudgment(true)}>
          I knew it
        </button>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Write `src/components/QuestionCard.tsx`**

```tsx
import { useState } from "react";
import type { Level, Question } from "../types";
import { gradeAnswer } from "../engine/grading";
import type { GradeResult } from "../engine/grading";
import { EcgStrip } from "../ecg/EcgStrip";
import { AnswerReveal } from "./AnswerReveal";

function fillPrompt(q: Question): string {
  if (q.blank) return q.prompt.replace(q.blank, "______");
  return q.prompt;
}

export function QuestionCard({
  question,
  level,
  onAnswered,
}: {
  question: Question;
  level: Level;
  onAnswered: (knew: boolean) => void;
}) {
  const [text, setText] = useState("");
  const [grade, setGrade] = useState<GradeResult | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [selected, setSelected] = useState<number | null>(null);

  const prompt = level === "fill" ? fillPrompt(question) : question.prompt;

  function choose(i: number) {
    setSelected(i);
    setRevealed(true);
  }

  function submit() {
    setGrade(gradeAnswer(text, question.keywords));
    setRevealed(true);
  }

  return (
    <div className="card">
      <div className="card-meta">
        <span className="tag">{question.category}</span>
        <span className="level-tag">{level.toUpperCase()}</span>
      </div>
      {question.ecg && <EcgStrip rhythm={question.ecg} />}
      <p className="prompt">{prompt}</p>

      {level === "mc" && question.choices && (
        <div className="choices">
          {question.choices.map((c, i) => {
            const isCorrect = i === 0;
            const isPicked = selected === i;
            let cls = "choice";
            if (revealed) {
              if (isCorrect) cls += " correct";
              else if (isPicked) cls += " wrong";
            }
            return (
              <button key={i} className={cls} onClick={() => choose(i)} disabled={revealed}>
                {c}
              </button>
            );
          })}
        </div>
      )}

      {level !== "mc" && (
        <div className="open-input">
          {level === "fill" && question.hint && (
            <div className="hint">Hint: {question.hint}</div>
          )}
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Type your answer…"
            rows={3}
          />
          {!revealed && (
            <button className="btn btn-primary" onClick={submit} disabled={!text.trim()}>
              Check answer
            </button>
          )}
        </div>
      )}

      {revealed && (
        <AnswerReveal
          answer={question.answer}
          grade={level === "mc" ? null : grade}
          onJudgment={(knew) => onAnswered(knew)}
        />
      )}
    </div>
  );
}
```

- [ ] **Step 3: Write the component test**

```tsx
// src/components/QuestionCard.test.tsx
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { QuestionCard } from "./QuestionCard";
import type { Question } from "../types";

const q: Question = {
  id: "q1",
  category: "drugs",
  topic: "Epinephrine",
  prompt: "Epinephrine dose in arrest?",
  answer: "1 mg every 3-5 minutes",
  keywords: ["1 mg", "3", "5"],
  choices: ["1 mg every 3-5 min", "0.5 mg", "3 mg once", "10 mg"],
  hint: "1 mg",
  source: "bundled",
};

describe("QuestionCard", () => {
  it("renders MC choices", () => {
    render(<QuestionCard question={q} level="mc" onAnswered={() => {}} />);
    expect(screen.getByText("1 mg every 3-5 min")).toBeInTheDocument();
  });
  it("reveals answer and self-judgment after typing an open answer", () => {
    const onAnswered = vi.fn();
    render(<QuestionCard question={q} level="open" onAnswered={onAnswered} />);
    fireEvent.change(screen.getByPlaceholderText("Type your answer…"), {
      target: { value: "1 mg" },
    });
    fireEvent.click(screen.getByText("Check answer"));
    expect(screen.getByText(/Answer:/)).toBeInTheDocument();
    fireEvent.click(screen.getByText("I knew it"));
    expect(onAnswered).toHaveBeenCalledWith(true);
  });
});
```

- [ ] **Step 4: Run tests, confirm they pass**

Run: `npm test -- src/components/QuestionCard.test.tsx`
Expected: 2 passing.

- [ ] **Step 5: Commit**

```bash
git add src/components/AnswerReveal.tsx src/components/QuestionCard.tsx src/components/QuestionCard.test.tsx
git commit -m "feat: add question card and answer reveal"
```

---

## Task 10: Study session

**Files:**
- Create: `src/components/StudySession.tsx`

- [ ] **Step 1: Write `src/components/StudySession.tsx`**

```tsx
import { useEffect, useMemo, useState } from "react";
import type { Level, Question } from "../types";
import { db } from "../db/db";
import { initialSrsState, isDue, review } from "../engine/srs";
import { QuestionCard } from "./QuestionCard";

export function StudySession({
  questions,
  levels,
  onDone,
}: {
  questions: Question[];
  levels: Level[];
  onDone: (result: { correct: number; incorrect: number }) => void;
}) {
  const [queue, setQueue] = useState<Question[]>([]);
  const [index, setIndex] = useState(0);
  const [counts, setCounts] = useState({ correct: 0, incorrect: 0 });

  useEffect(() => {
    async function build() {
      const due = await Promise.all(
        questions.map(async (q) => {
          const s = (await db.srs.get(q.id)) ?? initialSrsState(q.id);
          return { q, s };
        })
      );
      const dueNow = due.filter(({ s }) => isDue(s));
      const sample = dueNow.length > 0 ? dueNow.map((d) => d.q) : questions.slice(0, 10);
      setQueue(sample);
      setIndex(0);
    }
    build();
  }, [questions]);

  const level = useMemo<Level>(() => {
    const idx = counts.correct + counts.incorrect;
    return levels[Math.min(idx, levels.length - 1)];
  }, [counts, levels]);

  if (queue.length === 0) {
    return <div className="empty">Nothing due right now — you're all caught up! 🎉</div>;
  }

  const current = queue[index];
  if (!current) {
    return (
      <div className="session-done">
        <h2>Session complete</h2>
        <p>Correct: {counts.correct} · Missed: {counts.incorrect}</p>
        <button className="btn btn-primary" onClick={() => onDone(counts)}>
          Back to study
        </button>
      </div>
    );
  }

  async function handleAnswered(knew: boolean) {
    const prev = (await db.srs.get(current.id)) ?? initialSrsState(current.id);
    await db.srs.put(review(prev, knew));
    const nextCounts = {
      correct: counts.correct + (knew ? 1 : 0),
      incorrect: counts.incorrect + (knew ? 0 : 1),
    };
    setCounts(nextCounts);
    if (!knew && !queue.slice(index + 1).some((q) => q.id === current.id)) {
      setQueue([...queue, current]);
    }
    setIndex((i) => i + 1);
  }

  return (
    <div className="study">
      <div className="progress">
        Card {index + 1} / {queue.length}
      </div>
      <QuestionCard question={current} level={level} onAnswered={handleAnswered} />
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add src/components/StudySession.tsx
git commit -m "feat: add study session flow"
```

---

## Task 11: Scenario player

**Files:**
- Create: `src/components/ScenarioPlayer.tsx`

- [ ] **Step 1: Write `src/components/ScenarioPlayer.tsx`**

```tsx
import { useState } from "react";
import type { Scenario, ScenarioStep } from "../types";
import { gradeAnswer, type GradeResult } from "../engine/grading";
import { EcgStrip } from "../ecg/EcgStrip";

function StepCard({
  step,
  onNext,
}: {
  step: ScenarioStep;
  onNext: (correct: boolean) => void;
}) {
  const [text, setText] = useState("");
  const [grade, setGrade] = useState<GradeResult | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [selected, setSelected] = useState<number | null>(null);

  function submit() {
    setGrade(gradeAnswer(text, step.keywords));
    setRevealed(true);
  }

  return (
    <div className="card">
      {step.ecg && <EcgStrip rhythm={step.ecg} />}
      <p className="prompt">{step.prompt}</p>
      {step.choices ? (
        <div className="choices">
          {step.choices.map((c, i) => {
            const isCorrect = i === 0;
            const isPicked = selected === i;
            let cls = "choice";
            if (revealed) {
              if (isCorrect) cls += " correct";
              else if (isPicked) cls += " wrong";
            }
            return (
              <button
                key={i}
                className={cls}
                disabled={revealed}
                onClick={() => {
                  setSelected(i);
                  setRevealed(true);
                }}
              >
                {c}
              </button>
            );
          })}
        </div>
      ) : (
        <div className="open-input">
          <textarea value={text} onChange={(e) => setText(e.target.value)} rows={3} placeholder="Type your answer…" />
          {!revealed && (
            <button className="btn btn-primary" onClick={submit} disabled={!text.trim()}>
              Check
            </button>
          )}
        </div>
      )}
      {revealed && (
        <div className="reveal">
          <div className="answer"><strong>Answer:</strong> {step.answer}</div>
          {grade && (
            <div className={`grade ${grade.looksCorrect ? "ok" : "warn"}`}>
              {grade.looksCorrect ? "Looks right" : `Missing: ${grade.missing.join(", ")}`}
            </div>
          )}
          <div className="judge-row">
            <button className="btn btn-wrong" onClick={() => onNext(false)}>I missed it</button>
            <button className="btn btn-right" onClick={() => onNext(true)}>I knew it</button>
          </div>
        </div>
      )}
    </div>
  );
}

export function ScenarioPlayer({ scenario, onDone }: { scenario: Scenario; onDone: (correct: number, total: number) => void }) {
  const [stepIndex, setStepIndex] = useState(0);
  const [correct, setCorrect] = useState(0);

  if (stepIndex >= scenario.steps.length) {
    return (
      <div className="session-done">
        <h2>{scenario.title} — complete</h2>
        <p>Score: {correct} / {scenario.steps.length}</p>
        <button className="btn btn-primary" onClick={() => onDone(correct, scenario.steps.length)}>
          Back to scenarios
        </button>
      </div>
    );
  }

  return (
    <div className="scenario">
      {stepIndex === 0 && <p className="scenario-intro">{scenario.intro}</p>}
      <div className="progress">Step {stepIndex + 1} / {scenario.steps.length}</div>
      <StepCard
        step={scenario.steps[stepIndex]}
        onNext={(knew) => {
          if (knew) setCorrect((c) => c + 1);
          setStepIndex((i) => i + 1);
        }}
      />
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add src/components/ScenarioPlayer.tsx
git commit -m "feat: add megacode scenario player"
```

---

## Task 12: Editor, Stats, Browse

**Files:**
- Create: `src/components/Editor.tsx`
- Create: `src/components/Stats.tsx`
- Create: `src/components/Browse.tsx`

- [ ] **Step 1: Write `src/components/Editor.tsx`**

```tsx
import { useEffect, useState } from "react";
import type { Category, Question } from "../types";
import { CATEGORY_LABELS } from "../types";
import { db } from "../db/db";

const CATEGORIES = Object.keys(CATEGORY_LABELS) as Category[];

function blankQuestion(): Question {
  return {
    id: `user-${Date.now()}`,
    category: "drugs",
    topic: "",
    prompt: "",
    answer: "",
    keywords: [],
    choices: ["", "", "", ""],
    hint: "",
    source: "user",
  };
}

export function Editor({ onChanged }: { onChanged: () => void }) {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [editing, setEditing] = useState<Question | null>(null);

  useEffect(() => {
    db.userQuestions.toArray().then(setQuestions);
  }, []);

  async function save() {
    if (!editing) return;
    await db.userQuestions.put(editing);
    setEditing(null);
    setQuestions(await db.userQuestions.toArray());
    onChanged();
  }

  async function remove(id: string) {
    await db.userQuestions.delete(id);
    setQuestions(await db.userQuestions.toArray());
    onChanged();
  }

  function update(field: keyof Question, value: unknown) {
    if (!editing) return;
    setEditing({ ...editing, [field]: value });
  }

  return (
    <div className="editor">
      <button className="btn btn-primary" onClick={() => setEditing(blankQuestion())}>
        + New question
      </button>

      {editing && (
        <div className="editor-form card">
          <label>Category</label>
          <select value={editing.category} onChange={(e) => update("category", e.target.value)}>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>{CATEGORY_LABELS[c]}</option>
            ))}
          </select>
          <label>Topic</label>
          <input value={editing.topic} onChange={(e) => update("topic", e.target.value)} />
          <label>Prompt</label>
          <textarea value={editing.prompt} onChange={(e) => update("prompt", e.target.value)} rows={2} />
          <label>Answer (canonical)</label>
          <textarea value={editing.answer} onChange={(e) => update("answer", e.target.value)} rows={2} />
          <label>Keywords (comma-separated)</label>
          <input
            value={editing.keywords.join(", ")}
            onChange={(e) => update("keywords", e.target.value.split(",").map((s) => s.trim()).filter(Boolean))}
          />
          <label>Hint (optional)</label>
          <input value={editing.hint ?? ""} onChange={(e) => update("hint", e.target.value)} />
          <label>Choices (correct first, separated by | )</label>
          <input
            value={(editing.choices ?? []).join(" | ")}
            onChange={(e) => update("choices", e.target.value.split("|").map((s) => s.trim()).filter(Boolean))}
          />
          <div className="judge-row">
            <button className="btn btn-wrong" onClick={() => setEditing(null)}>Cancel</button>
            <button className="btn btn-right" onClick={save}>Save</button>
          </div>
        </div>
      )}

      <ul className="question-list">
        {questions.map((q) => (
          <li key={q.id}>
            <div className="q-text">
              <strong>{q.prompt || "(untitled)"}</strong>
              <span className="tag">{CATEGORY_LABELS[q.category]}</span>
            </div>
            <div className="q-actions">
              <button className="btn btn-sm" onClick={() => setEditing(q)}>Edit</button>
              <button className="btn btn-sm btn-wrong" onClick={() => remove(q.id)}>Delete</button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
```

- [ ] **Step 2: Write `src/components/Stats.tsx`**

```tsx
import { useEffect, useState } from "react";
import type { Question, StatsRecord } from "../types";
import { CATEGORY_LABELS, type Category } from "../types";
import { db } from "../db/db";

export function Stats({ questions }: { questions: Question[] }) {
  const [stats, setStats] = useState<StatsRecord[]>([]);
  const [srsCounts, setSrsCounts] = useState<number[]>([0, 0, 0, 0, 0, 0]);

  useEffect(() => {
    db.stats.toArray().then(setStats);
    db.srs.toArray().then((rows) => {
      const counts = [0, 0, 0, 0, 0, 0];
      for (const r of rows) counts[Math.min(r.box, 5)]++;
      setSrsCounts(counts);
    });
  }, []);

  const global = stats.find((s) => s.id === "global");
  const total = (global?.correct ?? 0) + (global?.incorrect ?? 0);
  const pct = total > 0 ? Math.round(((global?.correct ?? 0) / total) * 100) : 0;

  const byCategory = (Object.keys(CATEGORY_LABELS) as Category[])
    .map((c) => {
      const s = stats.find((x) => x.id === `cat:${c}`);
      const correct = s?.correct ?? 0;
      const incorrect = s?.incorrect ?? 0;
      const n = correct + incorrect;
      const count = questions.filter((q) => q.category === c).length;
      return { c, correct, incorrect, n, count, pct: n > 0 ? Math.round((correct / n) * 100) : 0 };
    })
    .filter((r) => r.count > 0);

  const boxLabels = ["New", "1d", "3d", "7d", "14d", "30d"];

  return (
    <div className="stats">
      <div className="stat-hero">
        <div className="stat-number">{pct}%</div>
        <div className="stat-label">overall accuracy ({total} reviews)</div>
      </div>

      <h3>Leitner boxes</h3>
      <div className="boxes">
        {srsCounts.map((n, i) => (
          <div className="box-cell" key={i}>
            <div className="box-num">{n}</div>
            <div className="box-label">{boxLabels[i]}</div>
          </div>
        ))}
      </div>

      <h3>By category</h3>
      <ul className="category-stats">
        {byCategory.map((r) => (
          <li key={r.c}>
            <span>{CATEGORY_LABELS[r.c]}</span>
            <span className="bar"><span style={{ width: `${r.pct}%` }} /></span>
            <span className="pct">{r.n > 0 ? `${r.pct}%` : "—"}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
```

- [ ] **Step 3: Write `src/components/Browse.tsx`**

```tsx
import { useState } from "react";
import type { Question } from "../types";
import { CATEGORY_LABELS, type Category } from "../types";

export function Browse({ questions, onStart }: { questions: Question[]; onStart: (q: Question) => void }) {
  const [cat, setCat] = useState<Category | "all">("all");
  const cats = Object.keys(CATEGORY_LABELS) as Category[];
  const filtered = cat === "all" ? questions : questions.filter((q) => q.category === cat);

  return (
    <div className="browse">
      <div className="filter-row">
        <button className={`chip ${cat === "all" ? "active" : ""}`} onClick={() => setCat("all")}>All</button>
        {cats.map((c) => (
          <button key={c} className={`chip ${cat === c ? "active" : ""}`} onClick={() => setCat(c)}>
            {CATEGORY_LABELS[c]}
          </button>
        ))}
      </div>
      <ul className="question-list">
        {filtered.map((q) => (
          <li key={q.id} onClick={() => onStart(q)}>
            <div className="q-text">
              <strong>{q.prompt}</strong>
              <span className="tag">{CATEGORY_LABELS[q.category]}</span>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
```

- [ ] **Step 4: Commit**

```bash
git add src/components/Editor.tsx src/components/Stats.tsx src/components/Browse.tsx
git commit -m "feat: add editor, stats, and browse screens"
```

---

## Task 13: App shell, navigation, styling

**Files:**
- Create: `src/App.tsx` (replace placeholder)
- Modify: `src/styles.css`

- [ ] **Step 1: Write `src/App.tsx`**

```tsx
import { useEffect, useMemo, useState } from "react";
import type { Level, Question, Scenario } from "./types";
import { bankQuestions, scenarios } from "./data/bank";
import { loadEffectiveQuestions } from "./engine/loadQuestions";
import { db } from "./db/db";
import { StudySession } from "./components/StudySession";
import { ScenarioPlayer } from "./components/ScenarioPlayer";
import { Editor } from "./components/Editor";
import { Stats } from "./components/Stats";
import { Browse } from "./components/Browse";

type Screen = "study" | "browse" | "scenarios" | "stats" | "editor";

const TABS: { id: Screen; label: string; icon: string }[] = [
  { id: "study", label: "Study", icon: "▤" },
  { id: "browse", label: "Browse", icon: "☰" },
  { id: "scenarios", label: "Scenarios", icon: "⚡" },
  { id: "stats", label: "Stats", icon: "◔" },
  { id: "editor", label: "Editor", icon: "✎" },
];

export default function App() {
  const [screen, setScreen] = useState<Screen>("study");
  const [questions, setQuestions] = useState<Question[]>([]);
  const [levels, setLevels] = useState<Level[]>(["mc", "fill", "open"]);
  const [sessionKey, setSessionKey] = useState(0);
  const [activeScenario, setActiveScenario] = useState<Scenario | null>(null);
  const [browseTarget, setBrowseTarget] = useState<Question | null>(null);

  async function refreshQuestions() {
    setQuestions(await loadEffectiveQuestions(bankQuestions));
  }

  useEffect(() => {
    refreshQuestions();
    db.settings.get("main").then((s) => {
      if (s?.levels) setLevels(s.levels);
    });
  }, []);

  const studyQuestions = useMemo(() => {
    if (browseTarget) return [browseTarget];
    return questions;
  }, [questions, browseTarget]);

  function resetStudy() {
    setSessionKey((k) => k + 1);
    setBrowseTarget(null);
  }

  return (
    <div className="app">
      <header className="topbar">
        <h1>ACLS Practice</h1>
      </header>

      <main className="content">
        {screen === "study" && (
          <StudySession
            key={sessionKey}
            questions={studyQuestions}
            levels={levels}
            onDone={(r) => {
              db.stats.get("global").then((g) => {
                db.stats.put({
                  id: "global",
                  correct: (g?.correct ?? 0) + r.correct,
                  incorrect: (g?.incorrect ?? 0) + r.incorrect,
                });
              });
              resetStudy();
            }}
          />
        )}
        {screen === "browse" && (
          <Browse
            questions={questions}
            onStart={(q) => {
              setBrowseTarget(q);
              setScreen("study");
            }}
          />
        )}
        {screen === "scenarios" && (
          activeScenario ? (
            <ScenarioPlayer
              scenario={activeScenario}
              onDone={() => setActiveScenario(null)}
            />
          ) : (
            <div className="scenario-list">
              <h2>Megacode scenarios</h2>
              {scenarios.map((s) => (
                <button key={s.id} className="scenario-item" onClick={() => setActiveScenario(s)}>
                  <strong>{s.title}</strong>
                  <span>{s.intro}</span>
                </button>
              ))}
            </div>
          )
        )}
        {screen === "stats" && <Stats questions={questions} />}
        {screen === "editor" && <Editor onChanged={refreshQuestions} />}
      </main>

      <nav className="bottom-nav">
        {TABS.map((t) => (
          <button
            key={t.id}
            className={screen === t.id ? "active" : ""}
            onClick={() => setScreen(t.id)}
          >
            <span className="nav-icon">{t.icon}</span>
            <span className="nav-label">{t.label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}
```

- [ ] **Step 2: Write `src/styles.css`**

```css
:root {
  --bg: #0b1220;
  --surface: #111a2b;
  --surface-2: #18233a;
  --text: #e6ecf5;
  --muted: #8b98ad;
  --accent: #3ce07a;
  --accent-dim: #1f8a4c;
  --danger: #e05a5a;
  --warn: #e0b23c;
  --border: #233150;
}

* { box-sizing: border-box; }

html, body, #root { height: 100%; }

body {
  margin: 0;
  background: var(--bg);
  color: var(--text);
  font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  -webkit-font-smoothing: antialiased;
}

.app {
  display: flex;
  flex-direction: column;
  height: 100%;
  max-width: 560px;
  margin: 0 auto;
}

.topbar {
  padding: 16px 16px 8px;
}
.topbar h1 {
  margin: 0;
  font-size: 20px;
  font-weight: 700;
}

.content {
  flex: 1;
  overflow-y: auto;
  padding: 12px 16px 96px;
}

.bottom-nav {
  position: fixed;
  bottom: 0;
  left: 50%;
  transform: translateX(-50%);
  width: 100%;
  max-width: 560px;
  display: flex;
  background: var(--surface);
  border-top: 1px solid var(--border);
  padding-bottom: env(safe-area-inset-bottom);
}
.bottom-nav button {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  padding: 8px 0;
  background: none;
  border: none;
  color: var(--muted);
  font-size: 12px;
}
.bottom-nav button.active { color: var(--accent); }
.nav-icon { font-size: 18px; line-height: 1; }

.card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 16px;
  padding: 18px;
  margin-bottom: 14px;
}
.card-meta {
  display: flex;
  justify-content: space-between;
  margin-bottom: 10px;
}
.tag {
  font-size: 11px;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--muted);
}
.level-tag { font-size: 11px; color: var(--accent); font-weight: 700; }

.prompt {
  font-size: 17px;
  line-height: 1.45;
  margin: 12px 0;
}

.ecg-strip { width: 100%; height: auto; border-radius: 10px; margin: 8px 0; }

.choices { display: flex; flex-direction: column; gap: 10px; }
.choice {
  text-align: left;
  padding: 14px;
  background: var(--surface-2);
  border: 1px solid var(--border);
  border-radius: 12px;
  color: var(--text);
  font-size: 15px;
  cursor: pointer;
}
.choice:disabled { cursor: default; }
.choice.correct { border-color: var(--accent); background: rgba(60, 224, 122, 0.12); }
.choice.wrong { border-color: var(--danger); background: rgba(224, 90, 90, 0.12); }

.open-input { display: flex; flex-direction: column; gap: 10px; }
.hint {
  font-size: 13px;
  color: var(--warn);
  background: rgba(224, 178, 60, 0.1);
  padding: 8px 12px;
  border-radius: 8px;
}
textarea, input, select {
  width: 100%;
  background: var(--surface-2);
  border: 1px solid var(--border);
  border-radius: 10px;
  color: var(--text);
  padding: 12px;
  font-size: 16px;
  font-family: inherit;
}
textarea { resize: vertical; }

.btn {
  padding: 14px 18px;
  border-radius: 12px;
  border: none;
  font-size: 16px;
  font-weight: 600;
  cursor: pointer;
  color: #07110b;
}
.btn-primary { background: var(--accent); }
.btn-right { background: var(--accent); color: #07110b; }
.btn-wrong { background: var(--surface-2); color: var(--danger); border: 1px solid var(--danger); }
.btn-sm { padding: 6px 12px; font-size: 13px; }

.reveal { margin-top: 14px; display: flex; flex-direction: column; gap: 12px; }
.answer {
  background: var(--surface-2);
  border-left: 3px solid var(--accent);
  padding: 12px;
  border-radius: 8px;
  line-height: 1.5;
}
.grade { font-size: 14px; padding: 8px 12px; border-radius: 8px; }
.grade.ok { background: rgba(60, 224, 122, 0.12); color: var(--accent); }
.grade.warn { background: rgba(224, 178, 60, 0.12); color: var(--warn); }
.judge-row { display: flex; gap: 10px; }
.judge-row .btn { flex: 1; }

.progress { font-size: 13px; color: var(--muted); margin-bottom: 10px; }

.empty, .session-done { text-align: center; padding: 40px 16px; color: var(--muted); }
.session-done h2 { color: var(--text); }

.filter-row { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 14px; }
.chip {
  padding: 8px 14px;
  border-radius: 999px;
  background: var(--surface);
  border: 1px solid var(--border);
  color: var(--muted);
  font-size: 13px;
}
.chip.active { background: var(--accent); color: #07110b; border-color: var(--accent); }

.question-list { list-style: none; padding: 0; margin: 0; }
.question-list li {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 12px;
  padding: 14px;
  margin-bottom: 10px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
}
.q-text { display: flex; flex-direction: column; gap: 4px; }
.q-actions { display: flex; gap: 6px; }

.scenario-list { display: flex; flex-direction: column; gap: 10px; }
.scenario-item {
  text-align: left;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 12px;
  padding: 16px;
  color: var(--text);
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.scenario-item span { color: var(--muted); font-size: 14px; }
.scenario-intro {
  background: var(--surface-2);
  padding: 12px;
  border-radius: 10px;
  font-size: 14px;
  color: var(--text);
}

.stat-hero { text-align: center; padding: 20px; }
.stat-number { font-size: 48px; font-weight: 800; color: var(--accent); }
.stat-label { color: var(--muted); font-size: 14px; }
.boxes { display: grid; grid-template-columns: repeat(6, 1fr); gap: 6px; margin-bottom: 20px; }
.box-cell { background: var(--surface); border: 1px solid var(--border); border-radius: 10px; text-align: center; padding: 10px 4px; }
.box-num { font-size: 20px; font-weight: 700; }
.box-label { font-size: 11px; color: var(--muted); }

.category-stats { list-style: none; padding: 0; }
.category-stats li { display: grid; grid-template-columns: 1fr 2fr 40px; align-items: center; gap: 10px; padding: 8px 0; font-size: 14px; }
.bar { height: 8px; background: var(--surface-2); border-radius: 4px; overflow: hidden; }
.bar span { display: block; height: 100%; background: var(--accent); border-radius: 4px; }
.pct { text-align: right; color: var(--muted); }

.editor-form { display: flex; flex-direction: column; gap: 8px; }
.editor-form label { font-size: 12px; color: var(--muted); margin-top: 4px; }

h2, h3 { font-weight: 700; }
h3 { margin: 24px 0 10px; }
```

- [ ] **Step 3: Build and fix any type errors**

Run: `npm run build`
Expected: success. Fix any TypeScript errors before continuing.

- [ ] **Step 4: Commit**

```bash
git add src/App.tsx src/styles.css
git commit -m "feat: wire app shell, navigation, and styling"
```

---

## Task 14: PWA setup

**Files:**
- Create: `public/icon.svg`
- Modify: `vite.config.ts`

- [ ] **Step 1: Write `public/icon.svg`**

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <rect width="512" height="512" rx="96" fill="#0b1220"/>
  <path d="M60 260 L150 260 L190 180 L235 320 L275 200 L320 260 L452 260"
        fill="none" stroke="#3ce07a" stroke-width="28" stroke-linecap="round" stroke-linejoin="round"/>
</svg>
```

- [ ] **Step 2: Modify `vite.config.ts`** to add the PWA plugin and manifest

```ts
/// <reference types="vitest" />
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["icon.svg"],
      manifest: {
        name: "ACLS Practice",
        short_name: "ACLS",
        description: "Personal ACLS practice quiz",
        theme_color: "#0b1220",
        background_color: "#0b1220",
        display: "standalone",
        start_url: "/",
        icons: [
          {
            src: "icon.svg",
            sizes: "any",
            type: "image/svg+xml",
            purpose: "any",
          },
        ],
      },
    }),
  ],
  test: {
    globals: true,
    environment: "jsdom",
    setupFiles: ["./src/test-setup.ts"],
  },
});
```

- [ ] **Step 3: Build and confirm the service worker is generated**

Run: `npm run build`
Expected: `dist/` contains `sw.js`, `manifest.webmanifest`, and `icon.svg`.

- [ ] **Step 4: Commit**

```bash
git add public/icon.svg vite.config.ts
git commit -m "feat: add PWA manifest and service worker"
```

---

## Task 15: Full test run and verification

- [ ] **Step 1: Run the full test suite**

Run: `npm test`
Expected: all tests pass (grading, SRS, rhythms, QuestionCard).

- [ ] **Step 2: Run the production build**

Run: `npm run build`
Expected: clean build, no type errors.

- [ ] **Step 3: Start the preview server and verify in a browser**

Run: `npm run preview -- --port 4173`
Then open `http://localhost:4173` and verify: home screen shows "Nothing due", each bottom tab renders, a study session runs (MC → fill → open), scenarios play, editor adds/edits/deletes a question, stats show data.

- [ ] **Step 4: Verify PWA installability**

In Chrome DevTools → Application → Manifest: confirm the manifest loads and no install-blocking errors. Add to home screen (or "Install app") and confirm it launches standalone.

- [ ] **Step 5: Commit any final tweaks**

```bash
git add -A
git commit -m "test: full suite and build verification"
```

---

## Self-review notes

- **Spec coverage:** all 12 spec sections map to tasks (content = Task 7; grading = 3; SRS = 4; ECG = 5; PWA/offline = 14; editor = 12; stats = 12; scenarios = 11; error/empty states = App + StudySession + fallbacks).
- **Type consistency:** `Question`, `Level`, `RhythmId`, `Scenario`, `SrsState`, `StatsRecord` defined once in `src/types.ts` and used consistently; `review()` and `gradeAnswer()` signatures match their call sites; `loadEffectiveQuestions` returns `Question[]` as consumed in `App.tsx`.
- **Known simplification:** atrial fibrillation is drawn with a regular cycle (true AF is irregularly irregular) — the strip is illustrative per spec. Stats `onDone` only tallies the global record; per-category stats can be extended later without schema changes.
