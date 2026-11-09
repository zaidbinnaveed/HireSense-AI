import { useState, useCallback, useRef } from "react";

export interface Message {
  role: "user" | "assistant";
  content: string;
}

export interface SessionConfig {
  candidateName: string;
  role: string;
  level: string;
  domain: string;
}

export interface FeedbackResult {
  scores: {
    technical_depth: number;
    communication: number;
    problem_solving: number;
    confidence: number;
    relevance: number;
  };
  overall: number;
  grade: string;
  verdict: string;
  strengths: string[];
  improvements: string[];
  standout_moment: string;
  summary: string;
}

const API = import.meta.env.VITE_API_URL ?? "http://localhost:8000";

export function useChat(config: SessionConfig) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [streaming, setStreaming] = useState(false);
  const [feedback, setFeedback] = useState<FeedbackResult | null>(null);
  const [loadingFeedback, setLoadingFeedback] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const messagesRef = useRef<Message[]>([]);

  const updateMessages = (msgs: Message[] | ((prev: Message[]) => Message[])) => {
    setMessages((prev) => {
      const next = typeof msgs === "function" ? msgs(prev) : msgs;
      messagesRef.current = next;
      return next;
    });
  };

  const sendMessage = useCallback(
    async (userText: string, baseHistory?: Message[]) => {
      const history = baseHistory ?? messagesRef.current;
      const newHistory: Message[] = userText.trim()
        ? [...history, { role: "user", content: userText }]
        : history;

      if (userText.trim()) {
        updateMessages(newHistory);
      }

      setStreaming(true);
      abortRef.current = new AbortController();

      // Add empty assistant message
      updateMessages((prev) => [...prev, { role: "assistant", content: "" }]);
      const assistantIndex = newHistory.length;

      try {
        const res = await fetch(`${API}/chat/stream`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: abortRef.current.signal,
          body: JSON.stringify({
            messages: newHistory,
            candidate_name: config.candidateName,
            role: config.role,
            level: config.level,
            domain: config.domain,
          }),
        });

        if (!res.ok || !res.body) {
          console.error("Stream response error", res.status);
          setStreaming(false);
          return;
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let assistantText = "";
        let buffer = "";

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });

          // Split on newlines and process complete lines
          const lines = buffer.split("\n");
          // Keep the last (potentially incomplete) line in the buffer
          buffer = lines.pop() ?? "";

          for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed.startsWith("data:")) continue;

            const payload = trimmed.slice(5).trim();
            if (payload === "[DONE]") break;
            if (!payload) continue;

            try {
              const parsed = JSON.parse(payload);
              if (parsed.text) {
                assistantText += parsed.text;
                updateMessages((prev) => {
                  const updated = [...prev];
                  updated[assistantIndex] = {
                    role: "assistant",
                    content: assistantText,
                  };
                  return updated;
                });
              }
            } catch {
              // skip malformed chunk
            }
          }
        }

        // Process any remaining buffer
        if (buffer.trim().startsWith("data:")) {
          const payload = buffer.trim().slice(5).trim();
          if (payload && payload !== "[DONE]") {
            try {
              const parsed = JSON.parse(payload);
              if (parsed.text) {
                assistantText += parsed.text;
                updateMessages((prev) => {
                  const updated = [...prev];
                  updated[assistantIndex] = {
                    role: "assistant",
                    content: assistantText,
                  };
                  return updated;
                });
              }
            } catch {}
          }
        }
      } catch (err: any) {
        if (err.name !== "AbortError") console.error("Stream error:", err);
      } finally {
        setStreaming(false);
      }
    },
    [config]
  );

  const startInterview = useCallback(async () => {
    updateMessages([]);
    setFeedback(null);
    await sendMessage("", []);
  }, [sendMessage]);

  const send = useCallback(
    (text: string) => sendMessage(text),
    [sendMessage]
  );

  const stopStreaming = () => abortRef.current?.abort();

  const requestFeedback = useCallback(async () => {
    setLoadingFeedback(true);
    try {
      const res = await fetch(`${API}/feedback`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: messagesRef.current,
          candidate_name: config.candidateName,
          role: config.role,
          level: config.level,
          domain: config.domain,
        }),
      });
      const data: FeedbackResult = await res.json();
      setFeedback(data);
      return data;
    } finally {
      setLoadingFeedback(false);
    }
  }, [config]);

  return {
    messages,
    streaming,
    feedback,
    loadingFeedback,
    startInterview,
    send,
    stopStreaming,
    requestFeedback,
  };
}