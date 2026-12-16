import { useEffect, useMemo, useState } from "react";
import type { Question, Scenario } from "./types";
import { bankQuestions, scenarios } from "./data/bank";
import { loadEffectiveQuestions } from "./engine/loadQuestions";
import { StudySession } from "./components/StudySession";
import { ScenarioPlayer } from "./components/ScenarioPlayer";
import { Editor } from "./components/Editor";
import { Stats } from "./components/Stats";
import { Browse } from "./components/Browse";

type Screen = "study" | "browse" | "scenarios" | "stats" | "editor";

const TABS: { id: Screen; label: string; icon: string }[] = [
  { id: "study", label: "Study", icon: "▤" },
  { id: "browse", label: "Browse", icon: "☰" },
  { id: "scenarios", label: "Scenarios", icon: "⚡" },
  { id: "stats", label: "Stats", icon: "◔" },
  { id: "editor", label: "Editor", icon: "✎" },
];

export default function App() {
  const [screen, setScreen] = useState<Screen>("study");
  const [questions, setQuestions] = useState<Question[]>([]);
  const [sessionKey, setSessionKey] = useState(0);
  const [studyScope, setStudyScope] = useState<Question[] | null>(null);
  const [testMode, setTestMode] = useState(false);
  const [activeScenario, setActiveScenario] = useState<Scenario | null>(null);

  async function refreshQuestions() {
    setQuestions(await loadEffectiveQuestions(bankQuestions));
  }

  useEffect(() => {
    refreshQuestions();
  }, []);

  const studyQuestions = useMemo(() => studyScope ?? questions, [questions, studyScope]);

  function resetStudy() {
    setSessionKey((k) => k + 1);
    setStudyScope(null);
    setTestMode(false);
  }

  return (
    <div className="app">
      <header className="topbar">
        <h1>ACLS Practice</h1>
      </header>

      <main className="content">
        {screen === "study" && (
          <StudySession key={sessionKey} questions={studyQuestions} testMode={testMode} onDone={resetStudy} />
        )}
        {screen === "browse" && (
          <Browse
            questions={questions}
            onStudy={(qs, tm) => {
              setStudyScope(qs);
              setTestMode(tm);
              setScreen("study");
            }}
          />
        )}
        {screen === "scenarios" && (
          activeScenario ? (
            <ScenarioPlayer scenario={activeScenario} onDone={() => setActiveScenario(null)} />
          ) : (
            <div className="scenario-list">
              <h2>Megacode scenarios</h2>
              {scenarios.map((s) => (
                <button key={s.id} className="scenario-item" onClick={() => setActiveScenario(s)}>
                  <strong>{s.title}</strong>
                  <span>{s.intro}</span>
                </button>
              ))}
            </div>
          )
        )}
        {screen === "stats" && <Stats questions={questions} />}
        {screen === "editor" && <Editor onChanged={refreshQuestions} />}
      </main>

      <nav className="bottom-nav">
        {TABS.map((t) => (
          <button key={t.id} className={screen === t.id ? "active" : ""} onClick={() => setScreen(t.id)}>
            <span className="nav-icon">{t.icon}</span>
            <span className="nav-label">{t.label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}
