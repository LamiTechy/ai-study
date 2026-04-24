"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { User } from "@supabase/supabase-js";
import { supabase, StudySession } from "@/lib/supabase";
import { FlashcardDeck } from "@/components/FlashcardDeck";
import { QuizComponent } from "@/components/QuizComponent";
import { ProgressTracker } from "@/components/ProgressTracker";
import { ChatComponent } from "@/components/ChatComponent";

interface Props {
  user: User;
}

type Tab = "summary" | "flashcards" | "quiz" | "progress" | "chat";

export function Dashboard({ user }: Props) {
  const [notes, setNotes] = useState("");
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState("");

  const [sessions, setSessions] = useState<StudySession[]>([]);
  const [sessionsLoading, setSessionsLoading] = useState(true);
  const [activeSession, setActiveSession] = useState<StudySession | null>(null);
  const [activeTab, setActiveTab] = useState<Tab>("summary");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // ── Fetch history ──────────────────────────────────────────────────
  const fetchSessions = useCallback(async () => {
    setSessionsLoading(true);
    const { data, error } = await supabase
      .from("study_sessions")
      .select("id, user_id, title, raw_notes, summary, flashcards, quiz, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(30);

    if (!error && data) setSessions(data as StudySession[]);
    setSessionsLoading(false);
  }, [user.id]);

  useEffect(() => { fetchSessions(); }, [fetchSessions]);

  // ── Generate ────────────────────────────────────────────────────────
  async function handleGenerate() {
    if (!notes.trim() || notes.trim().length < 20) {
      setError("Please paste at least 20 characters of notes.");
      return;
    }
    setError("");
    setGenerating(true);

    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notes, userId: user.id }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Generation failed.");

      const newSession = json.session as StudySession;
      setSessions((prev) => [newSession, ...prev]);
      setActiveSession(newSession);
      setActiveTab("summary");
      setNotes("");
      setSidebarOpen(false);
    } catch (err: any) {
      setError(err.message ?? "Something went wrong.");
    } finally {
      setGenerating(false);
    }
  }

  async function handleSignOut() {
    await supabase.auth.signOut();
  }

  async function handleDeleteSession(id: string) {
    await supabase.from("study_sessions").delete().eq("id", id);
    setSessions((prev) => prev.filter((s) => s.id !== id));
    if (activeSession?.id === id) setActiveSession(null);
  }

  // ── Render ──────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-[#0B0F1A] flex flex-col">
      {/* Top Nav */}
      <header className="h-14 border-b border-[#1E293B] flex items-center justify-between px-4 flex-shrink-0">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="lg:hidden p-2 rounded-lg hover:bg-[#1E293B] text-[#94A3B8] transition-colors"
          >
            <MenuIcon />
          </button>
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-[#22C55E] to-[#3B82F6] flex items-center justify-center shadow-md shadow-[#22C55E]/20">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/>
              </svg>
            </div>
            <span className="text-white font-semibold text-sm tracking-tight">StudyForge</span>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-[#64748B] text-xs hidden sm:block">{user.email}</span>
          <button
            onClick={handleSignOut}
            className="text-[#64748B] hover:text-[#94A3B8] text-xs transition-colors"
          >
            Sign out
          </button>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar */}
        <aside
          className={`${
            sidebarOpen ? "translate-x-0" : "-translate-x-full"
          } lg:translate-x-0 fixed lg:relative z-30 top-14 lg:top-0 h-[calc(100vh-3.5rem)] lg:h-auto w-72 bg-[#0D1117] border-r border-[#1E293B] flex flex-col transition-transform duration-300 ease-in-out`}
        >
          <div className="p-4 border-b border-[#1E293B]">
            <button
              onClick={() => { setActiveSession(null); setSidebarOpen(false); }}
              className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-[#22C55E] to-[#16A34A] hover:from-[#16A34A] hover:to-[#15803D] text-white text-sm font-medium py-2.5 rounded-xl transition-all shadow-lg shadow-[#22C55E]/20"
            >
              <PlusIcon />
              New Study Session
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-1">
            <p className="text-[#475569] text-xs font-medium px-2 py-1 uppercase tracking-wider">History</p>
            {sessionsLoading ? (
              <div className="flex justify-center pt-6">
                <div className="w-5 h-5 rounded-full border-2 border-[#22C55E] border-t-transparent animate-spin" />
              </div>
            ) : sessions.length === 0 ? (
              <p className="text-[#475569] text-xs text-center pt-6">No sessions yet</p>
            ) : (
              sessions.map((s) => (
                <SessionItem
                  key={s.id}
                  session={s}
                  active={activeSession?.id === s.id}
                  onSelect={() => { setActiveSession(s); setActiveTab("summary"); setSidebarOpen(false); }}
                  onDelete={() => handleDeleteSession(s.id)}
                />
              ))
            )}
          </div>
        </aside>

        {/* Overlay for mobile sidebar */}
        {sidebarOpen && (
          <div
            className="lg:hidden fixed inset-0 top-14 z-20 bg-black/60"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        {/* Main content */}
        <main className="flex-1 overflow-y-auto">
          {!activeSession ? (
            <NoteInputPanel
              notes={notes}
              setNotes={setNotes}
              onGenerate={handleGenerate}
              generating={generating}
              error={error}
            />
          ) : (
            <SessionView
              session={activeSession}
              activeTab={activeTab}
              setActiveTab={setActiveTab}
              user={user}
            />
          )}
        </main>
      </div>
    </div>
  );
}

// ── Sub-components ────────────────────────────────────────────────────────────

function SessionItem({ session, active, onSelect, onDelete }: {
  session: StudySession;
  active: boolean;
  onSelect: () => void;
  onDelete: () => void;
}) {
  const date = new Date(session.created_at).toLocaleDateString("en-GB", {
    day: "numeric", month: "short",
  });

  return (
    <div
      className={`group flex items-start gap-2 px-3 py-2.5 rounded-xl cursor-pointer transition-colors ${
        active
          ? "bg-[#0F2A1A] border border-[#22C55E]/30"
          : "hover:bg-[#1E293B]/60"
      }`}
      onClick={onSelect}
    >
      <div className={`mt-0.5 w-1.5 h-1.5 rounded-full flex-shrink-0 ${active ? "bg-[#22C55E]" : "bg-[#334155]"}`} />
      <div className="flex-1 min-w-0">
        <p className={`text-xs font-medium truncate ${active ? "text-[#22C55E]" : "text-[#CBD5E1]"}`}>
          {session.title || "Untitled session"}
        </p>
        <p className="text-[#475569] text-[11px] mt-0.5">{date}</p>
      </div>
      <button
        onClick={(e) => { e.stopPropagation(); onDelete(); }}
        className="opacity-0 group-hover:opacity-100 p-1 rounded-md hover:bg-red-500/20 text-[#475569] hover:text-red-400 transition-all flex-shrink-0"
      >
        <TrashIcon />
      </button>
    </div>
  );
}

function NoteInputPanel({ notes, setNotes, onGenerate, generating, error }: {
  notes: string;
  setNotes: (v: string) => void;
  onGenerate: () => void;
  generating: boolean;
  error: string;
}) {
  const [pdfLoading, setPdfLoading] = useState(false);
  const [pdfError, setPdfError] = useState("");
  const [pdfMeta, setPdfMeta] = useState<{ filename: string; pages: number } | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const wordCount = notes.trim() ? notes.trim().split(/\s+/).length : 0;

  async function handlePdfFile(file: File) {
    if (file.type !== "application/pdf") {
      setPdfError("Only PDF files are supported.");
      return;
    }
    setPdfError("");
    setPdfMeta(null);
    setPdfLoading(true);

    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch("/api/parse-pdf", { method: "POST", body: form });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "PDF parsing failed.");
      setNotes(json.text);
      setPdfMeta({ filename: file.name, pages: json.pages });
    } catch (err: any) {
      setPdfError(err.message ?? "Failed to read PDF.");
    } finally {
      setPdfLoading(false);
    }
  }

  function handleFileInput(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) handlePdfFile(file);
    e.target.value = "";
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handlePdfFile(file);
  }

  function clearPdf() {
    setNotes("");
    setPdfMeta(null);
    setPdfError("");
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-10">
      {/* Hero */}
      <div className="text-center mb-8">
        <div className="inline-flex items-center gap-2 bg-[#0F2A1A] border border-[#22C55E]/30 text-[#22C55E] text-xs font-medium px-3 py-1.5 rounded-full mb-4">
          <SparklesIcon />
          AI-Powered Learning
        </div>
        <h1 className="text-3xl font-bold text-white tracking-tight">
          Turn notes into
          <span className="bg-gradient-to-r from-[#22C55E] to-[#3B82F6] bg-clip-text text-transparent"> mastery</span>
        </h1>
        <p className="text-[#64748B] mt-2 text-sm leading-relaxed">
          Paste your notes or upload a PDF — get a summary, flashcards, and quiz instantly.
        </p>
      </div>

      {/* Features row */}
      <div className="grid grid-cols-3 gap-3 mb-6">
        {[
          { icon: <DocIcon />, label: "Smart Summary", color: "#3B82F6" },
          { icon: <CardsIcon />, label: "Flashcards", color: "#22C55E" },
          { icon: <QuizIcon />, label: "Quiz", color: "#A855F7" },
        ].map((f) => (
          <div key={f.label} className="bg-[#111827] border border-[#1E293B] rounded-xl p-3 text-center">
            <div style={{ color: f.color }} className="flex justify-center mb-1.5">{f.icon}</div>
            <p className="text-[#94A3B8] text-xs">{f.label}</p>
          </div>
        ))}
      </div>

      {/* Input mode toggle: PDF banner or drop zone */}
      {pdfMeta ? (
        /* PDF loaded — show meta banner above textarea */
        <div className="flex items-center justify-between bg-[#0F2A1A] border border-[#22C55E]/30 rounded-xl px-4 py-3 mb-3">
          <div className="flex items-center gap-3">
            <PdfIcon />
            <div>
              <p className="text-[#22C55E] text-sm font-medium truncate max-w-[220px]">{pdfMeta.filename}</p>
              <p className="text-[#475569] text-xs">{pdfMeta.pages} page{pdfMeta.pages !== 1 ? "s" : ""} · {wordCount} words extracted</p>
            </div>
          </div>
          <button
            onClick={clearPdf}
            className="text-[#475569] hover:text-red-400 p-1.5 rounded-lg hover:bg-red-500/10 transition-colors"
            title="Remove PDF"
          >
            <TrashIcon />
          </button>
        </div>
      ) : (
        /* PDF drop zone */
        <div
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`flex items-center justify-center gap-3 border-2 border-dashed rounded-xl px-4 py-4 mb-3 cursor-pointer transition-all ${
            dragOver
              ? "border-[#22C55E]/60 bg-[#0F2A1A]"
              : "border-[#1E293B] hover:border-[#334155] hover:bg-[#111827]/50"
          }`}
        >
          {pdfLoading ? (
            <div className="flex items-center gap-2 text-[#64748B] text-sm">
              <div className="w-4 h-4 rounded-full border-2 border-[#22C55E] border-t-transparent animate-spin" />
              Extracting text from PDF…
            </div>
          ) : (
            <>
              <PdfIcon />
              <div>
                <p className="text-[#94A3B8] text-sm font-medium">Drop a PDF here, or click to upload</p>
                <p className="text-[#475569] text-xs">Max 20 MB · text-based PDFs only</p>
              </div>
            </>
          )}
          <input
            ref={fileInputRef}
            type="file"
            accept="application/pdf"
            className="hidden"
            onChange={handleFileInput}
          />
        </div>
      )}

      {pdfError && (
        <div className="mb-3 flex items-center gap-2 bg-red-900/20 border border-red-500/30 text-red-400 text-xs px-3 py-2 rounded-xl">
          <AlertIcon />
          {pdfError}
        </div>
      )}

      {/* Divider */}
      <div className="flex items-center gap-3 mb-3">
        <div className="flex-1 h-px bg-[#1E293B]" />
        <span className="text-[#334155] text-xs">or type / paste notes</span>
        <div className="flex-1 h-px bg-[#1E293B]" />
      </div>

      {/* Textarea */}
      <div className="bg-[#111827] border border-[#1E293B] rounded-2xl overflow-hidden focus-within:border-[#22C55E]/50 transition-colors">
        <textarea
          value={notes}
          onChange={(e) => { setNotes(e.target.value); if (pdfMeta) setPdfMeta(null); }}
          placeholder="Paste your notes here… lecture notes, textbook excerpts, article summaries — anything you want to study."
          className="w-full bg-transparent text-[#CBD5E1] placeholder:text-[#334155] text-sm leading-relaxed p-5 resize-none focus:outline-none min-h-[240px]"
        />
        <div className="flex items-center justify-between px-5 py-3 border-t border-[#1E293B]">
          <span className="text-[#475569] text-xs">{wordCount} words</span>
          <button
            onClick={onGenerate}
            disabled={generating || pdfLoading || notes.trim().length < 20}
            className="flex items-center gap-2 bg-gradient-to-r from-[#22C55E] to-[#16A34A] hover:from-[#16A34A] hover:to-[#15803D] disabled:opacity-40 disabled:cursor-not-allowed text-white text-sm font-medium px-5 py-2 rounded-xl transition-all shadow-md shadow-[#22C55E]/20"
          >
            {generating ? (
              <>
                <div className="w-3.5 h-3.5 rounded-full border-2 border-white border-t-transparent animate-spin" />
                Generating…
              </>
            ) : (
              <>
                <SparklesIcon />
                Generate Study Set
              </>
            )}
          </button>
        </div>
      </div>

      {error && (
        <div className="mt-3 flex items-center gap-2 bg-red-900/20 border border-red-500/30 text-red-400 text-sm px-4 py-3 rounded-xl">
          <AlertIcon />
          {error}
        </div>
      )}
    </div>
  );
}

