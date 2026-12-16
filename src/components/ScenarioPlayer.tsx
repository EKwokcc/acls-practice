import { useState } from "react";
import type { Scenario, ScenarioStep } from "../types";
import { gradeAnswer, type GradeResult } from "../engine/grading";
import { EcgStrip } from "../ecg/EcgStrip";
import { shuffledIndices } from "../utils/shuffle";

function StepCard({ step, onNext }: {
  step: ScenarioStep;
  onNext: (correct: boolean) => void;
}) {
  const [text, setText] = useState("");
  const [grade, setGrade] = useState<GradeResult | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [selected, setSelected] = useState<number | null>(null);
  const [order] = useState<number[]>(() =>
    step.choices ? shuffledIndices(step.choices.length) : []
  );

  function submit() {
    setGrade(gradeAnswer(text, step.keywords));
    setRevealed(true);
  }

  return (
    <div className="card">
      {step.ecg && <EcgStrip rhythm={step.ecg} />}
      <p className="prompt">{step.prompt}</p>
      {step.choices ? (
        <div className="choices">
          {order.map((origIndex) => {
            const c = step.choices![origIndex];
            const isCorrect = origIndex === 0;
            const isPicked = selected === origIndex;
            let cls = "choice";
            if (revealed) {
              if (isCorrect) cls += " correct";
              else if (isPicked) cls += " wrong";
            }
            return (
              <button
                key={origIndex}
                className={cls}
                disabled={revealed}
                onClick={() => {
                  setSelected(origIndex);
                  setRevealed(true);
                }}
              >
                {c}
              </button>
            );
          })}
        </div>
      ) : (
        <div className="open-input">
          <textarea value={text} onChange={(e) => setText(e.target.value)} rows={3} placeholder="Type your answer" />
          {!revealed && (
            <button className="btn btn-primary" onClick={submit} disabled={!text.trim()}>
              Check
            </button>
          )}
        </div>
      )}
      {revealed && (
        <div className="reveal">
          <div className="answer"><strong>Answer:</strong> {step.answer}</div>
          {grade && (
            <div className={`grade ${grade.looksCorrect ? "ok" : "warn"}`}>
              {grade.looksCorrect ? "Looks right" : `Missing: ${grade.missing.join(", ")}`}
            </div>
          )}
          <div className="judge-row">
            <button className="btn btn-wrong" onClick={() => onNext(false)}>I missed it</button>
            <button className="btn btn-right" onClick={() => onNext(true)}>I knew it</button>
          </div>
        </div>
      )}
    </div>
  );
}

export function ScenarioPlayer({ scenario, onDone }: {
  scenario: Scenario;
  onDone: (correct: number, total: number) => void;
}) {
  const [stepIndex, setStepIndex] = useState(0);
  const [correct, setCorrect] = useState(0);

  if (stepIndex >= scenario.steps.length) {
    return (
      <div className="session-done">
        <h2>{scenario.title} — complete</h2>
        <p>Score: {correct} / {scenario.steps.length}</p>
        <button className="btn btn-primary" onClick={() => onDone(correct, scenario.steps.length)}>
          Back to scenarios
        </button>
      </div>
    );
  }

  return (
    <div className="scenario">
      {stepIndex === 0 && <p className="scenario-intro">{scenario.intro}</p>}
      <div className="progress">Step {stepIndex + 1} / {scenario.steps.length}</div>
      <StepCard
        key={stepIndex}
        step={scenario.steps[stepIndex]}
        onNext={(knew) => {
          if (knew) setCorrect((c) => c + 1);
          setStepIndex((i) => i + 1);
        }}
      />
    </div>
  );
}
