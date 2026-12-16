import { describe, it, expect } from "vitest";
import { initialSrsState, review, isDue, INTERVALS_DAYS, levelForBox } from "./srs";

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

describe("levelForBox", () => {
  it("maps boxes to levels", () => {
    expect(levelForBox(0)).toBe("mc");
    expect(levelForBox(1)).toBe("fill");
    expect(levelForBox(2)).toBe("fill");
    expect(levelForBox(3)).toBe("open");
    expect(levelForBox(5)).toBe("open");
  });
});
