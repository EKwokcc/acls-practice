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
