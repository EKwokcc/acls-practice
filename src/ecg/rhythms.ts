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

// QRS complex (relative): Q down, R up, S down past baseline, return to baseline.
function qrs(amp: number, w: number): string {
  const q = 4;
  const s = 6;
  return `l0,${q} l${w * 0.25},${-(amp + q)} l${w * 0.25},${amp + s} l${w * 0.25},${-s} l${w * 0.25},0`;
}

// Rounded upward bump (relative). Nets to zero vertical displacement.
function bump(amp: number, w: number): string {
  return `q${w * 0.5},${-amp} ${w},0`;
}

// Absolute-positioned P wave (starts a new subpath at x, baseline).
function pAt(x: number, amp: number, w: number): string {
  return `M${x},${B} q${w * 0.5},${-amp} ${w},0`;
}

// Absolute-positioned QRS (starts a new subpath at x, baseline).
function qrsAt(x: number, amp: number, w: number): string {
  const q = 4;
  const s = 6;
  return `M${x},${B} l0,${q} l${w * 0.25},${-(amp + q)} l${w * 0.25},${amp + s} l${w * 0.25},${-s} l${w * 0.25},0`;
}

interface BeatSpec {
  cycleWidth: number;
  pr: number;
  qrsAmp: number;
  qrsWidth: number;
  tAmp: number;
  pAmp: number;
  flat?: boolean;
}

function beatPath(spec: BeatSpec): string {
  const { cycleWidth: cw, pr, qrsAmp, qrsWidth, tAmp, pAmp } = spec;
  if (spec.flat) return `M0,${B}l${cw},0`;
  const pw = Math.min(cw * 0.12, pr * 0.5);
  const qx = pr;
  const tx = qx + qrsWidth + cw * 0.18;
  const tw = cw * 0.28;
  let d = `M0,${B}`;
  d += bump(pAmp, pw);
  d += `l${pr - pw},0`;
  d += qrs(qrsAmp, qrsWidth);
  d += `l${tx - qx - qrsWidth},0`;
  d += bump(tAmp, tw);
  d += `l${cw - tx - tw},0`;
  return d;
}

function sawtoothPath(cw: number): string {
  const teeth = 5;
  const tw = (cw * 0.5) / teeth;
  let d = `M0,${B}`;
  for (let i = 0; i < teeth; i++) d += `l${tw * 0.5},-6 l${tw * 0.5},6`;
  d += `l${cw * 0.08},0`;
  d += qrs(40, cw * 0.12);
  d += `l${cw - cw * 0.7},0`;
  return d;
}

function chaoticPath(cw: number): string {
  const n = 40;
  const dx = cw / n;
  let d = `M0,${B}`;
  let prevY = 0;
  for (let i = 1; i <= n; i++) {
    const y = Math.sin(i * 12.9898) * 22 + Math.sin(i * 4.1) * 8;
    d += `l${dx.toFixed(2)},${(y - prevY).toFixed(2)}`;
    prevY = y;
  }
  return d;
}

// Atrial fibrillation: coarse fibrillatory baseline (no P waves) and
// QRS complexes at irregularly irregular intervals.
function afibPath(width: number): string {
  let d = `M0,${B}`;
  let x = 0;
  let i = 0;
  while (x < width) {
    const a = 1.5 + ((i * 7) % 4);
    d += `l3,${-a} l3,${a}`;
    x += 6;
    i++;
  }
  let qx = 40;
  let seed = 7;
  while (qx < width) {
    d += qrsAt(qx, 40, 6);
    seed = (seed * 37 + 13) % 100;
    qx += 30 + (seed % 40);
  }
  return d;
}

// Second-degree AV block: regular P waves with an intermittently dropped QRS
// (every third P is not followed by a QRS).
function avb2Path(width: number): string {
  let d = `M0,${B} l${width},0`;
  const pp = 32;
  let beat = 0;
  for (let x = 0; x < width; x += pp) {
    d += pAt(x, 8, 6);
    const drop = beat % 3 === 2;
    if (!drop) d += qrsAt(x + 8, 42, 6);
    beat++;
  }
  return d;
}

// Third-degree AV block: P waves and (wide escape) QRS march independently.
function avb3Path(width: number): string {
  let d = `M0,${B} l${width},0`;
  for (let x = 0; x < width; x += 24) d += pAt(x, 8, 5);
  for (let x = 0; x < width; x += 44) d += qrsAt(x, 44, 10);
  return d;
}

export function buildStripPath(rhythm: RhythmId, width: number): string {
  if (rhythm === "afib") return afibPath(width);
  if (rhythm === "avb2") return avb2Path(width);
  if (rhythm === "avb3") return avb3Path(width);

  let spec: BeatSpec;
  switch (rhythm) {
    case "sinus": spec = { cycleWidth: 48, pr: 16, qrsAmp: 42, qrsWidth: 6, tAmp: 16, pAmp: 8 }; break;
    case "sinus-brady": spec = { cycleWidth: 80, pr: 22, qrsAmp: 42, qrsWidth: 6, tAmp: 16, pAmp: 8 }; break;
    case "sinus-tach": spec = { cycleWidth: 32, pr: 10, qrsAmp: 42, qrsWidth: 5, tAmp: 14, pAmp: 8 }; break;
    case "svt": spec = { cycleWidth: 30, pr: 2, qrsAmp: 40, qrsWidth: 4, tAmp: 8, pAmp: 0 }; break;
    case "vt": spec = { cycleWidth: 44, pr: 4, qrsAmp: 60, qrsWidth: 16, tAmp: 0, pAmp: 0 }; break;
    case "pea": spec = { cycleWidth: 60, pr: 18, qrsAmp: 44, qrsWidth: 10, tAmp: 12, pAmp: 8 }; break;
    case "avb1": spec = { cycleWidth: 48, pr: 34, qrsAmp: 42, qrsWidth: 6, tAmp: 16, pAmp: 8 }; break;
    default: spec = { cycleWidth: 48, pr: 16, qrsAmp: 42, qrsWidth: 6, tAmp: 16, pAmp: 8 };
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
