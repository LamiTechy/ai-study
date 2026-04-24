"use client";

import { useState } from "react";
import { Flashcard } from "@/lib/supabase";

interface Props {
  flashcards: Flashcard[];
}

export function FlashcardDeck({ flashcards }: Props) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [completed, setCompleted] = useState<Set<number>>(new Set());

  const card = flashcards[currentIndex];
  const total = flashcards.length;

  function goNext() {
    if (currentIndex < total - 1) {
      setFlipped(false);
      setTimeout(() => setCurrentIndex((i) => i + 1), 150);
    }
  }

  function goPrev() {
    if (currentIndex > 0) {
      setFlipped(false);
      setTimeout(() => setCurrentIndex((i) => i - 1), 150);
    }
  }

  function markKnown() {
    setCompleted((prev) => new Set([...prev, currentIndex]));
    goNext();
  }

  function reset() {
    setCurrentIndex(0);
    setFlipped(false);
    setCompleted(new Set());
  }

  if (!card) return null;

  const isKnown = completed.has(currentIndex);
  const progress = Math.round((completed.size / total) * 100);

  return (
    <div className="space-y-5">
      {/* Progress bar */}
      <div>
        <div className="flex justify-between text-xs text-[#64748B] mb-2">
          <span>{completed.size} of {total} known</span>
          <span>{progress}%</span>
        </div>
        <div className="h-1.5 bg-[#1E293B] rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-[#22C55E] to-[#16A34A] rounded-full transition-all duration-500"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      {/* Card */}
      <div
        className="relative w-full cursor-pointer select-none"
        style={{ perspective: "1000px" }}
        onClick={() => setFlipped((f) => !f)}
      >
        <div
          className="relative w-full transition-transform duration-500"
          style={{
            transformStyle: "preserve-3d",
            transform: flipped ? "rotateY(180deg)" : "rotateY(0deg)",
            minHeight: "220px",
          }}
        >
          {/* Front */}
          <div
            className="absolute inset-0 bg-[#111827] border border-[#1E293B] rounded-2xl p-6 flex flex-col items-center justify-center"
            style={{ backfaceVisibility: "hidden" }}
          >
            <div className={`mb-3 px-2.5 py-1 rounded-full text-xs font-medium ${isKnown ? "bg-[#0F2A1A] text-[#22C55E] border border-[#22C55E]/30" : "bg-[#1E293B] text-[#64748B]"}`}>
              {isKnown ? "✓ Known" : "Term"}
            </div>
            <p className="text-white text-xl font-semibold text-center">{card.term}</p>
            <p className="text-[#475569] text-xs mt-4">Click to reveal definition</p>
          </div>

          {/* Back */}
          <div
            className="absolute inset-0 bg-gradient-to-br from-[#0F2A1A] to-[#0D1F3C] border border-[#22C55E]/30 rounded-2xl p-6 flex flex-col items-center justify-center"
            style={{ backfaceVisibility: "hidden", transform: "rotateY(180deg)" }}
          >
            <div className="mb-3 px-2.5 py-1 rounded-full text-xs font-medium bg-[#22C55E]/20 text-[#22C55E] border border-[#22C55E]/30">
              Definition
            </div>
            <p className="text-[#CBD5E1] text-base text-center leading-relaxed">{card.definition}</p>
            <p className="text-[#475569] text-xs mt-4">Click to flip back</p>
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="flex items-center justify-between gap-3">
        <button
          onClick={goPrev}
          disabled={currentIndex === 0}
          className="flex items-center gap-1.5 px-4 py-2.5 bg-[#111827] border border-[#1E293B] hover:border-[#334155] text-[#94A3B8] text-sm rounded-xl disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
        >
          <ChevronLeft /> Prev
        </button>

        <div className="flex items-center gap-2">
          <span className="text-[#64748B] text-sm">{currentIndex + 1} / {total}</span>
        </div>

        {flipped && !isKnown ? (
          <button
            onClick={markKnown}
            className="flex items-center gap-1.5 px-4 py-2.5 bg-[#0F2A1A] border border-[#22C55E]/40 hover:border-[#22C55E]/70 text-[#22C55E] text-sm font-medium rounded-xl transition-colors"
          >
            Got it <CheckIcon />
          </button>
        ) : (
          <button
            onClick={goNext}
            disabled={currentIndex === total - 1}
            className="flex items-center gap-1.5 px-4 py-2.5 bg-[#111827] border border-[#1E293B] hover:border-[#334155] text-[#94A3B8] text-sm rounded-xl disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
          >
            Next <ChevronRight />
          </button>
        )}
      </div>

      {/* All done */}
      {completed.size === total && (
        <div className="bg-[#0F2A1A] border border-[#22C55E]/30 rounded-2xl p-5 text-center">
          <p className="text-[#22C55E] font-semibold mb-1">All cards reviewed! 🎉</p>
          <p className="text-[#64748B] text-sm mb-3">You've gone through every flashcard in this set.</p>
          <button
            onClick={reset}
            className="text-sm text-[#22C55E] underline underline-offset-2 hover:text-[#86EFAC] transition-colors"
          >
            Review again
          </button>
        </div>
      )}

      {/* Card dots */}
      <div className="flex justify-center gap-1.5 flex-wrap">
        {flashcards.map((_, i) => (
          <button
            key={i}
            onClick={() => { setCurrentIndex(i); setFlipped(false); }}
            className={`w-2 h-2 rounded-full transition-all ${
              i === currentIndex
                ? "bg-[#22C55E] w-4"
                : completed.has(i)
                ? "bg-[#22C55E]/40"
                : "bg-[#334155]"
            }`}
          />
        ))}
      </div>
    </div>
  );
}

const ChevronLeft = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="15 18 9 12 15 6"/>
  </svg>
);
const ChevronRight = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="9 18 15 12 9 6"/>
  </svg>
);
const CheckIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="20 6 9 17 4 12"/>
  </svg>
);
