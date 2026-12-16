import type { Level, SrsState } from "../types";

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

export function levelForBox(box: number): Level {
  if (box <= 0) return "mc";
  if (box <= 2) return "fill";
  return "open";
}
