"use client";

import { useEffect, useRef, useState } from "react";
import { supabase, ChatMessage } from "@/lib/supabase";
import { User } from "@supabase/supabase-js";

interface Props {
  sessionId: string;
  user: User;
}

export function ChatComponent({ sessionId, user }: Props) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    async function fetchMessages() {
      setLoading(true);
      const { data, error } = await supabase
        .from("chat_history")
        .select("*")
        .eq("session_id", sessionId)
        .order("created_at", { ascending: true });

      if (!error && data) {
        setMessages(data as ChatMessage[]);
      }
      setLoading(false);
    }

    fetchMessages();
  }, [sessionId]);

  async function handleSend() {
    if (!input.trim()) return;

    const userMessage = input.trim();
    setInput("");
    setError("");
    setSending(true);

    // Optimistic update
    const tempUserMsg: ChatMessage = {
      id: `temp-${Date.now()}`,
      user_id: user.id,
      session_id: sessionId,
      role: "user",
      message: userMessage,
      created_at: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, tempUserMsg]);

    try {
      const res = await fetch("/api/ask-ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: user.id,
          sessionId,
          question: userMessage,
        }),
      });

      const json = await res.json();

      if (!res.ok) {
        throw new Error(json.error || "Failed to get response");
      }

      // Fetch updated messages from DB (both user and assistant responses)
      const { data } = await supabase
        .from("chat_history")
        .select("*")
        .eq("session_id", sessionId)
        .order("created_at", { ascending: true });

      if (data) {
        setMessages(data as ChatMessage[]);
      }
    } catch (err: any) {
      setError(err.message ?? "Something went wrong. Please try again.");
      // Remove optimistic message on error
      setMessages((prev) => prev.filter((m) => m.id !== tempUserMsg.id));
    } finally {
      setSending(false);
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center items-center h-96">
        <div className="w-5 h-5 rounded-full border-2 border-[#22C55E] border-t-transparent animate-spin" />
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-gradient-to-b from-[#0B0F1A] to-[#0D1117] rounded-2xl border border-[#1E293B] overflow-hidden">
      {/* Header */}
      <div className="px-6 py-4 border-b border-[#1E293B] bg-[#0D1117]">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-[#22C55E] to-[#3B82F6] flex items-center justify-center shadow-lg shadow-[#22C55E]/20">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
            </svg>
          </div>
          <div>
            <h3 className="text-white font-semibold text-sm">Ask AI Tutor</h3>
            <p className="text-[#64748B] text-xs">Ask about your study materials</p>
          </div>
        </div>
      </div>

      {/* Chat Messages */}
      <div className="flex-1 overflow-y-auto p-6 space-y-4">
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#22C55E]/10 to-[#3B82F6]/10 border border-[#22C55E]/20 flex items-center justify-center mb-4">
              <span className="text-3xl">🤖</span>
            </div>
            <p className="text-[#94A3B8] text-sm font-medium mb-2">Ready to help!</p>
            <p className="text-[#64748B] text-xs max-w-xs leading-relaxed">
              Ask any question about your study material. I'll provide detailed explanations based on your notes.
            </p>
            <div className="mt-6 space-y-2 w-full max-w-xs text-left">
              <p className="text-[#64748B] text-xs font-semibold uppercase tracking-wider">Example questions:</p>
              <ul className="space-y-1 text-[#94A3B8] text-xs">
                <li className="flex items-start gap-2">
                  <span className="text-[#22C55E] mt-0.5">•</span>
                  <span>Can you explain this concept more?</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-[#22C55E] mt-0.5">•</span>
                  <span>How does this relate to...?</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-[#22C55E] mt-0.5">•</span>
                  <span>What are real-world examples?</span>
                </li>
              </ul>
            </div>
          </div>
        ) : (
          <>
            {messages.map((msg, idx) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"} animate-fadeIn`}
                style={{
                  animationDelay: `${idx * 50}ms`,
                }}
              >
                <div className="flex items-end gap-2 max-w-xl">
                  {msg.role === "assistant" && (
                    <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#22C55E]/20 to-[#3B82F6]/20 flex items-center justify-center flex-shrink-0">
                      <span className="text-sm">🤖</span>
                    </div>
                  )}
                  <div
                    className={`px-5 py-3.5 rounded-2xl leading-relaxed break-words ${
                      msg.role === "user"
                        ? "bg-gradient-to-r from-[#22C55E] to-[#16A34A] text-white shadow-lg shadow-[#22C55E]/20 rounded-br-lg"
                        : "bg-[#111827] text-[#CBD5E1] border border-[#1E293B] rounded-bl-lg"
                    }`}
                  >
                    <p className="text-sm whitespace-pre-wrap">{msg.message}</p>
                    <p className={`text-xs mt-2 font-medium ${msg.role === "user" ? "text-green-100/70" : "text-[#64748B]"}`}>
                      {new Date(msg.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                    </p>
                  </div>
                </div>
              </div>
            ))}
            {sending && (
              <div className="flex justify-start">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#22C55E]/20 to-[#3B82F6]/20 flex items-center justify-center flex-shrink-0">
                    <span className="text-sm">🤖</span>
                  </div>
                  <div className="bg-[#111827] border border-[#1E293B] px-5 py-3.5 rounded-2xl rounded-bl-lg">
                    <div className="flex gap-1">
                      <div className="w-2 h-2 rounded-full bg-[#22C55E] animate-bounce" style={{ animationDelay: "0ms" }} />
                      <div className="w-2 h-2 rounded-full bg-[#22C55E] animate-bounce" style={{ animationDelay: "150ms" }} />
                      <div className="w-2 h-2 rounded-full bg-[#22C55E] animate-bounce" style={{ animationDelay: "300ms" }} />
                    </div>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Section */}
      <div className="border-t border-[#1E293B] p-5 bg-[#0D1117] space-y-3">
        {error && (
          <div className="bg-gradient-to-r from-red-500/10 to-red-500/5 border border-red-500/30 text-red-400 text-xs p-3 rounded-xl flex items-start gap-2 animate-slideDown">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="flex-shrink-0 mt-0.5">
              <circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
            <span>{error}</span>
          </div>
        )}
        <div className="flex gap-3">
          <div className="flex-1 relative">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyPress={(e) => {
                if (e.key === "Enter" && !e.shiftKey && !sending) {
                  handleSend();
                }
              }}
              placeholder="Ask anything about your notes..."
              disabled={sending}
              className="w-full bg-[#111827] border border-[#1E293B] hover:border-[#22C55E]/30 focus:border-[#22C55E] rounded-xl px-4 py-3 text-[#CBD5E1] text-sm placeholder:text-[#475569] focus:outline-none transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            />
          </div>
          <button
            onClick={handleSend}
            disabled={!input.trim() || sending}
            className="px-5 py-3 bg-gradient-to-r from-[#22C55E] to-[#16A34A] hover:from-[#16A34A] hover:to-[#15803D] active:scale-95 text-white font-semibold rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-[#22C55E]/20 flex items-center justify-center gap-2"
          >
            {sending ? (
              <>
                <svg width="16" height="16" className="animate-spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="10" opacity="0.3" />
                  <path d="M12 2a10 10 0 0 1 10 10" strokeLinecap="round" />
                </svg>
              </>
            ) : (
              <>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="22" y1="2" x2="11" y2="13" /><polygon points="22 2 15 22 11 13 2 9 22 2" />
                </svg>
                Send
              </>
            )}
          </button>
        </div>
        <p className="text-[#64748B] text-xs flex items-center gap-2">
          <kbd className="px-2 py-1 bg-[#111827] border border-[#1E293B] rounded text-[11px] font-mono">⏎</kbd>
          <span>to send</span>
        </p>
      </div>

      <style jsx>{`
        @keyframes fadeIn {
          from {
            opacity: 0;
            transform: translateY(10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        @keyframes slideDown {
          from {
            opacity: 0;
            transform: translateY(-10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        .animate-fadeIn {
          animation: fadeIn 0.3s ease-out forwards;
          opacity: 0;
        }
        .animate-slideDown {
          animation: slideDown 0.3s ease-out;
        }
      `}</style>
    </div>
  );
}
