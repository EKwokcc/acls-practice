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

function qrs(amp: number, w: number): string {
  return `l0,3 l${w * 0.25},${-amp - 4} l${w * 0.25},${amp + 2} l${w * 0.25},${-amp + 2} l${w * 0.25},0`;
}

function bump(amp: number, w: number): string {
  return `q${w * 0.5},${-amp} ${w},0`;
}

interface BeatSpec {
  cycleWidth: number;
  pr: number;
  qrsAmp: number;
  qrsWidth: number;
  tAmp: number;
  flat?: boolean;
}

function beatPath(spec: BeatSpec): string {
  const { cycleWidth: cw, pr, qrsAmp, qrsWidth, tAmp } = spec;
  if (spec.flat) return `M0,${B}l${cw},0`;
  const pw = cw * 0.12;
  const qx = pr;
  const tx = qx + qrsWidth + cw * 0.18;
  const tw = cw * 0.28;
  let d = `M0,${B}`;
  d += bump(8, pw);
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
