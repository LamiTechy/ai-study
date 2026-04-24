"use client";

import { useState } from "react";
import { QuizQuestion } from "@/lib/supabase";

interface Props {
  questions: QuizQuestion[];
  userId?: string;
  sessionId?: string;
}

type AnswerState = Record<number, { selected: string; correct: boolean }>;

export function QuizComponent({ questions, userId, sessionId }: Props) {
  const [answers, setAnswers] = useState<AnswerState>({});
  const [showResults, setShowResults] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submissionStatus, setSubmissionStatus] = useState<"success" | "error" | null>(null);

  const allAnswered = Object.keys(answers).length === questions.length;
  const score = Object.values(answers).filter((a) => a.correct).length;
  const pct = Math.round((score / questions.length) * 100);

  function handleSelect(qi: number, option: string) {
    if (answers[qi]) return; // locked after first pick
    const correct = option === questions[qi].answer;
    setAnswers((prev) => ({ ...prev, [qi]: { selected: option, correct } }));
  }

  async function handleShowResults() {
    setShowResults(true);
    
    // Submit quiz score if user and session are provided
    if (userId && sessionId) {
      setSubmitting(true);
      try {
        const res = await fetch("/api/submit-quiz", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            userId,
            sessionId,
            questions,
            answers: Object.fromEntries(
              Object.entries(answers).map(([k, v]) => [k, v.selected])
            ),
          }),
        });
        
        if (res.ok) {
          setSubmissionStatus("success");
          setTimeout(() => setSubmissionStatus(null), 3000);
        } else {
          setSubmissionStatus("error");
        }
      } catch (err) {
        console.error("Failed to submit quiz:", err);
        setSubmissionStatus("error");
      } finally {
        setSubmitting(false);
      }
    }
  }

  function handleReset() {
    setAnswers({});
    setShowResults(false);
    setSubmissionStatus(null);
  }

  if (showResults) {
    return (
      <div className="space-y-5">
        {submissionStatus === "success" && (
          <div className="bg-[#0F2A1A] border border-[#22C55E] rounded-xl px-4 py-3 flex items-start gap-3">
            <CheckBadge />
            <p className="text-[#22C55E] text-sm font-medium">Quiz score saved! 📊</p>
          </div>
        )}
        {submissionStatus === "error" && (
          <div className="bg-[#2A0A0A] border border-red-500 rounded-xl px-4 py-3 flex items-start gap-3">
            <XBadge />
            <p className="text-red-400 text-sm font-medium">Failed to save score. Try again.</p>
          </div>
        )}
        
        <div className={`rounded-2xl p-6 text-center ${
          pct >= 80
            ? "bg-[#0F2A1A] border border-[#22C55E]/30"
            : pct >= 50
            ? "bg-[#1C1A0A] border border-yellow-500/30"
            : "bg-[#1E0A0A] border border-red-500/30"
        }`}>
          <div className={`text-5xl font-bold mb-2 ${
            pct >= 80 ? "text-[#22C55E]" : pct >= 50 ? "text-yellow-400" : "text-red-400"
          }`}>
            {pct}%
          </div>
          <p className="text-white font-semibold text-lg">{score} / {questions.length} correct</p>
          <p className={`text-sm mt-1 ${pct >= 80 ? "text-[#86EFAC]" : pct >= 50 ? "text-yellow-300" : "text-red-300"}`}>
            {pct >= 80 ? "Excellent work!" : pct >= 50 ? "Good effort — keep studying!" : "Keep practising — you've got this!"}
          </p>
          <button
            onClick={handleReset}
            className="mt-4 px-5 py-2 bg-[#1E293B] hover:bg-[#273344] text-[#94A3B8] text-sm rounded-xl transition-colors"
          >
            Try again
          </button>
        </div>

        {/* Review */}
        <div className="space-y-4">
          <h3 className="text-[#64748B] text-xs font-medium uppercase tracking-wider">Review Answers</h3>
          {questions.map((q, qi) => (
            <ReviewCard key={qi} question={q} index={qi} answer={answers[qi]} />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {questions.map((q, qi) => (
        <QuestionCard
          key={qi}
          question={q}
          index={qi}
          answer={answers[qi]}
          onSelect={(opt) => handleSelect(qi, opt)}
        />
      ))}

      {allAnswered && (
        <button
          onClick={handleShowResults}
          disabled={submitting}
          className="w-full py-3 bg-gradient-to-r from-[#22C55E] to-[#16A34A] hover:from-[#16A34A] hover:to-[#15803D] text-white font-semibold rounded-xl transition-all shadow-lg shadow-[#22C55E]/20 mt-2 disabled:opacity-50"
        >
          {submitting ? "Saving..." : "See Results →"}
        </button>
      )}
    </div>
  );
}

function QuestionCard({ question, index, answer, onSelect }: {
  question: QuizQuestion;
  index: number;
  answer?: { selected: string; correct: boolean };
  onSelect: (opt: string) => void;
}) {
  return (
    <div className="bg-[#111827] border border-[#1E293B] rounded-2xl p-5">
      <div className="flex gap-3 mb-4">
        <span className="flex-shrink-0 w-6 h-6 rounded-lg bg-[#1E293B] text-[#64748B] text-xs font-semibold flex items-center justify-center">
          {index + 1}
        </span>
        <p className="text-[#CBD5E1] text-sm leading-relaxed font-medium">{question.question}</p>
      </div>

      <div className="space-y-2 ml-9">
        {question.options.map((opt) => {
          const isSelected = answer?.selected === opt;
          const isCorrect = opt === question.answer;
          const revealed = !!answer;

          let optClass = "border-[#1E293B] text-[#94A3B8] hover:border-[#334155] hover:bg-[#1A2332] cursor-pointer";
          if (revealed) {
            if (isCorrect) {
              optClass = "border-[#22C55E]/50 bg-[#0F2A1A] text-[#22C55E]";
            } else if (isSelected && !isCorrect) {
              optClass = "border-red-500/50 bg-[#2A0F0F] text-red-400";
            } else {
              optClass = "border-[#1E293B] text-[#475569] opacity-60";
            }
          }

          return (
            <button
              key={opt}
              onClick={() => onSelect(opt)}
              disabled={revealed}
              className={`w-full text-left px-4 py-2.5 rounded-xl border text-sm transition-all flex items-center justify-between gap-3 ${optClass}`}
            >
              <span>{opt}</span>
              {revealed && isCorrect && <CheckBadge />}
              {revealed && isSelected && !isCorrect && <XBadge />}
            </button>
          );
        })}
      </div>

      {answer && !answer.correct && (
        <div className="ml-9 mt-3 flex items-start gap-2 bg-[#1C1A0A] border border-yellow-500/20 rounded-xl px-4 py-3">
          <LightbulbIcon />
          <p className="text-yellow-200/80 text-xs leading-relaxed">{question.explanation}</p>
        </div>
      )}
    </div>
  );
}

function ReviewCard({ question, index, answer }: {
  question: QuizQuestion;
  index: number;
  answer?: { selected: string; correct: boolean };
}) {
  if (!answer) return null;
  return (
    <div className={`rounded-2xl border p-4 ${answer.correct ? "bg-[#0A1F0F] border-[#22C55E]/25" : "bg-[#1E0A0A] border-red-500/25"}`}>
      <p className="text-[#CBD5E1] text-sm font-medium mb-2">
        <span className="text-[#475569] mr-2">Q{index + 1}.</span>
        {question.question}
      </p>
      <div className="flex flex-col gap-1 text-xs">
        {!answer.correct && (
          <p className="text-red-400">Your answer: <span className="font-medium">{answer.selected}</span></p>
        )}
        <p className={answer.correct ? "text-[#22C55E]" : "text-[#22C55E]"}>
          Correct: <span className="font-medium">{question.answer}</span>
        </p>
        <p className="text-[#64748B] mt-1">{question.explanation}</p>
      </div>
    </div>
  );
}

const CheckBadge = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="flex-shrink-0">
    <circle cx="12" cy="12" r="10"/><polyline points="9 12 11 14 15 10"/>
  </svg>
);
const XBadge = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="flex-shrink-0">
    <circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/>
  </svg>
);
const LightbulbIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#EAB308" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="flex-shrink-0 mt-0.5">
    <line x1="9" y1="18" x2="15" y2="18"/><line x1="10" y1="22" x2="14" y2="22"/>
    <path d="M15.09 14c.18-.98.65-1.74 1.41-2.5A4.65 4.65 0 0 0 18 8 6 6 0 0 0 6 8c0 1 .23 2.23 1.5 3.5A4.61 4.61 0 0 1 8.91 14"/>
  </svg>
);
