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
