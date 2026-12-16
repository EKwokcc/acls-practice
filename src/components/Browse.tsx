import { useState } from "react";
import type { Question } from "../types";
import { CATEGORY_LABELS, type Category } from "../types";

export function Browse({ questions, onStart }: { questions: Question[]; onStart: (q: Question) => void }) {
  const [cat, setCat] = useState<Category | "all">("all");
  const cats = Object.keys(CATEGORY_LABELS) as Category[];
  const filtered = cat === "all" ? questions : questions.filter((q) => q.category === cat);

  return (
    <div className="browse">
      <div className="filter-row">
        <button className={`chip ${cat === "all" ? "active" : ""}`} onClick={() => setCat("all")}>All</button>
        {cats.map((c) => (
          <button key={c} className={`chip ${cat === c ? "active" : ""}`} onClick={() => setCat(c)}>
            {CATEGORY_LABELS[c]}
          </button>
        ))}
      </div>
      <ul className="question-list">
        {filtered.map((q) => (
          <li key={q.id} onClick={() => onStart(q)}>
            <div className="q-text">
              <strong>{q.prompt}</strong>
              <span className="tag">{CATEGORY_LABELS[q.category]}</span>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
