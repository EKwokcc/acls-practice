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
