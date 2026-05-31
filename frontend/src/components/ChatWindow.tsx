// src/components/ChatWindow.tsx
import { useState, useEffect, useRef } from "react";
import { useChat, SessionConfig } from "../hooks/useChat";

interface Props {
  config: SessionConfig;
  onFeedback: (feedback: any) => void;
}

export default function ChatWindow({ config, onFeedback }: Props) {
  const { messages, streaming, startInterview, send, requestFeedback } = useChat(config);
  const [input, setInput] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);

  // Auto-start the interview when component mounts
  useEffect(() => {
    startInterview();
  }, []);

  // Auto-scroll to latest message
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = () => {
    if (!input.trim() || streaming) return;
    send(input.trim());
    setInput("");
  };

  const handleFeedback = async () => {
    const result = await requestFeedback();
    onFeedback(result);
  };

  return (
    <div className="flex flex-col h-full">
      {/* Message thread */}
      <div className="flex-1 overflow-y-auto px-4 py-6 space-y-4">
        {messages.map((msg, i) => (
          <div
            key={i}
            className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
          >
            <div
              className={`max-w-[75%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap
                ${msg.role === "user"
                  ? "bg-teal-600 text-white rounded-br-sm"
                  : "bg-zinc-800 text-zinc-100 rounded-bl-sm"
                }`}
            >
              {msg.content}
              {/* Blinking cursor while streaming the last assistant message */}
              {streaming && i === messages.length - 1 && msg.role === "assistant" && (
                <span className="inline-block w-2 h-4 ml-1 bg-teal-400 animate-pulse" />
              )}
            </div>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      {/* Input bar */}
      <div className="border-t border-zinc-700 px-4 py-3 flex gap-2">
        <input
          className="flex-1 bg-zinc-800 text-zinc-100 rounded-xl px-4 py-2 text-sm
                     placeholder-zinc-500 outline-none focus:ring-1 focus:ring-teal-500"
          placeholder="Type your answer…"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && handleSend()}
          disabled={streaming}
        />
        <button
          onClick={handleSend}
          disabled={streaming || !input.trim()}
          className="bg-teal-600 hover:bg-teal-500 disabled:opacity-40 text-white
                     rounded-xl px-4 py-2 text-sm font-medium transition-colors"
        >
          Send
        </button>
        <button
          onClick={handleFeedback}
          disabled={streaming || messages.length < 4}
          className="bg-zinc-700 hover:bg-zinc-600 disabled:opacity-40 text-zinc-200
                     rounded-xl px-4 py-2 text-sm font-medium transition-colors"
        >
          End & Review
        </button>
      </div>
    </div>
  );
}