function SessionView({ session, activeTab, setActiveTab, user }: {
  session: StudySession;
  activeTab: Tab;
  setActiveTab: (t: Tab) => void;
  user: User;
}) {
  const tabs: { id: Tab; label: string; count?: number }[] = [
    { id: "summary", label: "Summary" },
    { id: "flashcards", label: "Flashcards", count: session.flashcards?.length },
    { id: "quiz", label: "Quiz", count: session.quiz?.length },
    { id: "progress", label: "Progress" },
    { id: "chat", label: "Ask AI" },
  ];

  const date = new Date(session.created_at).toLocaleDateString("en-GB", {
    weekday: "long", day: "numeric", month: "long", year: "numeric",
  });

  return (
    <div className="max-w-3xl mx-auto px-4 py-6">
      {/* Session header */}
      <div className="mb-5">
        <p className="text-[#475569] text-xs mb-1">{date}</p>
        <h2 className="text-white font-semibold text-lg leading-snug">
          {session.title || "Study Session"}
        </h2>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-[#111827] border border-[#1E293B] p-1 rounded-xl mb-6 overflow-x-auto">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setActiveTab(t.id)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all flex-shrink-0 ${
              activeTab === t.id
                ? "bg-gradient-to-r from-[#22C55E] to-[#16A34A] text-white shadow-md"
                : "text-[#64748B] hover:text-[#94A3B8]"
            }`}
          >
            {t.label}
            {t.count !== undefined && (
              <span className={`text-xs px-1.5 py-0.5 rounded-md ${activeTab === t.id ? "bg-white/20" : "bg-[#1E293B]"}`}>
                {t.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Tab content */}
      {activeTab === "summary" && session.summary && (
        <SummaryTab summary={session.summary} />
      )}
      {activeTab === "flashcards" && session.flashcards && (
        <FlashcardDeck flashcards={session.flashcards} />
      )}
      {activeTab === "quiz" && session.quiz && (
        <QuizComponent questions={session.quiz} userId={user.id} sessionId={session.id} />
      )}
      {activeTab === "progress" && (
        <ProgressTracker sessionId={session.id} />
      )}
      {activeTab === "chat" && (
        <ChatComponent sessionId={session.id} user={user} />
      )}
    </div>
  );
}

function SummaryTab({ summary }: { summary: NonNullable<StudySession["summary"]> }) {
  return (
    <div className="space-y-5">
      <div className="bg-[#111827] border border-[#1E293B] rounded-2xl p-5">
        <div className="flex items-center gap-2 mb-4">
          <div className="w-7 h-7 rounded-lg bg-[#1D2D3E] flex items-center justify-center">
            <DocIcon />
          </div>
          <h3 className="text-white font-medium text-sm">Key Points</h3>
        </div>
        <ul className="space-y-2.5">
          {summary.bullets.map((b, i) => (
            <li key={i} className="flex items-start gap-3 text-[#94A3B8] text-sm leading-relaxed">
              <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-[#22C55E] flex-shrink-0" />
              {b}
            </li>
          ))}
        </ul>
      </div>

      {summary.key_concepts.length > 0 && (
        <div className="bg-[#111827] border border-[#1E293B] rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-4">
            <div className="w-7 h-7 rounded-lg bg-[#1A1D2E] flex items-center justify-center">
              <TagIcon />
            </div>
            <h3 className="text-white font-medium text-sm">Key Concepts</h3>
          </div>
          <div className="flex flex-wrap gap-2">
            {summary.key_concepts.map((c, i) => (
              <span
                key={i}
                className="bg-[#0F2A1A] border border-[#22C55E]/25 text-[#22C55E] text-xs font-medium px-3 py-1.5 rounded-full"
              >
                {c}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ── Icons ─────────────────────────────────────────────────────────────────────
const MenuIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
    <line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/>
  </svg>
);
const PlusIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
    <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
  </svg>
);
const TrashIcon = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4h6v2"/>
  </svg>
);
const SparklesIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 2l2 7h7l-5.5 4 2 7L12 16l-5.5 4 2-7L3 9h7z"/>
  </svg>
);
const DocIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#3B82F6" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/>
  </svg>
);
const CardsIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#22C55E" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 3H8a2 2 0 0 0-2 2v2h12V5a2 2 0 0 0-2-2z"/>
  </svg>
);
const QuizIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#A855F7" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/>
  </svg>
);
const AlertIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="flex-shrink-0">
    <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
  </svg>
);
const TagIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#A855F7" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/>
  </svg>
);
const PdfIcon = () => (
  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#EF4444" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/>
    <line x1="9" y1="13" x2="15" y2="13"/><line x1="9" y1="17" x2="12" y2="17"/>
    <text x="8" y="13.5" fontSize="4" fill="#EF4444" stroke="none" fontWeight="bold">PDF</text>
  </svg>
);