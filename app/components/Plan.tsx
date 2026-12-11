"use client";

import { useEffect, useRef, useState } from "react";
import FactCard from "@/app/components/FactCard";
import {
  type Plan as PlanType,
  emptyPlan,
  loadPlan,
  savePlan,
  uid,
  exportMarkdown,
  exportBackup,
  parseBackup,
} from "@/lib/plan";

export default function Plan() {
  const [plan, setPlan] = useState<PlanType>(emptyPlan());
  const [ready, setReady] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  // drafting state
  const [kind, setKind] = useState<"resume" | "cover">("resume");
  const [role, setRole] = useState("");
  const [bg, setBg] = useState("");
  const [draft, setDraft] = useState("");
  const [drafting, setDrafting] = useState(false);
  const [draftErr, setDraftErr] = useState("");
  const [stepText, setStepText] = useState("");

  useEffect(() => {
    const p = loadPlan();
    setPlan(p);
    if (p.careers[0]) setRole(p.careers[0].title);
    setReady(true);
  }, []);

  function update(mut: (p: PlanType) => void) {
    setPlan((prev) => {
      const next: PlanType = JSON.parse(JSON.stringify(prev));
      mut(next);
      savePlan(next);
      return next;
    });
  }

  async function generate() {
    if (!role.trim() || drafting) return;
    setDrafting(true);
    setDraft("");
    setDraftErr("");
    try {
      const r = await fetch("/api/draft", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind, role, background: bg }),
      });
      const j = await r.json();
      if (j.error) setDraftErr(j.error);
      else setDraft(j.answer ?? "");
    } catch {
      setDraftErr("Something went wrong. Please try again.");
    } finally {
      setDrafting(false);
    }
  }

  function saveDraft() {
    if (!draft.trim()) return;
    update((p) =>
      p.documents.unshift({
        id: uid(),
        kind,
        title: role.trim() || "Untitled",
        content: draft,
        when: new Date().toLocaleDateString(),
      })
    );
    setDraft("");
  }

  function onImport(file: File) {
    const reader = new FileReader();
    reader.onload = () => {
      const p = parseBackup(String(reader.result ?? ""));
      if (!p) {
        alert("That doesn't look like a Quinn plan backup.");
        return;
      }
      if (
        plan.careers.length + plan.skills.length + plan.documents.length > 0 &&
        !window.confirm("Replace your current plan with this backup?")
      )
        return;
      savePlan(p);
      setPlan(p);
    };
    reader.readAsText(file);
  }

  if (!ready) return null;

  const isEmpty =
    plan.careers.length === 0 &&
    plan.skills.length === 0 &&
    plan.steps.length === 0 &&
    plan.documents.length === 0 &&
    !plan.notes.trim();

  return (
    <div className="plan">
      <p className="browse-lead">
        Everything for your job search in one place &mdash; careers you&apos;re
        considering, skills to build, your notes, and r&eacute;sum&eacute; or cover-letter
        drafts. It&apos;s saved on this device only; use Export to keep a copy or share it.
      </p>

      <div className="plan-toolbar">
        <button type="button" className="tool-btn" onClick={() => exportMarkdown(plan)} disabled={isEmpty}>
          Export (for sharing / print)
        </button>
        <button type="button" className="tool-btn" onClick={() => exportBackup(plan)} disabled={isEmpty}>
          Back up to file
        </button>
        <button type="button" className="tool-btn" onClick={() => fileRef.current?.click()}>
          Restore from file
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          className="sr-only"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) onImport(f);
            e.target.value = "";
          }}
        />
      </div>

      {isEmpty && (
        <p className="empty-lead">
          Your plan is empty. Add careers with &ldquo;+ Add to my plan&rdquo; on any result,
          add skills from <b>Switch fields</b>, and draft a r&eacute;sum&eacute; below.
        </p>
      )}

      {/* Careers */}
      {plan.careers.length > 0 && (
        <section className="plan-section">
          <h3 className="plan-h">Careers I&apos;m considering ({plan.careers.length})</h3>
          <div className="results">
            {plan.careers.map((c) => (
              <div key={c.socCode} className="plan-career">
                <FactCard facts={c} hideAdd />
                <button
                  type="button"
                  className="plan-remove"
                  onClick={() => update((p) => (p.careers = p.careers.filter((x) => x.socCode !== c.socCode)))}
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Skills */}
      {plan.skills.length > 0 && (
        <section className="plan-section">
          <h3 className="plan-h">Skills to build ({plan.skills.filter((s) => s.done).length}/{plan.skills.length} done)</h3>
          <ul className="plan-skills">
            {plan.skills.map((s, i) => (
              <li key={i} className={`plan-skill ${s.done ? "plan-skill-done" : ""}`}>
                <label className="plan-skill-top">
                  <input
                    type="checkbox"
                    checked={s.done}
                    onChange={() => update((p) => (p.skills[i].done = !p.skills[i].done))}
                  />
                  <span className="plan-skill-name">{s.name}</span>
                </label>
                {(s.build?.length || s.prove?.length || s.learn) && (
                  <div className="plan-skill-guide">
                    {s.build?.length ? <p><b>Build by:</b> {s.build.join(", ")}</p> : null}
                    {s.prove?.length ? <p><b>Prove by:</b> {s.prove.join(", ")}</p> : null}
                    {s.learn ? <p><b>Learn more:</b> {s.learn}</p> : null}
                  </div>
                )}
                <button
                  type="button"
                  className="plan-remove"
                  onClick={() => update((p) => (p.skills = p.skills.filter((_, j) => j !== i)))}
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Next steps */}
      <section className="plan-section">
        <h3 className="plan-h">Next steps</h3>
        <form
          className="step-add"
          onSubmit={(e) => {
            e.preventDefault();
            if (!stepText.trim()) return;
            update((p) => p.steps.push({ id: uid(), text: stepText.trim(), done: false }));
            setStepText("");
          }}
        >
          <input
            className="input"
            value={stepText}
            onChange={(e) => setStepText(e.target.value)}
            placeholder="Add a next step (e.g. call the community college)"
          />
          <button type="submit" className="send" disabled={!stepText.trim()}>
            Add
          </button>
        </form>
        {plan.steps.length > 0 && (
          <ul className="plan-steps">
            {plan.steps.map((s, i) => (
              <li key={s.id} className={s.done ? "step-done" : ""}>
                <label>
                  <input
                    type="checkbox"
                    checked={s.done}
                    onChange={() => update((p) => (p.steps[i].done = !p.steps[i].done))}
                  />
                  <span>{s.text}</span>
                </label>
                <button
                  type="button"
                  className="plan-remove"
                  onClick={() => update((p) => (p.steps = p.steps.filter((x) => x.id !== s.id)))}
                >
                  &times;
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Notes */}
      <section className="plan-section">
        <h3 className="plan-h">Notes</h3>
        <textarea
          className="input plan-notes"
          value={plan.notes}
          placeholder="Anything you want to remember…"
          onChange={(e) => {
            const v = e.target.value;
            update((p) => (p.notes = v));
          }}
        />
      </section>

      {/* Résumé / cover-letter drafting */}
      <section className="plan-section">
        <h3 className="plan-h">Draft a résumé or cover letter</h3>
        <p className="browse-note" style={{ marginTop: 0 }}>
          Quinn drafts from the real role&apos;s tasks and skills and your background &mdash; it
          won&apos;t invent your experience, so it leaves [bracketed] blanks for you to fill.
        </p>
        <div className="draft-controls">
          <label className="filter">
            <span>Type</span>
            <select value={kind} onChange={(e) => setKind(e.target.value as "resume" | "cover")}>
              <option value="resume">Résumé summary + bullets</option>
              <option value="cover">Cover letter</option>
            </select>
          </label>
          <label className="filter bridge-input">
            <span>Target role</span>
            <input className="input" value={role} onChange={(e) => setRole(e.target.value)} placeholder="e.g. registered nurse" />
          </label>
        </div>
        <label className="filter" style={{ display: "block", marginTop: 12 }}>
          <span>Your background (your words — experience, current role, strengths)</span>
          <textarea
            className="input plan-notes"
            value={bg}
            onChange={(e) => setBg(e.target.value)}
            placeholder="e.g. 6 years as a retail supervisor; trained new staff; good with people and schedules"
          />
        </label>
        <button type="button" className="send" style={{ marginTop: 12 }} onClick={generate} disabled={drafting || !role.trim()}>
          {drafting ? "Drafting…" : "Draft it"}
        </button>

        {draftErr && <p className="empty-lead" style={{ marginTop: 12 }}>{draftErr}</p>}
        {draft && (
          <div className="draft-result">
            <pre className="draft-text">{draft}</pre>
            <div className="draft-actions">
              <button type="button" className="tool-btn" onClick={saveDraft}>Save to plan</button>
              <button type="button" className="tool-btn" onClick={() => navigator.clipboard?.writeText(draft)}>Copy</button>
            </div>
          </div>
        )}

        {plan.documents.length > 0 && (
          <div className="plan-docs">
            {plan.documents.map((d) => (
              <details key={d.id} className="plan-doc">
                <summary>
                  {d.kind === "resume" ? "Résumé" : "Cover letter"} — {d.title}
                  <span className="saved-when"> · {d.when}</span>
                </summary>
                <pre className="draft-text">{d.content}</pre>
                <button
                  type="button"
                  className="plan-remove"
                  onClick={() => update((p) => (p.documents = p.documents.filter((x) => x.id !== d.id)))}
                >
                  Remove
                </button>
              </details>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
