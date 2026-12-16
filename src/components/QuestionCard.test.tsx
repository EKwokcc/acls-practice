import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { QuestionCard } from "./QuestionCard";
import type { Question } from "../types";

const q: Question = {
  id: "q1",
  category: "drugs",
  topic: "Epinephrine",
  prompt: "Epinephrine dose in arrest?",
  answer: "1 mg every 3-5 minutes",
  keywords: ["1 mg", "3", "5"],
  choices: ["1 mg every 3-5 min", "0.5 mg", "3 mg once", "10 mg"],
  hint: "1 mg",
  source: "bundled",
};

describe("QuestionCard", () => {
  it("renders MC choices", () => {
    render(<QuestionCard question={q} level="mc" onAnswered={() => {}} />);
    expect(screen.getByText("1 mg every 3-5 min")).toBeInTheDocument();
  });
  it("reveals answer and self-judgment after typing an open answer", () => {
    const onAnswered = vi.fn();
    render(<QuestionCard question={q} level="open" onAnswered={onAnswered} />);
    fireEvent.change(screen.getByPlaceholderText("Type your answer"), {
      target: { value: "1 mg" },
    });
    fireEvent.click(screen.getByText("Check answer"));
    expect(screen.getByText(/Answer:/)).toBeInTheDocument();
    fireEvent.click(screen.getByText("I knew it"));
    expect(onAnswered).toHaveBeenCalledWith(true);
  });
});
