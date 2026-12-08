"use client";

import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import type { FormEvent } from "react";
import type { ChatResponse, Citation, OccupationFacts } from "@/lib/types";
import OwlMark from "@/app/components/OwlMark";

type Msg = {
  role: "user" | "assistant";
  text: string;
  citations?: Citation[];
  grounded?: boolean;
  primary?: OccupationFacts;
  comparison?: OccupationFacts[];
};

const EXAMPLES = [
  "What does a UX designer do all day?",
  "How much do registered nurses make?",
  "What careers suit someone who likes working outdoors?",
  "I'm changing careers — tell me about becoming an electrician.",
];

// Pull a direction + concise label out of the BLS outlook sentence so the
// fact card can colour it and keep it short.
function parseOutlook(s?: string) {
  if (!s) return null;
  const m = s.match(/([+-]?\d+(?:\.\d+)?)%/);
  const pct = m ? parseFloat(m[1]) : null;
  const label = (s.match(/\(([^;)]+)/)?.[1] ?? "").trim();
  let dir: "grow" | "flat" | "decline" = "flat";
  if (pct != null) dir = pct >= 1.5 ? "grow" : pct <= -1 ? "decline" : "flat";
  const pctStr = pct == null ? "" : `${pct > 0 ? "+" : ""}${pct}%`;
  return { pctStr, label, dir };
}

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

function FactCard({ facts }: { facts: OccupationFacts }) {
  const hasWage = typeof facts.medianWage === "number";
  const ol = parseOutlook(facts.outlook);
  const hasEdu = !!facts.education;
  if (!hasWage && !ol && !hasEdu) return null;

  return (
    <section className="factcard" aria-label={`Key facts for ${facts.title}`}>
      <h3 className="factcard-title">
        {facts.title} <span className="soc">SOC {facts.socCode}</span>
      </h3>
      <dl className="facts">
        {hasWage && (
          <div className="fact">
            <dt>Median pay</dt>
            <dd className="pay">
              ${facts.medianWage!.toLocaleString("en-US")}
              <span className="unit"> / year</span>
            </dd>
          </div>
        )}
        {ol && (
          <div className="fact">
            <dt>Job outlook</dt>
            <dd>
              <span className={`pill pill-${ol.dir}`}>{ol.pctStr || ol.label}</span>
              {ol.label && <span className="outlook-label">{ol.label} · by 2035</span>}
            </dd>
          </div>
        )}
        {hasEdu && (
          <div className="fact">
            <dt>Typical education</dt>
            <dd>{facts.education}</dd>
          </div>
        )}
      </dl>
      <p className="factcard-note">U.S. Bureau of Labor Statistics, 2025–35 projections</p>
    </section>
  );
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
            <p className="empty-lead">Not sure where to start? Try one of these:</p>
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
