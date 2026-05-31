import { useEffect, useRef, useState } from "react";
import type { FeedbackResult, SessionConfig } from "../hooks/useChat";

interface Props {
  feedback: FeedbackResult;
  config: SessionConfig;
  onRestart: () => void;
}

const VERDICTS: Record<string, { color: string; bg: string }> = {
  "Strong Hire":  { color: "#4ade80", bg: "rgba(74,222,128,0.1)" },
  "Lean Hire":    { color: "#86efac", bg: "rgba(134,239,172,0.08)" },
  "Neutral":      { color: "#fbbf24", bg: "rgba(251,191,36,0.1)" },
  "Lean No Hire": { color: "#fb923c", bg: "rgba(251,146,60,0.1)" },
  "No Hire":      { color: "#f87171", bg: "rgba(248,113,113,0.1)" },
};

const LABELS: Record<string, string> = {
  technical_depth: "Technical Depth",
  communication: "Communication",
  problem_solving: "Problem Solving",
  confidence: "Confidence",
  relevance: "Relevance",
};

function Bar({ label, value, delay }: { label: string; value: number; delay: number }) {
  const [w, setW] = useState(0);
  const color = value >= 80 ? "#4ade80" : value >= 60 ? "#60a5fa" : value >= 40 ? "#fbbf24" : "#f87171";
  useEffect(() => { const t = setTimeout(() => setW(value), delay); return () => clearTimeout(t); }, [value, delay]);
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      <div style={{ display: "flex", justifyContent: "space-between" }}>
        <span style={{ fontSize: 12, color: "#9ca3af", fontFamily: "'Syne',sans-serif", fontWeight: 600 }}>{label}</span>
        <span style={{ fontSize: 14, fontWeight: 800, color, fontFamily: "'Syne',sans-serif" }}>{value}</span>
      </div>
      <div style={{ height: 4, background: "#1f2937", borderRadius: 99, overflow: "hidden" }}>
        <div style={{ height: "100%", width: `${w}%`, background: color, borderRadius: 99, transition: "width 1.2s cubic-bezier(0.34,1.56,0.64,1)", boxShadow: `0 0 8px ${color}66` }} />
      </div>
    </div>
  );
}

function Dial({ value }: { value: number }) {
  const [n, setN] = useState(0);
  const r = 70; const circ = 2 * Math.PI * r;
  const [dash, setDash] = useState(circ);
  const color = value >= 80 ? "#4ade80" : value >= 60 ? "#60a5fa" : value >= 40 ? "#fbbf24" : "#f87171";
  useEffect(() => {
    const t = setTimeout(() => {
      setDash(circ - (value / 100) * circ);
      let v = 0;
      const step = () => { v += 2; if (v <= value) { setN(v); requestAnimationFrame(step); } else setN(value); };
      requestAnimationFrame(step);
    }, 300);
    return () => clearTimeout(t);
  }, [value]);
  return (
    <div style={{ position: "relative", width: 180, height: 180, flexShrink: 0 }}>
      <svg width="180" height="180" style={{ transform: "rotate(-90deg)" }}>
        <circle cx="90" cy="90" r={r} fill="none" stroke="#1f2937" strokeWidth="8" />
        <circle cx="90" cy="90" r={r} fill="none" stroke={color} strokeWidth="8" strokeLinecap="round"
          strokeDasharray={circ} strokeDashoffset={dash}
          style={{ transition: "stroke-dashoffset 1.4s cubic-bezier(0.34,1.56,0.64,1)", filter: `drop-shadow(0 0 8px ${color})` }} />
      </svg>
      <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
        <span style={{ fontSize: 40, fontWeight: 900, color, fontFamily: "'Syne',sans-serif", lineHeight: 1 }}>{n}</span>
        <span style={{ fontSize: 11, color: "#6b7280", fontFamily: "'Syne',sans-serif", fontWeight: 600, letterSpacing: "0.1em" }}>OVERALL</span>
      </div>
    </div>
  );
}

