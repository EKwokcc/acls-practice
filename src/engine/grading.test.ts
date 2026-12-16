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
    expect(expandAbbreviations("epi 1 mg")).toBe("epinephrine 1 milligram");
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
