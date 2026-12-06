"use client";

import { useRef, useState } from "react";
import type { FormEvent } from "react";
import type { ChatResponse, Citation } from "@/lib/types";

type Msg = {
  role: "user" | "assistant";
  text: string;
  citations?: Citation[];
  grounded?: boolean;
};

const EXAMPLES = [
  "What does a UX designer do day-to-day?",
  "What skills do I need to become a nurse?",
  "What careers fit someone who likes working outdoors?",
];

export default function Chat() {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  async function send(text: string) {
    const q = text.trim();
    if (!q || loading) return;
    setMessages((m) => [...m, { role: "user", text: q }]);
    setInput("");
    setLoading(true);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: q }),
      });
      const data = (await res.json()) as ChatResponse & { error?: string };
      const answerText = data.error ?? data.answer;
      setMessages((m) => [
        ...m,
        {
          role: "assistant",
          text: answerText,
          citations: data.citations,
          grounded: data.grounded,
        },
      ]);
    } catch {
      setMessages((m) => [
        ...m,
        { role: "assistant", text: "Sorry, something went wrong. Please try again." },
      ]);
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    send(input);
  }

  return (
    <div className="chat">
      <div className="transcript" role="log" aria-label="Conversation" aria-live="polite">
        {messages.length === 0 && (
          <div className="empty">
            <p>
              Ask about any career and I&apos;ll answer only from U.S. Department of Labor
              O*NET data, naming the occupation behind every answer.
            </p>
            <ul className="examples">
              {EXAMPLES.map((ex) => (
                <li key={ex}>
                  <button type="button" className="example" onClick={() => send(ex)}>
                    {ex}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
        {messages.map((m, i) => (
          <div key={i} className={`msg msg-${m.role}`}>
            <span className="who">{m.role === "user" ? "You" : "Coach"}</span>
            <p className="text">{m.text}</p>
            {m.role === "assistant" && m.citations && m.citations.length > 0 && (
              <p className="citations">
                Based on:{" "}
                {m.citations.map((c) => `${c.title} (SOC ${c.socCode})`).join(", ")}
              </p>
            )}
          </div>
        ))}
        {loading && (
          <p className="status" role="status">
            Thinking&hellip;
          </p>
        )}
      </div>

      <form className="composer" onSubmit={onSubmit}>
        <label htmlFor="q" className="sr-only">
          Ask a career question
        </label>
        <input
          id="q"
          ref={inputRef}
          className="input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about a career&hellip;"
          autoComplete="off"
          disabled={loading}
        />
        <button type="submit" className="send" disabled={loading || !input.trim()}>
          {loading ? "Sending…" : "Send"}
        </button>
      </form>
    </div>
  );
}
