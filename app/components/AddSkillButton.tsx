"use client";

import { useEffect, useState } from "react";
import { addSkill, hasSkill, loadPlan, onPlanChange } from "@/lib/plan";

export default function AddSkillButton({ name }: { name: string }) {
  const [inPlan, setInPlan] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const sync = () => setInPlan(hasSkill(loadPlan(), name));
    sync();
    return onPlanChange(sync);
  }, [name]);

  async function add() {
    if (inPlan || busy) return;
    setBusy(true);
    let build: string[] = [];
    let prove: string[] = [];
    let learn = "";
    try {
      const r = await fetch("/api/skill-guide", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      const j = await r.json();
      build = j.build ?? [];
      prove = j.prove ?? [];
      learn = j.learn ?? "";
    } catch {}
    addSkill({ name, build, prove, learn, done: false });
    setInPlan(true);
    setBusy(false);
  }

  return (
    <button
      type="button"
      className={`skill-add ${inPlan ? "skill-add-on" : ""}`}
      onClick={add}
      disabled={inPlan || busy}
      aria-pressed={inPlan}
    >
      {inPlan ? "✓ Added" : busy ? "…" : "+ Plan"}
    </button>
  );
}
