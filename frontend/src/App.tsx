import { useState } from "react";
import LandingPage from "./pages/LandingPage";
import InterviewPage from "./pages/InterviewPage";
import ResultsPage from "./pages/ResultsPage";
import type { SessionConfig, FeedbackResult } from "./hooks/useChat";

type Screen = "landing" | "interview" | "results";

export default function App() {
  const [screen, setScreen] = useState<Screen>("landing");
  const [config, setConfig] = useState<SessionConfig | null>(null);
  const [feedback, setFeedback] = useState<FeedbackResult | null>(null);

  const handleStart = (cfg: SessionConfig) => {
    setConfig(cfg);
    setScreen("interview");
  };

  const handleEnd = (fb: FeedbackResult) => {
    setFeedback(fb);
    setScreen("results");
  };

  const handleRestart = () => {
    setConfig(null);
    setFeedback(null);
    setScreen("landing");
  };

  return (
    <div style={{ fontFamily: "'Syne', sans-serif" }}>
      {screen === "landing" && <LandingPage onStart={handleStart} />}
      {screen === "interview" && config && (
        <InterviewPage config={config} onEnd={handleEnd} />
      )}
      {screen === "results" && feedback && config && (
        <ResultsPage feedback={feedback} config={config} onRestart={handleRestart} />
      )}
    </div>
  );
}