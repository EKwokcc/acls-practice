import { useEffect, useState } from "react";
import type { Question, StatsRecord } from "../types";
import { CATEGORY_LABELS, type Category } from "../types";
import { db } from "../db/db";

export function Stats({ questions }: { questions: Question[] }) {
  const [stats, setStats] = useState<StatsRecord[]>([]);
  const [srsCounts, setSrsCounts] = useState<number[]>([0, 0, 0, 0, 0, 0]);

  useEffect(() => {
    db.stats.toArray().then(setStats);
    db.srs.toArray().then((rows) => {
      const counts = [0, 0, 0, 0, 0, 0];
      for (const r of rows) counts[Math.min(r.box, 5)]++;
      setSrsCounts(counts);
    });
  }, []);

  const global = stats.find((s) => s.id === "global");
  const total = (global?.correct ?? 0) + (global?.incorrect ?? 0);
  const pct = total > 0 ? Math.round(((global?.correct ?? 0) / total) * 100) : 0;

  const byCategory = (Object.keys(CATEGORY_LABELS) as Category[])
    .map((c) => {
      const s = stats.find((x) => x.id === `cat:${c}`);
      const correct = s?.correct ?? 0;
      const incorrect = s?.incorrect ?? 0;
      const n = correct + incorrect;
      const count = questions.filter((q) => q.category === c).length;
      return { c, n, count, pct: n > 0 ? Math.round((correct / n) * 100) : 0 };
    })
    .filter((r) => r.count > 0);

  const boxLabels = ["New", "1d", "3d", "7d", "14d", "30d"];

  return (
    <div className="stats">
      <div className="stat-hero">
        <div className="stat-number">{pct}%</div>
        <div className="stat-label">overall accuracy ({total} reviews)</div>
      </div>

      <h3>Leitner boxes</h3>
      <div className="boxes">
        {srsCounts.map((n, i) => (
          <div className="box-cell" key={i}>
            <div className="box-num">{n}</div>
            <div className="box-label">{boxLabels[i]}</div>
          </div>
        ))}
      </div>

      <h3>By category</h3>
      <ul className="category-stats">
        {byCategory.map((r) => (
          <li key={r.c}>
            <span>{CATEGORY_LABELS[r.c]}</span>
            <span className="bar"><span style={{ width: `${r.pct}%` }} /></span>
            <span className="pct">{r.n > 0 ? `${r.pct}%` : "—"}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
