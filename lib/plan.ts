// Local-first "My plan" store. Everything lives in the browser (localStorage) —
// no account, no server, nothing leaves the device. Reads/writes are guarded so
// they never throw in SSR or a locked-down browser.
import type { OccupationFacts } from "@/lib/types";

export type PlanSkill = {
  name: string;
  build?: string[];
  prove?: string[];
  learn?: string;
  done: boolean;
};
export type PlanStep = { id: string; text: string; done: boolean };
export type PlanDoc = {
  id: string;
  kind: "resume" | "cover";
  title: string;
  content: string;
  when: string;
};
export type Plan = {
  careers: OccupationFacts[];
  skills: PlanSkill[];
  notes: string;
  steps: PlanStep[];
  documents: PlanDoc[];
};

const KEY = "quinn_plan";
const EVENT = "quinn-plan-change";

export function emptyPlan(): Plan {
  return { careers: [], skills: [], notes: "", steps: [], documents: [] };
}

export function loadPlan(): Plan {
  if (typeof window === "undefined") return emptyPlan();
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return emptyPlan();
    const p = JSON.parse(raw) as Partial<Plan>;
    return {
      careers: p.careers ?? [],
      skills: p.skills ?? [],
      notes: p.notes ?? "",
      steps: p.steps ?? [],
      documents: p.documents ?? [],
    };
  } catch {
    return emptyPlan();
  }
}

export function savePlan(p: Plan): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(p));
    window.dispatchEvent(new Event(EVENT));
  } catch {}
}

export function onPlanChange(fn: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener(EVENT, fn);
  window.addEventListener("storage", fn);
  return () => {
    window.removeEventListener(EVENT, fn);
    window.removeEventListener("storage", fn);
  };
}

export const uid = () => Math.random().toString(36).slice(2, 9);

export function hasCareer(p: Plan, socCode: string): boolean {
  return p.careers.some((c) => c.socCode === socCode);
}
export function hasSkill(p: Plan, name: string): boolean {
  return p.skills.some((s) => s.name.toLowerCase() === name.toLowerCase());
}

export function addCareer(facts: OccupationFacts): boolean {
  const p = loadPlan();
  if (hasCareer(p, facts.socCode)) return false;
  p.careers.push(facts);
  savePlan(p);
  return true;
}
export function addSkill(skill: PlanSkill): boolean {
  const p = loadPlan();
  if (hasSkill(p, skill.name)) return false;
  p.skills.push(skill);
  savePlan(p);
  return true;
}

// ---- export / backup ----
export function planToMarkdown(p: Plan): string {
  const L: string[] = ["# My employment plan", ""];
  L.push(`_Saved from Quinn · ${new Date().toLocaleDateString()}_`, "");

  if (p.careers.length) {
    L.push("## Careers I'm considering", "");
    for (const c of p.careers) {
      L.push(`### ${c.title}  (SOC ${c.socCode})`);
      if (typeof c.medianWage === "number")
        L.push(`- Median pay: $${c.medianWage.toLocaleString("en-US")}/year`);
      if (c.outlook) L.push(`- Outlook: ${c.outlook}`);
      if (c.education) L.push(`- Typical education: ${c.education}`);
      if (c.experience) L.push(`- Experience: ${c.experience}`);
      if (c.onJobTraining) L.push(`- Training: ${c.onJobTraining}`);
      L.push("");
    }
  }
  if (p.skills.length) {
    L.push("## Skills to build", "");
    for (const s of p.skills) {
      L.push(`- [${s.done ? "x" : " "}] **${s.name}**`);
      if (s.build?.length) L.push(`    - Build by: ${s.build.join(", ")}`);
      if (s.prove?.length) L.push(`    - Prove by: ${s.prove.join(", ")}`);
      if (s.learn) L.push(`    - Learn more: ${s.learn}`);
    }
    L.push("");
  }
  if (p.steps.length) {
    L.push("## Next steps", "");
    for (const s of p.steps) L.push(`- [${s.done ? "x" : " "}] ${s.text}`);
    L.push("");
  }
  if (p.notes.trim()) {
    L.push("## Notes", "", p.notes.trim(), "");
  }
  for (const d of p.documents) {
    L.push(`## ${d.kind === "resume" ? "Résumé" : "Cover letter"}: ${d.title}`, "", d.content, "");
  }
  return L.join("\n");
}

function download(filename: string, text: string, type: string) {
  const blob = new Blob([text], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
export function exportMarkdown(p: Plan) {
  download("my-employment-plan.md", planToMarkdown(p), "text/markdown");
}
export function exportBackup(p: Plan) {
  download("my-plan-backup.json", JSON.stringify(p, null, 2), "application/json");
}
export function parseBackup(text: string): Plan | null {
  try {
    const p = JSON.parse(text) as Partial<Plan>;
    if (!p || typeof p !== "object") return null;
    return {
      careers: p.careers ?? [],
      skills: p.skills ?? [],
      notes: p.notes ?? "",
      steps: p.steps ?? [],
      documents: p.documents ?? [],
    };
  } catch {
    return null;
  }
}
