import { useState, useEffect, useRef } from "react";
import type { SessionConfig } from "../hooks/useChat";

const DOMAINS = [
  { id: "Frontend", icon: "⬡", desc: "React, Vue, CSS, TypeScript" },
  { id: "Backend", icon: "◈", desc: "APIs, Databases, Architecture" },
  { id: "Full Stack", icon: "◉", desc: "End-to-end development" },
  { id: "Machine Learning", icon: "◆", desc: "Models, MLOps, Research" },
  { id: "Data Science", icon: "◎", desc: "Analytics, Pipelines, Insights" },
  { id: "DevOps / Cloud", icon: "▣", desc: "Infra, Kubernetes, CI/CD" },
  { id: "Mobile", icon: "◐", desc: "iOS, Android, React Native" },
  { id: "Cybersecurity", icon: "◑", desc: "Pen Testing, AppSec, Cloud Security" },
  { id: "Systems / Low-level", icon: "▤", desc: "C/C++, OS, Embedded" },
  { id: "Product / PM", icon: "◫", desc: "Roadmaps, Stakeholders, Strategy" },
];

const LEVELS = [
  { id: "fresher", label: "Fresh Graduate", years: "0 – 2 yrs", desc: "Building fundamentals, first roles, internships", color: "#4ade80" },
  { id: "mid", label: "Mid-Level", years: "2 – 5 yrs", desc: "Owning features, practical experience, growing scope", color: "#60a5fa" },
  { id: "senior", label: "Senior Engineer", years: "5 – 10 yrs", desc: "System design, technical leadership, cross-team impact", color: "#f59e0b" },
  { id: "principal", label: "Principal / Staff", years: "10+ yrs", desc: "Org-wide strategy, architectural direction, deep expertise", color: "#e879f9" },
];

interface Props {
  onStart: (config: SessionConfig) => void;
}

