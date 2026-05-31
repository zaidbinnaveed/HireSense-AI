import { useState, useEffect, useRef } from "react";
import { useChat } from "../hooks/useChat";
import type { SessionConfig, FeedbackResult } from "../hooks/useChat";

interface Props {
  config: SessionConfig;
  onEnd: (feedback: FeedbackResult) => void;
}

const LEVEL_COLORS: Record<string, string> = {
  fresher: "#4ade80", mid: "#60a5fa", senior: "#f59e0b", principal: "#e879f9",
};

export default function InterviewPage({ config, onEnd }: Props) {
  const { messages, streaming, startInterview, send, requestFeedback, loadingFeedback } = useChat(config);
  const [input, setInput] = useState("");
  const [showEndConfirm, setShowEndConfirm] = useState(false);
  const [paused, setPaused] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [started, setStarted] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const timerRef = useRef<ReturnType<typeof setInterval>>();
  const levelColor = LEVEL_COLORS[config.level] || "#2dd4bf";

  useEffect(() => { startInterview().then(() => setStarted(true)); }, []);

  useEffect(() => {
    if (started) { timerRef.current = setInterval(() => setElapsed(e => e + 1), 1000); }
    return () => clearInterval(timerRef.current);
  }, [started]);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);

  const fmt = (s: number) => `${Math.floor(s / 60).toString().padStart(2, "0")}:${(s % 60).toString().padStart(2, "0")}`;

  const handleSend = () => {
    const text = input.trim();
    if (!text || streaming) return;
    setInput(""); setPaused(false); send(text);
  };

  const handleKey = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSend(); }
  };

  const handleEnd = async () => {
    clearInterval(timerRef.current);
    const fb = await requestFeedback();
    onEnd(fb);
  };

  const qCount = messages.filter(m => m.role === "assistant").length;

  return (
    <div style={s.root}>
      <div style={s.glow1} /><div style={s.glow2} />

      <header style={s.header}>
        <div style={{ display: "flex", alignItems: "center", gap: 12, flex: 1 }}>
          <div style={s.logo}>HireSense</div>
          <div style={s.liveBadge}><span style={{ color: "#10b981" }}>●</span> Live Session</div>
        </div>
        <div style={{ flex: 1, display: "flex", justifyContent: "center" }}>
          <div style={s.timer}>{fmt(elapsed)}</div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 8, flex: 1, justifyContent: "flex-end" }}>
          <div style={s.chip}>{config.candidateName}</div>
          <div style={{ ...s.chip, color: levelColor, borderColor: `${levelColor}33` }}>{config.level}</div>
          <div style={s.chip}>{config.domain}</div>
        </div>
      </header>

      <div style={s.chatArea}>
        <div style={s.messageList}>
          {messages.length > 0 && (
            <div style={s.jordanCard}>
              <div style={s.avatarLg}>J</div>
              <div>
                <div style={{ fontSize: 15, fontWeight: 800, color: "#e5e7eb" }}>Jordan</div>
                <div style={{ fontSize: 12, color: "#6b7280", marginTop: 2 }}>Senior Hiring Manager · {config.domain}</div>
              </div>
            </div>
          )}

          {messages.map((msg, i) => {
            const isUser = msg.role === "user";
            const isStreaming = streaming && i === messages.length - 1 && !isUser;
            return (
              <div key={i} style={{ display: "flex", justifyContent: isUser ? "flex-end" : "flex-start", alignItems: "flex-end", gap: 10 }}>
                {!isUser && <div style={s.avatarSm}>J</div>}
                <div style={{ ...s.bubble, ...(isUser ? s.bubbleUser : s.bubbleAI), maxWidth: isUser ? "60%" : "72%" }}>
                  {msg.content}
                  {isStreaming && <span style={s.cursor} />}
                </div>
                {isUser && <div style={{ ...s.avatarSm, background: "rgba(45,212,191,0.15)", color: "#2dd4bf" }}>{config.candidateName[0].toUpperCase()}</div>}
              </div>
            );
          })}

          {streaming && messages[messages.length - 1]?.content === "" && (
            <div style={{ display: "flex", alignItems: "flex-end", gap: 10 }}>
              <div style={s.avatarSm}>J</div>
              <div style={{ ...s.bubble, ...s.bubbleAI }}>
                <div style={{ display: "flex", gap: 5, padding: "4px 0" }}>
                  {[0, 1, 2].map(i => <span key={i} style={{ width: 6, height: 6, borderRadius: "50%", background: "#4b5563", display: "inline-block", animation: `typingPulse 1.4s ${i * 0.2}s infinite ease-in-out` }} />)}
                </div>
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>
      </div>

      {!paused && messages.length > 2 && (
        <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "8px 24px", justifyContent: "center", zIndex: 10 }}>
          <button style={s.pauseBtn} onClick={() => { setPaused(true); inputRef.current?.focus(); }}>⏸ Pause & ask a question</button>
          <span style={{ fontSize: 12, color: "#4b5563" }}>You can ask your interviewer anything mid-session</span>
        </div>
      )}

      <div style={s.inputBar}>
        {paused && (
          <div style={s.pauseTag}>
            <span>❓ Asking a question</span>
            <button style={{ background: "none", border: "none", color: "#818cf8", cursor: "pointer", fontSize: 12 }} onClick={() => setPaused(false)}>✕</button>
          </div>
        )}
        <div style={{ display: "flex", gap: 10, width: "100%", maxWidth: 780, alignItems: "flex-end" }}>
          <textarea
            ref={inputRef}
            style={s.textarea}
            placeholder={paused ? "Ask your interviewer anything…" : "Your answer… (Enter to send, Shift+Enter for new line)"}
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleKey}
            rows={1}
            disabled={streaming}
          />
          <button style={{ ...s.sendBtn, opacity: input.trim() && !streaming ? 1 : 0.4 }} disabled={!input.trim() || streaming} onClick={handleSend}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M22 2L11 13" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/><path d="M22 2L15 22L11 13L2 9L22 2Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
          </button>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", width: "100%", maxWidth: 780, fontSize: 11, color: "#374151", fontFamily: "'Syne',sans-serif" }}>
          <span>{qCount} exchange{qCount !== 1 ? "s" : ""}</span>
          <span>Shift+Enter for new line</span>
        </div>
      </div>

      <button style={s.floatingEndBtn} onClick={() => setShowEndConfirm(true)}>
        ⏹ End Session
      </button>

      {showEndConfirm && (
        <div style={s.overlay}>
          <div style={s.modal}>
            <h3 style={{ margin: 0, fontSize: 22, fontWeight: 800, color: "#f3f4f6" }}>End this session?</h3>
            <p style={{ margin: 0, fontSize: 14, color: "#9ca3af", lineHeight: 1.7 }}>We'll generate your full performance report — scores, strengths, and actionable feedback. This can't be undone.</p>
            <div style={{ display: "flex", gap: 10, marginTop: 8 }}>
              <button style={s.modalCancel} onClick={() => setShowEndConfirm(false)} disabled={loadingFeedback}>Keep going</button>
              <button style={s.modalConfirm} onClick={handleEnd} disabled={loadingFeedback}>{loadingFeedback ? "Generating report…" : "End & see results →"}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const s: Record<string, React.CSSProperties> = {
  root: { minHeight: "100vh", background: "#050508", display: "flex", flexDirection: "column", color: "#f3f4f6", fontFamily: "'Syne',sans-serif", position: "relative", overflow: "hidden" },
  glow1: { position: "fixed", width: 800, height: 800, borderRadius: "50%", background: "radial-gradient(circle,rgba(13,148,136,0.05) 0%,transparent 70%)", top: -300, left: -300, pointerEvents: "none", zIndex: 0 },
  glow2: { position: "fixed", width: 600, height: 600, borderRadius: "50%", background: "radial-gradient(circle,rgba(99,102,241,0.05) 0%,transparent 70%)", bottom: -200, right: -200, pointerEvents: "none", zIndex: 0 },
  header: { position: "sticky", top: 0, display: "flex", alignItems: "center", justifyContent: "space-between", padding: "14px 24px", borderBottom: "1px solid #0f172a", background: "rgba(5,5,8,0.9)", backdropFilter: "blur(20px)", zIndex: 100, gap: 16 },
  logo: { fontSize: 18, fontWeight: 800, background: "linear-gradient(135deg,#2dd4bf,#818cf8)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" },
  liveBadge: { fontSize: 11, fontWeight: 700, color: "#6b7280", display: "flex", alignItems: "center", gap: 5, letterSpacing: "0.05em" },
  timer: { fontSize: 13, fontWeight: 700, color: "#4b5563", fontVariantNumeric: "tabular-nums", letterSpacing: "0.1em" },
  chip: { fontSize: 11, fontWeight: 600, color: "#6b7280", border: "1px solid #1f2937", borderRadius: 100, padding: "4px 10px" },
  chatArea: { flex: 1, overflowY: "auto", padding: "24px", display: "flex", flexDirection: "column", alignItems: "center", zIndex: 10 },
  messageList: { width: "100%", maxWidth: 780, display: "flex", flexDirection: "column", gap: 20 },
  jordanCard: { display: "flex", alignItems: "center", gap: 12, padding: "16px 20px", background: "rgba(255,255,255,0.02)", border: "1px solid #0f172a", borderRadius: 16, marginBottom: 8 },
  avatarLg: { width: 48, height: 48, borderRadius: "50%", background: "linear-gradient(135deg,#0d9488,#0891b2)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20, fontWeight: 800, color: "#fff", flexShrink: 0 },
  avatarSm: { width: 30, height: 30, borderRadius: "50%", background: "rgba(13,148,136,0.15)", color: "#2dd4bf", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 800, flexShrink: 0 },
  bubble: { borderRadius: 18, padding: "13px 18px", fontSize: 15, lineHeight: 1.65, fontFamily: "'Lora',serif", whiteSpace: "pre-wrap", wordBreak: "break-word" },
  bubbleAI: { background: "rgba(255,255,255,0.04)", border: "1px solid #1f2937", color: "#e5e7eb", borderBottomLeftRadius: 4 },
  bubbleUser: { background: "linear-gradient(135deg,#0d9488,#0369a1)", color: "#fff", borderBottomRightRadius: 4, border: "none" },
  cursor: { display: "inline-block", width: 2, height: 14, background: "#2dd4bf", marginLeft: 3, verticalAlign: "middle", animation: "blink 1s infinite" },
  pauseBtn: { fontSize: 12, fontWeight: 700, color: "#818cf8", background: "rgba(129,140,248,0.08)", border: "1px solid rgba(129,140,248,0.2)", borderRadius: 100, padding: "6px 14px", cursor: "pointer", fontFamily: "'Syne',sans-serif" },
  inputBar: { position: "sticky", bottom: 0, background: "rgba(5,5,8,0.95)", backdropFilter: "blur(20px)", borderTop: "1px solid #0f172a", padding: "16px 24px 20px", zIndex: 100, display: "flex", flexDirection: "column", alignItems: "center", gap: 8 },
  pauseTag: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, fontSize: 11, fontWeight: 700, color: "#818cf8", background: "rgba(129,140,248,0.08)", border: "1px solid rgba(129,140,248,0.2)", borderRadius: 8, padding: "5px 12px", width: "100%", maxWidth: 780, boxSizing: "border-box" },
  textarea: { flex: 1, background: "rgba(255,255,255,0.04)", border: "1px solid #1f2937", borderRadius: 14, padding: "13px 18px", fontSize: 15, color: "#f3f4f6", fontFamily: "'Lora',serif", outline: "none", resize: "none", lineHeight: 1.6, minHeight: 50, maxHeight: 160, overflowY: "auto" },
  sendBtn: { width: 50, height: 50, borderRadius: 14, background: "linear-gradient(135deg,#0d9488,#0891b2)", border: "none", color: "#fff", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, boxShadow: "0 0 20px rgba(13,148,136,0.3)" },
  floatingEndBtn: { position: "fixed", bottom: 110, right: 28, zIndex: 200, fontSize: 12, fontWeight: 700, color: "#ef4444", border: "1px solid rgba(239,68,68,0.35)", borderRadius: 100, padding: "10px 20px", background: "rgba(5,5,8,0.92)", backdropFilter: "blur(12px)", cursor: "pointer", fontFamily: "'Syne',sans-serif", boxShadow: "0 4px 24px rgba(239,68,68,0.12)", letterSpacing: "0.03em" },
  overlay: { position: "fixed", inset: 0, background: "rgba(0,0,0,0.8)", backdropFilter: "blur(8px)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 999 },
  modal: { background: "#0c0f1a", border: "1px solid #1f2937", borderRadius: 20, padding: "32px", maxWidth: 460, width: "90%", display: "flex", flexDirection: "column", gap: 16 },
  modalCancel: { flex: 1, padding: "12px", background: "transparent", border: "1px solid #1f2937", borderRadius: 10, color: "#6b7280", fontSize: 14, fontWeight: 700, cursor: "pointer", fontFamily: "'Syne',sans-serif" },
  modalConfirm: { flex: 1, padding: "12px", background: "linear-gradient(135deg,#dc2626,#b91c1c)", border: "none", borderRadius: 10, color: "#fff", fontSize: 14, fontWeight: 700, cursor: "pointer", fontFamily: "'Syne',sans-serif" },
};