export default function ResultsPage({ feedback, config, onRestart }: Props) {
  const vs = VERDICTS[feedback.verdict] ?? VERDICTS["Neutral"];
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!["Strong Hire", "Lean Hire"].includes(feedback.verdict)) return;
    const canvas = canvasRef.current; if (!canvas) return;
    canvas.width = window.innerWidth; canvas.height = window.innerHeight;
    const ctx = canvas.getContext("2d")!;
    const pieces = Array.from({ length: 80 }, () => ({
      x: Math.random() * canvas.width, y: -20,
      vx: (Math.random() - 0.5) * 3, vy: Math.random() * 3 + 1,
      size: Math.random() * 6 + 3,
      color: ["#4ade80","#2dd4bf","#818cf8","#fbbf24"][Math.floor(Math.random() * 4)],
      rot: Math.random() * 360, rotV: (Math.random() - 0.5) * 5,
    }));
    let frame: number; let tick = 0;
    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      pieces.forEach(p => {
        p.x += p.vx; p.y += p.vy; p.rot += p.rotV;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot * Math.PI / 180);
        ctx.fillStyle = p.color; ctx.fillRect(-p.size/2, -p.size/2, p.size, p.size); ctx.restore();
      });
      tick++; if (tick < 180) frame = requestAnimationFrame(draw); else ctx.clearRect(0,0,canvas.width,canvas.height);
    };
    const t = setTimeout(draw, 500);
    return () => { clearTimeout(t); cancelAnimationFrame(frame); };
  }, []);

  return (
    <div style={s.root}>
      <canvas ref={canvasRef} style={s.canvas} />
      <header style={s.header}>
        <div style={s.logo}>HireSense</div>
        <button style={s.restartBtn} onClick={onRestart}>↺ New Interview</button>
      </header>

      <div style={s.page}>
        {/* Hero */}
        <div style={{ display: "flex", alignItems: "center", gap: 28 }}>
          <div style={s.gradeRing}><span style={{ fontSize: 28, fontWeight: 900, color: "#fff" }}>{feedback.grade}</span></div>
          <div>
            <div style={{ fontSize: 32, fontWeight: 900, color: "#f3f4f6", lineHeight: 1.1 }}>{config.candidateName}</div>
            <div style={{ fontSize: 14, color: "#6b7280", marginTop: 4, marginBottom: 10 }}>{config.role}</div>
            <div style={{ display: "inline-block", fontSize: 12, fontWeight: 800, letterSpacing: "0.1em", padding: "5px 14px", borderRadius: 100, border: "1px solid", color: vs.color, background: vs.bg, borderColor: `${vs.color}44` }}>{feedback.verdict}</div>
          </div>
        </div>

        <div style={s.divider} />

        {/* Scores */}
        <div style={{ display: "flex", alignItems: "center", gap: 40, flexWrap: "wrap" as const }}>
          <Dial value={feedback.overall} />
          <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 14, minWidth: 280 }}>
            {Object.entries(feedback.scores).map(([k, v], i) => <Bar key={k} label={LABELS[k] ?? k} value={v} delay={400 + i * 150} />)}
          </div>
        </div>

        {/* Summary */}
        <div style={s.card}>
          <div style={s.label}>OVERALL ASSESSMENT</div>
          <p style={s.bodyText}>{feedback.summary}</p>
        </div>

        {/* Standout */}
        {feedback.standout_moment && (
          <div style={{ ...s.card, background: "rgba(129,140,248,0.04)", borderColor: "rgba(129,140,248,0.15)" }}>
            <div style={{ ...s.label, color: "#818cf8" }}>STANDOUT MOMENT</div>
            <p style={{ ...s.bodyText, fontStyle: "italic", color: "#c7d2fe" }}>"{feedback.standout_moment}"</p>
          </div>
        )}

        {/* Strengths & Improvements */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
          <div style={{ ...s.card, background: "rgba(74,222,128,0.03)", borderColor: "rgba(74,222,128,0.12)" }}>
            <div style={{ ...s.label, color: "#4ade80" }}>✓ STRENGTHS</div>
            <ul style={{ margin: 0, padding: 0, listStyle: "none", display: "flex", flexDirection: "column", gap: 10 }}>
              {feedback.strengths.map((t, i) => (
                <li key={i} style={{ display: "flex", gap: 10, fontSize: 13, color: "#d1d5db", lineHeight: 1.6, fontFamily: "'Lora',serif", alignItems: "flex-start" }}>
                  <span style={{ width: 6, height: 6, borderRadius: "50%", background: "#4ade80", flexShrink: 0, marginTop: 6 }} />{t}
                </li>
              ))}
            </ul>
          </div>
          <div style={{ ...s.card, background: "rgba(245,158,11,0.03)", borderColor: "rgba(245,158,11,0.12)" }}>
            <div style={{ ...s.label, color: "#f59e0b" }}>↑ AREAS TO IMPROVE</div>
            <ul style={{ margin: 0, padding: 0, listStyle: "none", display: "flex", flexDirection: "column", gap: 10 }}>
              {feedback.improvements.map((t, i) => (
                <li key={i} style={{ display: "flex", gap: 10, fontSize: 13, color: "#d1d5db", lineHeight: 1.6, fontFamily: "'Lora',serif", alignItems: "flex-start" }}>
                  <span style={{ width: 6, height: 6, borderRadius: "50%", background: "#f59e0b", flexShrink: 0, marginTop: 6 }} />{t}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div style={{ display: "flex", justifyContent: "center", paddingTop: 16 }}>
          <button style={s.ctaBtn} onClick={onRestart}>Practice again →</button>
        </div>
      </div>
    </div>
  );
}

const s: Record<string, React.CSSProperties> = {
  root: { minHeight: "100vh", background: "#050508", color: "#f3f4f6", fontFamily: "'Syne',sans-serif", position: "relative" },
  canvas: { position: "fixed", inset: 0, pointerEvents: "none", zIndex: 100 },
  header: { display: "flex", justifyContent: "space-between", alignItems: "center", padding: "16px 32px", borderBottom: "1px solid #0f172a", background: "rgba(5,5,8,0.9)", backdropFilter: "blur(20px)", position: "sticky", top: 0, zIndex: 50 },
  logo: { fontSize: 18, fontWeight: 800, background: "linear-gradient(135deg,#2dd4bf,#818cf8)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" },
  restartBtn: { fontSize: 12, fontWeight: 700, color: "#6b7280", background: "transparent", border: "1px solid #1f2937", borderRadius: 100, padding: "6px 14px", cursor: "pointer", fontFamily: "'Syne',sans-serif" },
  page: { maxWidth: 820, margin: "0 auto", padding: "48px 24px 80px", display: "flex", flexDirection: "column", gap: 32 },
  gradeRing: { width: 90, height: 90, borderRadius: "50%", background: "linear-gradient(135deg,#0d9488,#818cf8)", display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 0 40px rgba(13,148,136,0.3)", flexShrink: 0 },
  divider: { height: 1, background: "linear-gradient(90deg,transparent,#1f2937,transparent)" },
  card: { background: "rgba(255,255,255,0.02)", border: "1px solid #0f172a", borderRadius: 16, padding: "24px", display: "flex", flexDirection: "column", gap: 10 },
  label: { fontSize: 10, fontWeight: 800, letterSpacing: "0.15em", color: "#4b5563" },
  bodyText: { margin: 0, fontSize: 15, color: "#d1d5db", lineHeight: 1.75, fontFamily: "'Lora',serif" },
  ctaBtn: { background: "linear-gradient(135deg,#0d9488,#0891b2)", border: "none", borderRadius: 12, padding: "14px 36px", fontSize: 15, fontWeight: 700, color: "#fff", cursor: "pointer", fontFamily: "'Syne',sans-serif", boxShadow: "0 0 30px rgba(13,148,136,0.25)" },
};