"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import type { OccupationFacts } from "@/lib/types";
import FactCard from "@/app/components/FactCard";
import AddSkillButton from "@/app/components/AddSkillButton";

type BridgeResult = {
  current?: { socCode: string; title: string };
  target?: OccupationFacts;
  shared?: string[];
  toBuild?: string[];
  error?: string;
};

export default function Bridge() {
  const [current, setCurrent] = useState("");
  const [target, setTarget] = useState("");
  const [res, setRes] = useState<BridgeResult | null>(null);
  const [loading, setLoading] = useState(false);

  async function go(e: FormEvent) {
    e.preventDefault();
    if (!current.trim() || !target.trim()) return;
    setLoading(true);
    try {
      const r = await fetch("/api/bridge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ current, target }),
      });
      setRes((await r.json()) as BridgeResult);
    } catch {
      setRes({ error: "Something went wrong. Please try again." });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="bridge">
      <p className="browse-lead">
        Tell me the role you&apos;re coming from and the one you&apos;re aiming for.
        I&apos;ll show which skills carry over and which to build.
      </p>

      <form className="bridge-form" onSubmit={go}>
        <label className="filter bridge-input">
          <span>Your current (or past) role</span>
          <input
            className="input"
            value={current}
            onChange={(e) => setCurrent(e.target.value)}
            placeholder="e.g. teacher"
            autoComplete="off"
          />
        </label>
        <span className="bridge-arrow" aria-hidden="true">&rarr;</span>
        <label className="filter bridge-input">
          <span>Role you want to move into</span>
          <input
            className="input"
            value={target}
            onChange={(e) => setTarget(e.target.value)}
            placeholder="e.g. UX designer"
            autoComplete="off"
          />
        </label>
        <button
          type="submit"
          className="send"
          disabled={loading || !current.trim() || !target.trim()}
        >
          {loading ? "Checking…" : "See what transfers"}
        </button>
      </form>

      <div aria-live="polite">
        {loading && (
          <p className="status" role="status">
            Comparing skills…
          </p>
        )}
        {res?.error && <p className="empty-lead">{res.error}</p>}
        {res && !res.error && res.target && (
          <div className="bridge-result">
            <p className="bridge-heading">
              From <b>{res.current?.title}</b> to <b>{res.target.title}</b>
            </p>
            <div className="bridge-cols">
              <div className="bridge-col">
                <span className="conditions-label">
                  Skills that carry over ({res.shared?.length ?? 0})
                </span>
                {res.shared && res.shared.length > 0 ? (
                  <ul className="skill-list carry">
                    {res.shared.map((s, i) => (
                      <li key={i}>{s}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="empty-lead">
                    No direct overlap in the top skills &mdash; this is a bigger jump.
                  </p>
                )}
              </div>
              <div className="bridge-col">
                <span className="conditions-label">Skills to build ({res.toBuild?.length ?? 0})</span>
                <ul className="skill-list build">
                  {(res.toBuild ?? []).map((s, i) => (
                    <li key={i} className="skill-row">
                      <span>{s}</span>
                      <AddSkillButton name={s} />
                    </li>
                  ))}
                </ul>
              </div>
            </div>
            <FactCard facts={res.target} />
          </div>
        )}
      </div>
    </div>
  );
}
