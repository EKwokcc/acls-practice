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
  choices?: string[];
  hint?: string;
  blank?: string;
  ecg?: RhythmId;
  source: "bundled" | "user";
}

export interface ScenarioStep {
  prompt: string;
  answer: string;
  keywords: string[];
  choices?: string[];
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
  id: string;
  correct: number;
  incorrect: number;
}

export interface Settings {
  id: string;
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
