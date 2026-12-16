import { useState } from "react";
import type { Level, Question } from "../types";
import { gradeAnswer, type GradeResult } from "../engine/grading";
import { EcgStrip } from "../ecg/EcgStrip";
import { AnswerReveal } from "./AnswerReveal";
import { shuffledIndices } from "../utils/shuffle";

function fillPrompt(q: Question): string {
  if (q.blank) return q.prompt.replace(q.blank, "______");
  return q.prompt;
}

export function QuestionCard({ question, level, onAnswered }: {
  question: Question;
  level: Level;
  onAnswered: (knew: boolean) => void;
}) {
  const [text, setText] = useState("");
  const [grade, setGrade] = useState<GradeResult | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [selected, setSelected] = useState<number | null>(null);
  const [order] = useState<number[]>(() =>
    question.choices ? shuffledIndices(question.choices.length) : []
  );

  const prompt = level === "fill" ? fillPrompt(question) : question.prompt;

  function choose(i: number) {
    setSelected(i);
    setRevealed(true);
  }

  function submit() {
    setGrade(gradeAnswer(text, question.keywords));
    setRevealed(true);
  }

  return (
    <div className="card">
      <div className="card-meta">
        <span className="tag">{question.category}</span>
        <span className="level-tag">{level.toUpperCase()}</span>
      </div>
      {question.ecg && <EcgStrip rhythm={question.ecg} />}
      <p className="prompt">{prompt}</p>

      {level === "mc" && question.choices && (
        <div className="choices">
          {order.map((origIndex) => {
            const c = question.choices![origIndex];
            const isCorrect = origIndex === 0;
            const isPicked = selected === origIndex;
            let cls = "choice";
            if (revealed) {
              if (isCorrect) cls += " correct";
              else if (isPicked) cls += " wrong";
            }
            return (
              <button key={origIndex} className={cls} onClick={() => choose(origIndex)} disabled={revealed}>
                {c}
              </button>
            );
          })}
        </div>
      )}

      {level !== "mc" && (
        <div className="open-input">
          {level === "fill" && question.hint && (
            <div className="hint">Hint: {question.hint}</div>
          )}
          <textarea value={text} onChange={(e) => setText(e.target.value)} placeholder="Type your answer" rows={3} />
          {!revealed && (
            <button className="btn btn-primary" onClick={submit} disabled={!text.trim()}>
              Check answer
            </button>
          )}
        </div>
      )}

      {revealed && (
        <AnswerReveal answer={question.answer} grade={level === "mc" ? null : grade} onJudgment={onAnswered} />
      )}
    </div>
  );
}
