"use client";

import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import type { FormEvent } from "react";
import type { ChatResponse, Citation, OccupationFacts } from "@/lib/types";
import OwlMark from "@/app/components/OwlMark";
import FactCard from "@/app/components/FactCard";

type Msg = {
  role: "user" | "assistant";
  text: string;
  citations?: Citation[];
  grounded?: boolean;
  primary?: OccupationFacts;
  comparison?: OccupationFacts[];
  relatedRoles?: Citation[];
};

const EXAMPLES = [
  { cat: "Day-to-day", q: "What does a UX designer do all day?" },
  { cat: "Pay", q: "How much do registered nurses make?" },
  { cat: "Job outlook", q: "Is graphic design growing or shrinking?" },
  { cat: "Skills & education", q: "What do I need to become an electrician?" },
  { cat: "Compare roles", q: "Compare registered nurses and software developers" },
  { cat: "What fits me", q: "What careers suit someone who likes working outdoors?" },
];

// Minimal, dependency-free Markdown rendering for Quinn's answers: bold,
// headings, and bullet / numbered lists. Plain text otherwise.
function MdInline({ text }: { text: string }) {
  const parts = text.split(/\*\*/);
  return (
    <>
      {parts.map((p, i) => (i % 2 === 1 ? <strong key={i}>{p}</strong> : <span key={i}>{p}</span>))}
    </>
  );
}

function MarkdownLite({ text }: { text: string }) {
  const lines = text.split(/\r?\n/);
  const blocks: ReactNode[] = [];
  let para: string[] = [];
  let list: { ordered: boolean; items: string[] } | null = null;
  let k = 0;
  const flushPara = () => {
    if (para.length) {
      blocks.push(
        <p key={k++} className="text">
          <MdInline text={para.join(" ")} />
        </p>
      );
      para = [];
    }
  };
  const flushList = () => {
    if (list) {
      const items = list.items.map((it, i) => (
        <li key={i}>
          <MdInline text={it} />
        </li>
      ));
      blocks.push(
        list.ordered ? <ol key={k++}>{items}</ol> : <ul key={k++}>{items}</ul>
      );
      list = null;
    }
  };
  for (const raw of lines) {
    const line = raw.trim();
    const h = line.match(/^#{1,6}\s+(.*)$/);
    const b = line.match(/^[-*]\s+(.*)$/);
    const o = line.match(/^\d+\.\s+(.*)$/);
    if (line === "") {
      flushPara();
      flushList();
    } else if (h) {
      flushPara();
      flushList();
      blocks.push(
        <p key={k++} className="md-h">
          <MdInline text={h[1]} />
        </p>
      );
    } else if (b) {
      flushPara();
      if (!list || list.ordered) {
        flushList();
        list = { ordered: false, items: [] };
      }
      list.items.push(b[1]);
    } else if (o) {
      flushPara();
      if (!list || !list.ordered) {
        flushList();
        list = { ordered: true, items: [] };
      }
      list.items.push(o[1]);
    } else {
      flushList();
      para.push(line);
    }
  }
  flushPara();
  flushList();
  return <div className="answer">{blocks}</div>;
}

export default function Chat() {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, loading]);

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
      setMessages((m) => [
        ...m,
        {
          role: "assistant",
          text: data.error ?? data.answer,
          citations: data.citations,
          grounded: data.grounded,
          primary: data.primary,
          comparison: data.comparison,
          relatedRoles: data.relatedRoles,
        },
      ]);
    } catch {
      setMessages((m) => [
        ...m,
        {
          role: "assistant",
          text: "Sorry — I couldn't reach my data just now. Please try again in a moment.",
        },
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
      <div
        className="transcript"
        role="log"
        aria-label="Conversation with Quinn"
        aria-live="polite"
      >
        {messages.length === 0 && !loading && (
          <div className="empty">
            <p className="empty-lead">
              Ask what a job involves, the skills and education, the pay, whether it&apos;s
              growing, or how to break in &mdash; you can even compare two roles. Try one:
            </p>
            <ul className="examples">
              {EXAMPLES.map((ex) => (
                <li key={ex.q}>
                  <button type="button" className="example" onClick={() => send(ex.q)}>
                    <span className="example-cat">{ex.cat}</span>
                    <span className="example-q">{ex.q}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        {messages.map((m, i) => (
          <div key={i} className={`msg msg-${m.role}`}>
            <div className={`avatar avatar-${m.role}`} aria-hidden="true">
              {m.role === "user" ? "You" : <OwlMark size={26} />}
            </div>
            <div className="bubble">
              <span className="who">{m.role === "user" ? "You" : "Quinn"}</span>
              {m.role === "assistant" ? (
                <MarkdownLite text={m.text} />
              ) : (
                <p className="text">{m.text}</p>
              )}
              {m.role === "assistant" && m.comparison && m.comparison.length === 2 && (
                <div className="compare">
                  {m.comparison.map((f) => (
                    <FactCard key={f.socCode} facts={f} />
                  ))}
                </div>
              )}
              {m.role === "assistant" && !m.comparison && m.primary && (
                <FactCard facts={m.primary} />
              )}
              {m.role === "assistant" && m.citations && m.citations.length > 0 && (
                <div className="sources">
                  <span className="sources-label">
                    {m.citations.length > 1 ? "Sources" : "Source"}
                  </span>
                  <ul className="chips">
                    {m.citations.map((c) => (
                      <li key={c.socCode} className="chip">
                        {c.title}
                        {c.socCode && <span className="chip-soc">{c.socCode}</span>}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {m.role === "assistant" && m.relatedRoles && m.relatedRoles.length > 0 && (
                <div className="related">
                  <span className="related-label">Careers like this</span>
                  <ul className="related-chips">
                    {m.relatedRoles.map((c) => (
                      <li key={c.socCode}>
                        <button
                          type="button"
                          className="related-chip"
                          onClick={() => send(`Tell me about ${c.title}`)}
                        >
                          {c.title}
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        ))}

        {loading && (
          <div className="msg msg-assistant">
            <div className="avatar avatar-assistant" aria-hidden="true">
              <OwlMark size={26} />
            </div>
            <div className="bubble">
              <span className="who">Quinn</span>
              <p className="typing" role="status" aria-label="Quinn is thinking">
                <span></span>
                <span></span>
                <span></span>
              </p>
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>

      <form className="composer" onSubmit={onSubmit}>
        <label htmlFor="q" className="sr-only">
          Ask Quinn a career question
        </label>
        <input
          id="q"
          ref={inputRef}
          className="input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask Quinn about a career…"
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
