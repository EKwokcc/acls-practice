import type { GradeResult } from "../engine/grading";

export function AnswerReveal({ answer, grade, onJudgment }: {
  answer: string;
  grade: GradeResult | null;
  onJudgment: (knew: boolean) => void;
}) {
  return (
    <div className="reveal">
      <div className="answer">
        <strong>Answer:</strong> {answer}
      </div>
      {grade && (
        <div className={`grade ${grade.looksCorrect ? "ok" : "warn"}`}>
          {grade.looksCorrect ? "Looks right" : `Missing: ${grade.missing.join(", ")}`}
        </div>
      )}
      <div className="judge-row">
        <button className="btn btn-wrong" onClick={() => onJudgment(false)}>
          I missed it
        </button>
        <button className="btn btn-right" onClick={() => onJudgment(true)}>
          I knew it
        </button>
      </div>
    </div>
  );
}