export default function LandingPage({ onStart }: Props) {
  const [step, setStep] = useState<"hero" | "name" | "domain" | "level" | "role" | "ready">("hero");
  const [name, setName] = useState("");
  const [domain, setDomain] = useState("");
  const [level, setLevel] = useState("");
  const [role, setRole] = useState("");
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      setMousePos({ x: (e.clientX / window.innerWidth - 0.5) * 2, y: (e.clientY / window.innerHeight - 0.5) * 2 });
    };
    window.addEventListener("mousemove", handler);
    return () => window.removeEventListener("mousemove", handler);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d")!;
    const resize = () => { canvas.width = window.innerWidth; canvas.height = window.innerHeight; };
    resize();
    window.addEventListener("resize", resize);

    const particles = Array.from({ length: 120 }, () => ({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      vx: (Math.random() - 0.5) * 0.3,
      vy: (Math.random() - 0.5) * 0.3,
      size: Math.random() * 1.5 + 0.3,
      opacity: Math.random() * 0.5 + 0.1,
      pulse: Math.random() * Math.PI * 2,
    }));

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const dx = particles[i].x - particles[j].x;
          const dy = particles[i].y - particles[j].y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 120) {
            ctx.beginPath();
            ctx.strokeStyle = `rgba(99,212,190,${0.08 * (1 - dist / 120)})`;
            ctx.lineWidth = 0.5;
            ctx.moveTo(particles[i].x, particles[i].y);
            ctx.lineTo(particles[j].x, particles[j].y);
            ctx.stroke();
          }
        }
      }
      particles.forEach((p) => {
        p.pulse += 0.02; p.x += p.vx; p.y += p.vy;
        if (p.x < 0) p.x = canvas.width;
        if (p.x > canvas.width) p.x = 0;
        if (p.y < 0) p.y = canvas.height;
        if (p.y > canvas.height) p.y = 0;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(99,212,190,${p.opacity * (0.7 + 0.3 * Math.sin(p.pulse))})`;
        ctx.fill();
      });
      animRef.current = requestAnimationFrame(draw);
    };
    draw();
    return () => { cancelAnimationFrame(animRef.current); window.removeEventListener("resize", resize); };
  }, []);

  const selectedLevel = LEVELS.find((l) => l.id === level);

  const s = styles;

  return (
    <div style={s.root}>
      <canvas ref={canvasRef} style={s.canvas} />
      <div style={{ ...s.orb, width: 600, height: 600, top: -100, left: -200, background: "radial-gradient(circle, rgba(20,184,166,0.12) 0%, transparent 70%)", transform: `translate(${mousePos.x * -20}px, ${mousePos.y * -20}px)` }} />
      <div style={{ ...s.orb, width: 500, height: 500, bottom: -100, right: -100, background: "radial-gradient(circle, rgba(139,92,246,0.1) 0%, transparent 70%)", transform: `translate(${mousePos.x * 15}px, ${mousePos.y * 15}px)` }} />

      <div style={s.content}>

        {step === "hero" && (
          <div style={s.heroSection}>
            <div style={s.badge}>AI-POWERED INTERVIEW TRAINING</div>
            <h1 style={s.heroTitle}>
              <span style={s.heroLine1}>Land your</span><br />
              <span style={s.heroLine2}>dream role.</span>
            </h1>
            <p style={s.heroSubtitle}>Practice with an AI interviewer that adapts to your level, domain, and growth areas — then gives you the honest feedback human interviewers never share.</p>
            <div style={s.statRow}>
              {["Fresh Grads", "Senior Engineers", "Career Switchers", "10x Engineers"].map(t => <span key={t} style={s.statPill}>{t}</span>)}
            </div>
            <button style={s.ctaBtn} onClick={() => setStep("name")}>Begin Interview <span>→</span></button>
          </div>
        )}

        {step === "name" && (
          <div style={s.stepSection}>
            <div style={s.stepNum}>01 / 04</div>
            <h2 style={s.stepTitle}>What should we call you?</h2>
            <p style={s.stepSub}>Your interviewer will address you by name throughout the session.</p>
            <input autoFocus style={s.input} placeholder="Your first name" value={name} onChange={e => setName(e.target.value)} onKeyDown={e => e.key === "Enter" && name.trim() && setStep("domain")} />
            <button style={{ ...s.nextBtn, opacity: name.trim() ? 1 : 0.4 }} disabled={!name.trim()} onClick={() => setStep("domain")}>Continue →</button>
          </div>
        )}

        {step === "domain" && (
          <div style={s.stepSection}>
            <div style={s.stepNum}>02 / 04</div>
            <h2 style={s.stepTitle}>Your domain?</h2>
            <p style={s.stepSub}>We'll tailor every question to your field.</p>
            <div style={s.domainGrid}>
              {DOMAINS.map(d => (
                <button key={d.id} style={{ ...s.domainCard, ...(domain === d.id ? s.domainSelected : {}) }} onClick={() => setDomain(d.id)}>
                  <span style={{ fontSize: 18, color: "#2dd4bf" }}>{d.icon}</span>
                  <span style={{ fontSize: 13, fontWeight: 700, color: "#e5e7eb" }}>{d.id}</span>
                  <span style={{ fontSize: 11, color: "#6b7280" }}>{d.desc}</span>
                </button>
              ))}
            </div>
            <button style={{ ...s.nextBtn, opacity: domain ? 1 : 0.4 }} disabled={!domain} onClick={() => setStep("level")}>Continue →</button>
          </div>
        )}

        {step === "level" && (
          <div style={s.stepSection}>
            <div style={s.stepNum}>03 / 04</div>
            <h2 style={s.stepTitle}>Experience level?</h2>
            <p style={s.stepSub}>This sets the interview difficulty and question depth.</p>
            <div style={s.levelGrid}>
              {LEVELS.map(l => (
                <button key={l.id} style={{ ...s.levelCard, ...(level === l.id ? { ...s.levelSelected, borderColor: l.color } : {}) }} onClick={() => setLevel(l.id)}>
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span style={{ fontSize: 15, fontWeight: 800, color: "#e5e7eb" }}>{l.label}</span>
                    <span style={{ fontSize: 11, fontWeight: 700, color: l.color }}>{l.years}</span>
                  </div>
                  <span style={{ fontSize: 12, color: "#6b7280", lineHeight: 1.5 }}>{l.desc}</span>
                  {level === l.id && <div style={{ width: 6, height: 6, borderRadius: "50%", background: l.color, position: "absolute" as const, top: 14, right: 14 }} />}
                </button>
              ))}
            </div>
            <button style={{ ...s.nextBtn, opacity: level ? 1 : 0.4 }} disabled={!level} onClick={() => setStep("role")}>Continue →</button>
          </div>
        )}

        {step === "role" && (
          <div style={s.stepSection}>
            <div style={s.stepNum}>04 / 04</div>
            <h2 style={s.stepTitle}>What role are you targeting?</h2>
            <p style={s.stepSub}>Be specific — e.g. "Senior React Engineer at a startup" or "ML Engineer, FAANG"</p>
            <input autoFocus style={s.input} placeholder={`${domain} Engineer`} value={role} onChange={e => setRole(e.target.value)} onKeyDown={e => e.key === "Enter" && setStep("ready")} />
            <div style={{ display: "flex", gap: 10 }}>
              <button style={{ ...s.nextBtn, background: "transparent", border: "1px solid #374151", color: "#9ca3af" }} onClick={() => setStep("ready")}>Skip</button>
              <button style={s.nextBtn} onClick={() => setStep("ready")}>Continue →</button>
            </div>
          </div>
        )}

        {step === "ready" && (
          <div style={{ ...s.stepSection, alignItems: "center", textAlign: "center" as const }}>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.15em", color: "#818cf8", background: "rgba(129,140,248,0.08)", border: "1px solid rgba(129,140,248,0.2)", padding: "6px 14px", borderRadius: 100 }}>Ready when you are</div>
            <h2 style={{ ...s.stepTitle, textAlign: "center" as const }}>Your session is set, <span style={{ color: "#2dd4bf" }}>{name}</span>.</h2>
            <div style={s.summaryCard}>
              {[["Domain", domain, "#e5e7eb"], ["Level", selectedLevel?.label ?? level, selectedLevel?.color ?? "#e5e7eb"], ["Role", role || `${domain} Engineer`, "#e5e7eb"]].map(([k, v, c]) => (
                <div key={k as string} style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={{ fontSize: 12, color: "#6b7280", fontWeight: 600 }}>{k}</span>
                  <span style={{ fontSize: 14, fontWeight: 700, color: c as string }}>{v}</span>
                </div>
              ))}
            </div>
            <p style={{ color: "#6b7280", fontSize: 14, maxWidth: 400, lineHeight: 1.6, margin: 0 }}>Your interviewer doesn't know you're practicing. Treat this like the real thing. You can pause and ask questions at any time.</p>
            <button style={s.ctaBtn} onClick={() => onStart({ candidateName: name, role: role || `${domain} Engineer`, level, domain })}>Enter the Interview →</button>
          </div>
        )}

      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  root: { minHeight: "100vh", background: "#050508", color: "#f3f4f6", position: "relative", overflow: "hidden", display: "flex", alignItems: "center", justifyContent: "center" },
  canvas: { position: "fixed", inset: 0, pointerEvents: "none", zIndex: 0 },
  orb: { position: "fixed", borderRadius: "50%", pointerEvents: "none", zIndex: 0, transition: "transform 0.1s ease-out" },
  content: { position: "relative", zIndex: 10, width: "100%", maxWidth: 900, padding: "40px 24px", minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center" },
  heroSection: { display: "flex", flexDirection: "column", gap: 24, maxWidth: 700 },
  badge: { fontSize: 11, fontWeight: 700, letterSpacing: "0.15em", color: "#2dd4bf", background: "rgba(45,212,191,0.08)", border: "1px solid rgba(45,212,191,0.2)", padding: "6px 14px", borderRadius: 100, alignSelf: "flex-start" },
  heroTitle: { margin: 0, fontFamily: "'Syne', sans-serif", fontWeight: 800, lineHeight: 1.0 },
  heroLine1: { fontSize: "clamp(52px,8vw,96px)", color: "#e5e7eb" },
  heroLine2: { fontSize: "clamp(52px,8vw,96px)", background: "linear-gradient(135deg,#2dd4bf 0%,#818cf8 100%)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" },
  heroSubtitle: { fontSize: 18, color: "#9ca3af", lineHeight: 1.7, maxWidth: 520, margin: 0 },
  statRow: { display: "flex", flexWrap: "wrap" as const, gap: 8 },
  statPill: { fontSize: 12, color: "#6b7280", border: "1px solid #1f2937", padding: "5px 12px", borderRadius: 100 },
  ctaBtn: { display: "inline-flex", alignItems: "center", gap: 10, background: "linear-gradient(135deg,#0d9488,#0891b2)", color: "#fff", border: "none", borderRadius: 12, padding: "16px 32px", fontSize: 16, fontWeight: 700, fontFamily: "'Syne',sans-serif", cursor: "pointer", boxShadow: "0 0 40px rgba(13,148,136,0.3)", alignSelf: "flex-start" },
  stepSection: { display: "flex", flexDirection: "column", gap: 20, width: "100%", maxWidth: 700 },
  stepNum: { fontSize: 11, fontWeight: 700, letterSpacing: "0.15em", color: "#4b5563" },
  stepTitle: { fontSize: "clamp(28px,4vw,44px)", fontWeight: 800, margin: 0, color: "#f3f4f6", fontFamily: "'Syne',sans-serif", lineHeight: 1.1 },
  stepSub: { color: "#6b7280", fontSize: 15, margin: 0, lineHeight: 1.6 },
  input: { background: "rgba(255,255,255,0.03)", border: "1px solid #1f2937", borderRadius: 12, padding: "16px 20px", fontSize: 20, color: "#f3f4f6", fontFamily: "'Syne',sans-serif", fontWeight: 600, outline: "none", width: "100%", boxSizing: "border-box" as const },
  nextBtn: { background: "rgba(45,212,191,0.1)", border: "1px solid rgba(45,212,191,0.3)", color: "#2dd4bf", borderRadius: 10, padding: "12px 24px", fontSize: 14, fontWeight: 700, fontFamily: "'Syne',sans-serif", cursor: "pointer", alignSelf: "flex-start" },
  domainGrid: { display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(190px,1fr))", gap: 10 },
  domainCard: { display: "flex", flexDirection: "column" as const, gap: 4, background: "rgba(255,255,255,0.02)", border: "1px solid #1f2937", borderRadius: 12, padding: "14px 16px", cursor: "pointer", textAlign: "left" as const, fontFamily: "'Syne',sans-serif" },
  domainSelected: { background: "rgba(45,212,191,0.08)", borderColor: "rgba(45,212,191,0.4)" },
  levelGrid: { display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(280px,1fr))", gap: 12 },
  levelCard: { display: "flex", flexDirection: "column" as const, gap: 6, background: "rgba(255,255,255,0.02)", border: "1px solid #1f2937", borderRadius: 14, padding: "18px 20px", cursor: "pointer", textAlign: "left" as const, position: "relative" as const, fontFamily: "'Syne',sans-serif" },
  levelSelected: { background: "rgba(255,255,255,0.04)" },
  summaryCard: { background: "rgba(255,255,255,0.03)", border: "1px solid #1f2937", borderRadius: 16, padding: "20px 24px", display: "flex", flexDirection: "column" as const, gap: 12, width: "100%", maxWidth: 420 },
};