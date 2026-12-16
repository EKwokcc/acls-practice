import { describe, it, expect } from "vitest";
import { RHYTHM_IDS, buildStripPath, RHYTHM_LABELS } from "./rhythms";
import type { RhythmId } from "../types";

// Minimal SVG path tracer (handles M, l, L, q; tracks the pen position).
function trace(d: string): [number, number][] {
  const pts: [number, number][] = [];
  let x = 0;
  let y = 0;
  const re = /([MlLq])([^MlLq]*)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(d))) {
    const cmd = m[1];
    const nums = (m[2].trim().match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number);
    for (let i = 0; i < nums.length; ) {
      if (cmd === "M" || cmd === "L") {
        x = nums[i];
        y = nums[i + 1];
        i += 2;
      } else if (cmd === "l") {
        x += nums[i];
        y += nums[i + 1];
        i += 2;
      } else if (cmd === "q") {
        x += nums[i + 2];
        y += nums[i + 3];
        i += 4;
      } else {
        i += 2;
      }
      pts.push([x, y]);
    }
  }
  return pts;
}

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

  it("returns to the baseline after a full beat (no ST elevation)", () => {
    const cases: [RhythmId, number][] = [
      ["sinus", 48],
      ["sinus-tach", 32],
      ["svt", 30],
      ["vt", 44],
      ["avb3", 56],
    ];
    for (const [id, cw] of cases) {
      const pts = trace(buildStripPath(id, cw));
      expect(pts[0][1]).toBe(70);
      expect(pts[pts.length - 1][1]).toBe(70);
    }
  });

  it("keeps every rhythm within the viewBox (0..130)", () => {
    for (const id of RHYTHM_IDS) {
      for (const [, y] of trace(buildStripPath(id, 600))) {
        expect(y).toBeGreaterThanOrEqual(0);
        expect(y).toBeLessThanOrEqual(130);
      }
    }
  });

  it("tiles VF without jumping backward (relative coords)", () => {
    const pts = trace(buildStripPath("vf", 96));
    for (let i = 1; i < pts.length; i++) {
      expect(pts[i][0]).toBeGreaterThanOrEqual(pts[i - 1][0] - 1e-6);
    }
  });
});
