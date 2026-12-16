import { useEffect, useRef, useState } from "react";
import type { Level, Question } from "../types";
import { db } from "../db/db";
import { initialSrsState, isDue, levelForBox, review } from "../engine/srs";
import { QuestionCard } from "./QuestionCard";
import { shuffledIndices } from "../utils/shuffle";

interface QueueItem {
  question: Question;
  level: Level;
}

export function StudySession({
  questions,
  testMode = false,
  onDone,
}: {
  questions: Question[];
  testMode?: boolean;
  onDone: (result: { correct: number; incorrect: number }) => void;
}) {
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [index, setIndex] = useState(0);
  const [counts, setCounts] = useState({ correct: 0, incorrect: 0 });
  const [loading, setLoading] = useState(true);
  const requeued = useRef(new Set<string>());

  useEffect(() => {
    async function build() {
      const rows = await Promise.all(
        questions.map(async (q) => {
          const s = (await db.srs.get(q.id)) ?? initialSrsState(q.id);
          return { q, s };
        })
      );
      let sample;
      if (testMode) {
        const idx = shuffledIndices(rows.length);
        sample = idx.map((i) => rows[i]);
      } else {
        const dueNow = rows.filter(({ s }) => isDue(s));
        sample = dueNow.length > 0 ? dueNow : rows;
      }
      setQueue(sample.map(({ q, s }) => ({ question: q, level: levelForBox(s.box) })));
      setIndex(0);
      setCounts({ correct: 0, incorrect: 0 });
      setLoading(false);
    }
    build();
  }, [questions, testMode]);

  async function bumpStat(id: string, correct: boolean) {
    const s = (await db.stats.get(id)) ?? { id, correct: 0, incorrect: 0 };
    await db.stats.put({
      id,
      correct: s.correct + (correct ? 1 : 0),
      incorrect: s.incorrect + (correct ? 0 : 1),
    });
  }

  if (loading) return <div className="empty">Loading…</div>;
  if (queue.length === 0) return <div className="empty">No questions to study yet.</div>;

  const current = queue[index];
  if (!current) {
    return (
      <div className="session-done">
        <h2>Session complete</h2>
        <p>Correct: {counts.correct} · Missed: {counts.incorrect}</p>
        <button className="btn btn-primary" onClick={() => onDone(counts)}>Back to study</button>
      </div>
    );
  }

  async function handleAnswered(knew: boolean) {
    const prev = (await db.srs.get(current.question.id)) ?? initialSrsState(current.question.id);
    await db.srs.put(review(prev, knew));
    await bumpStat("global", knew);
    await bumpStat(`cat:${current.question.category}`, knew);
    setCounts((c) => ({
      correct: c.correct + (knew ? 1 : 0),
      incorrect: c.incorrect + (knew ? 0 : 1),
    }));
    if (!knew && !requeued.current.has(current.question.id)) {
      requeued.current.add(current.question.id);
      setQueue((q) => [...q, { question: current.question, level: "mc" }]);
    }
    setIndex((i) => i + 1);
  }

  return (
    <div className="study">
      <div className="progress">Card {index + 1} / {queue.length}</div>
      <QuestionCard key={index} question={current.question} level={current.level} onAnswered={handleAnswered} />
    </div>
  );
}
