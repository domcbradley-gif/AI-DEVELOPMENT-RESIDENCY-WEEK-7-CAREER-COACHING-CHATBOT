"use client";

import { useEffect, useState } from "react";
import type { OccupationFacts } from "@/lib/types";
import { addCareer, hasCareer, loadPlan, onPlanChange } from "@/lib/plan";

export default function AddCareerButton({ facts }: { facts: OccupationFacts }) {
  const [inPlan, setInPlan] = useState(false);
  useEffect(() => {
    const sync = () => setInPlan(hasCareer(loadPlan(), facts.socCode));
    sync();
    return onPlanChange(sync);
  }, [facts.socCode]);
  return (
    <button
      type="button"
      className={`plan-add ${inPlan ? "plan-add-on" : ""}`}
      onClick={() => {
        if (!inPlan) {
          addCareer(facts);
          setInPlan(true);
        }
      }}
      aria-pressed={inPlan}
      disabled={inPlan}
    >
      {inPlan ? "✓ In your plan" : "+ Add to my plan"}
    </button>
  );
}
