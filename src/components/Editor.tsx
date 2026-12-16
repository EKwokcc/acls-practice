import { useEffect, useState } from "react";
import type { Category, Question } from "../types";
import { CATEGORY_LABELS } from "../types";
import { db } from "../db/db";

const CATEGORIES = Object.keys(CATEGORY_LABELS) as Category[];

function blankQuestion(): Question {
  return {
    id: `user-${Date.now()}`,
    category: "drugs",
    topic: "",
    prompt: "",
    answer: "",
    keywords: [],
    choices: ["", "", "", ""],
    hint: "",
    source: "user",
  };
}

export function Editor({ onChanged }: { onChanged: () => void }) {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [editing, setEditing] = useState<Question | null>(null);

  useEffect(() => {
    db.userQuestions.toArray().then(setQuestions);
  }, []);

  async function save() {
    if (!editing) return;
    await db.userQuestions.put(editing);
    setEditing(null);
    setQuestions(await db.userQuestions.toArray());
    onChanged();
  }

  async function remove(id: string) {
    await db.userQuestions.delete(id);
    setQuestions(await db.userQuestions.toArray());
    onChanged();
  }

  function update(field: keyof Question, value: unknown) {
    if (!editing) return;
    setEditing({ ...editing, [field]: value } as Question);
  }

  return (
    <div className="editor">
      <button className="btn btn-primary" onClick={() => setEditing(blankQuestion())}>
        + New question
      </button>

      {editing && (
        <div className="editor-form card">
          <label>Category</label>
          <select value={editing.category} onChange={(e) => update("category", e.target.value as Category)}>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>{CATEGORY_LABELS[c]}</option>
            ))}
          </select>
          <label>Topic</label>
          <input value={editing.topic} onChange={(e) => update("topic", e.target.value)} />
          <label>Prompt</label>
          <textarea value={editing.prompt} onChange={(e) => update("prompt", e.target.value)} rows={2} />
          <label>Answer (canonical)</label>
          <textarea value={editing.answer} onChange={(e) => update("answer", e.target.value)} rows={2} />
          <label>Keywords (comma-separated)</label>
          <input
            value={editing.keywords.join(", ")}
            onChange={(e) => update("keywords", e.target.value.split(",").map((s) => s.trim()).filter(Boolean))}
          />
          <label>Hint (optional)</label>
          <input value={editing.hint ?? ""} onChange={(e) => update("hint", e.target.value)} />
          <label>Choices (correct first, separated by | )</label>
          <input
            value={(editing.choices ?? []).join(" | ")}
            onChange={(e) => update("choices", e.target.value.split("|").map((s) => s.trim()).filter(Boolean))}
          />
          <div className="judge-row">
            <button className="btn btn-wrong" onClick={() => setEditing(null)}>Cancel</button>
            <button className="btn btn-right" onClick={save}>Save</button>
          </div>
        </div>
      )}

      <ul className="question-list">
        {questions.map((q) => (
          <li key={q.id}>
            <div className="q-text">
              <strong>{q.prompt || "(untitled)"}</strong>
              <span className="tag">{CATEGORY_LABELS[q.category]}</span>
            </div>
            <div className="q-actions">
              <button className="btn btn-sm" onClick={() => setEditing(q)}>Edit</button>
              <button className="btn btn-sm btn-wrong" onClick={() => remove(q.id)}>Delete</button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
