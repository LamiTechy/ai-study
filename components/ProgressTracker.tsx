"use client";

import { useEffect, useState } from "react";
import { supabase, QuizAttempt } from "@/lib/supabase";

interface Props {
  sessionId: string;
}

export function ProgressTracker({ sessionId }: Props) {
  const [attempts, setAttempts] = useState<QuizAttempt[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchAttempts() {
      setLoading(true);
      const { data, error } = await supabase
        .from("quiz_attempts")
        .select("*")
        .eq("session_id", sessionId)
        .order("attempted_at", { ascending: false });

      if (!error && data) {
        setAttempts(data as QuizAttempt[]);
      }
      setLoading(false);
    }

    fetchAttempts();
  }, [sessionId]);

  if (loading) {
    return (
      <div className="flex justify-center py-6">
        <div className="w-5 h-5 rounded-full border-2 border-[#22C55E] border-t-transparent animate-spin" />
      </div>
    );
  }

  if (attempts.length === 0) {
    return (
      <div className="text-center py-8 text-[#64748B]">
        <p className="text-sm">No quiz attempts yet. Take the quiz to start tracking progress! 📊</p>
      </div>
    );
  }

  const avgScore = Math.round(attempts.reduce((sum, a) => sum + a.score, 0) / attempts.length);
  const highScore = Math.max(...attempts.map((a) => a.score));
  const latestAttempt = attempts[0];

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-3 gap-3">
        <StatCard
          label="Latest Score"
          value={`${latestAttempt.score}%`}
          color={latestAttempt.score >= 80 ? "green" : latestAttempt.score >= 50 ? "yellow" : "red"}
        />
        <StatCard label="Average" value={`${avgScore}%`} color="blue" />
        <StatCard label="Best" value={`${highScore}%`} color="green" />
      </div>

      {/* Attempts List */}
      <div>
        <h3 className="text-[#94A3B8] text-xs font-semibold uppercase tracking-wider mb-3">Quiz Attempts</h3>
        <div className="space-y-2">
          {attempts.map((attempt, idx) => (
            <div
              key={attempt.id}
              className="flex items-center justify-between px-4 py-3 bg-[#111827] border border-[#1E293B] rounded-xl hover:bg-[#16202F] transition-colors"
            >
              <div className="flex items-center gap-3">
                <span className="text-[#475569] text-xs font-medium">#{attempts.length - idx}</span>
                <div>
                  <p className="text-[#CBD5E1] text-sm font-medium">
                    {attempt.correct_answers} / {attempt.total_questions} Correct
                  </p>
                  <p className="text-[#64748B] text-xs">
                    {new Date(attempt.attempted_at).toLocaleDateString()} at{" "}
                    {new Date(attempt.attempted_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                  </p>
                </div>
              </div>
              <div
                className={`text-lg font-bold px-3 py-1 rounded-lg ${
                  attempt.score >= 80
                    ? "bg-[#0F2A1A] text-[#22C55E]"
                    : attempt.score >= 50
                    ? "bg-[#1C1A0A] text-yellow-400"
                    : "bg-[#2A0A0A] text-red-400"
                }`}
              >
                {attempt.score}%
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Improvement */}
      {attempts.length > 1 && (
        <div className="bg-[#0D1117] border border-[#1E293B] rounded-xl p-4">
          <p className="text-[#94A3B8] text-xs uppercase font-semibold mb-2">Progress</p>
          <div className="flex items-center gap-2">
            <div className="flex-1 bg-[#1E293B] rounded-full h-1 overflow-hidden">
              <div
                className={`h-full transition-all ${
                  highScore >= 80 ? "bg-[#22C55E]" : highScore >= 50 ? "bg-yellow-500" : "bg-red-500"
                }`}
                style={{ width: `${highScore}%` }}
              />
            </div>
            <span className="text-[#CBD5E1] text-sm font-semibold">{highScore}%</span>
          </div>
          <p className="text-[#64748B] text-xs mt-2">
            {highScore > latestAttempt.score
              ? `Your best score is ${highScore}%. Keep practicing to improve!`
              : `Great! Your latest score (${latestAttempt.score}%) matches or exceeds your best. 🎉`}
          </p>
        </div>
      )}
    </div>
  );
}

function StatCard({ label, value, color }: { label: string; value: string; color: "green" | "blue" | "yellow" | "red" }) {
  const bgColor =
    color === "green"
      ? "bg-[#0F2A1A] border-[#22C55E]/30"
      : color === "blue"
      ? "bg-[#0D1A2F] border-[#3B82F6]/30"
      : color === "yellow"
      ? "bg-[#1C1A0A] border-yellow-500/30"
      : "bg-[#2A0A0A] border-red-500/30";

  const textColor =
    color === "green" ? "text-[#22C55E]" : color === "blue" ? "text-[#3B82F6]" : color === "yellow" ? "text-yellow-400" : "text-red-400";

  return (
    <div className={`border rounded-xl p-3 text-center ${bgColor}`}>
      <p className="text-[#64748B] text-xs font-medium mb-1">{label}</p>
      <p className={`text-2xl font-bold ${textColor}`}>{value}</p>
    </div>
  );
}
