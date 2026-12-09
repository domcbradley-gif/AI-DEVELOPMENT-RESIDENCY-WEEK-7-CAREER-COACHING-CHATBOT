"use client";

import { useState } from "react";
import type { OccupationFacts } from "@/lib/types";
import FactCard from "@/app/components/FactCard";
import { INTEREST_OPTIONS } from "@/lib/interests";
import { EDUCATION_CEILING, EXPERIENCE_CEILING } from "@/lib/filters";

export default function Fit() {
  const [selected, setSelected] = useState<string[]>([]);
  const [educationMax, setEducationMax] = useState("any");
  const [experienceMax, setExperienceMax] = useState("any");
  const [results, setResults] = useState<OccupationFacts[] | null>(null);
  const [loading, setLoading] = useState(false);

  function toggle(v: string) {
    setSelected((s) =>
      s.includes(v) ? s.filter((x) => x !== v) : s.length >= 3 ? s : [...s, v]
    );
  }

  async function show() {
    if (selected.length === 0) return;
    setLoading(true);
    try {
      const r = await fetch("/api/fit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ interests: selected, educationMax, experienceMax }),
      });
      const j = (await r.json()) as { results?: OccupationFacts[] };
      setResults(j.results ?? []);
    } catch {
      setResults([]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fit">
      <p className="browse-lead">
        Pick what you enjoy (up to 3), then set what&apos;s realistic for you, and I&apos;ll
        show occupations whose day-to-day work tends to match &mdash; ranked by fit.
        Grounded in O*NET interest data, not a personality test.
      </p>

      <div className="interest-grid" role="group" aria-label="What you enjoy">
        {INTEREST_OPTIONS.map((o) => {
          const on = selected.includes(o.value);
          return (
            <button
              key={o.value}
              type="button"
              aria-pressed={on}
              className={`interest ${on ? "interest-on" : ""}`}
              onClick={() => toggle(o.value)}
            >
              <span className="interest-label">{o.label}</span>
              <span className="interest-desc">{o.desc}</span>
            </button>
          );
        })}
      </div>

      <div className="filters fit-constraints">
        <label className="filter">
          <span>Training you can take on</span>
          <select value={educationMax} onChange={(e) => setEducationMax(e.target.value)}>
            {EDUCATION_CEILING.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
        <label className="filter">
          <span>Experience you have</span>
          <select value={experienceMax} onChange={(e) => setExperienceMax(e.target.value)}>
            {EXPERIENCE_CEILING.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <button
        type="button"
        className="send fit-go"
        disabled={loading || selected.length === 0}
        onClick={show}
      >
        {loading ? "Finding…" : selected.length === 0 ? "Pick at least one" : "Show what fits me"}
      </button>

      <div aria-live="polite">
        {loading && (
          <p className="status" role="status">
            Matching your interests…
          </p>
        )}
        {results && !loading && results.length === 0 && (
          <p className="empty-lead">No matches &mdash; try a different mix.</p>
        )}
        {results && !loading && results.length > 0 && (
          <>
            <p className="results-count">
              {results.length} occupation{results.length > 1 ? "s" : ""} that fit &middot; best
              match first
            </p>
            <div className="results">
              {results.map((r) => (
                <FactCard key={r.socCode} facts={r} />
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
