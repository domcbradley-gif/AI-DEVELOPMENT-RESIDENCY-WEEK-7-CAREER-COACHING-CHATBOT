"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import type { OccupationFacts } from "@/lib/types";
import FactCard from "@/app/components/FactCard";
import { EDUCATION_OPTIONS, EXPERIENCE_OPTIONS, FIELD_OPTIONS } from "@/lib/filters";

export default function Browse() {
  const [education, setEducation] = useState("");
  const [experience, setExperience] = useState("");
  const [field, setField] = useState("");
  const [sort, setSort] = useState("pay");
  const [results, setResults] = useState<OccupationFacts[] | null>(null);
  const [loading, setLoading] = useState(false);

  async function find(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const r = await fetch("/api/filter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ education, experience, field, sort }),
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
    <div className="browse">
      <p className="browse-lead">
        Set what matters to you and I&apos;ll list real occupations from the data &mdash;
        with pay, outlook, education, and experience. All grounded; nothing invented.
      </p>

      <form className="filters" onSubmit={find}>
        <label className="filter">
          <span>Education</span>
          <select value={education} onChange={(e) => setEducation(e.target.value)}>
            <option value="">Any</option>
            {EDUCATION_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </label>

        <label className="filter">
          <span>Experience</span>
          <select value={experience} onChange={(e) => setExperience(e.target.value)}>
            <option value="">Any</option>
            {EXPERIENCE_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </label>

        <label className="filter">
          <span>Field</span>
          <select value={field} onChange={(e) => setField(e.target.value)}>
            <option value="">Any</option>
            {FIELD_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </label>

        <label className="filter">
          <span>Sort by</span>
          <select value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="pay">Highest pay</option>
            <option value="growth">Fastest growing</option>
          </select>
        </label>

        <button type="submit" className="send" disabled={loading}>
          {loading ? "Finding…" : "Find careers"}
        </button>
      </form>

      <div aria-live="polite">
        {loading && (
          <p className="status" role="status">
            Searching the data…
          </p>
        )}
        {results && !loading && results.length === 0 && (
          <p className="empty-lead">No occupations match those filters — try loosening one.</p>
        )}
        {results && !loading && results.length > 0 && (
          <>
            <p className="results-count">
              {results.length} occupation{results.length > 1 ? "s" : ""}
              {results.length === 24 ? "+" : ""} &middot;{" "}
              {sort === "growth" ? "fastest growing first" : "highest pay first"}
            </p>
            <div className="results">
              {results.map((r) => (
                <FactCard key={r.socCode} facts={r} />
              ))}
            </div>
          </>
        )}
      </div>

      <p className="browse-note">
        A remote/flexibility filter and an industry filter aren&apos;t here yet &mdash;
        O*NET doesn&apos;t have trustworthy data for those, and Quinn won&apos;t guess.
      </p>
    </div>
  );
}
