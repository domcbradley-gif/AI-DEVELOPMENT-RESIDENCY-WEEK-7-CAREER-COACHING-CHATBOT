// Tech Fleet "Skills & Practices Framework" as an internal, grounded data layer.
// It answers "what do I learn next, and how do I prove it" for tech roles, and
// gives career-changers a transition path. Bundled with the app (no live calls).
import data from "@/lib/data/techfleet.json";

export type TechFleetRole = {
  slug: string;
  name: string;
  socCode: string | null;
  description: string;
  otherTitles: string[];
  foundationalSkills: string[];
  skills: string[];
  tools: string[];
  deliverables: string[];
  specializations: string[];
  transition: {
    firstSteps: string[];
    training: string;
    foundationalToBuild: string[];
    toolsToLearn: string[];
    dayInLife: string;
  } | null;
};

const DATA = data as { source: string; sourceUrl: string; roles: TechFleetRole[] };
export const TECHFLEET_SOURCE = DATA.source;

// alias (lowercased role title / other titles) -> role, longest alias first
const INDEX: { alias: string; role: TechFleetRole }[] = [];
// Everyday phrasings (incl. the transition-guide field names) per role slug.
const EXTRA_ALIASES: Record<string, string[]> = {
  "ux-designer": ["ux design", "user experience design", "ux/ui"],
  "ui-designer": ["ui design"],
  "ux-researcher": ["ux research", "user research"],
  "product-designer": ["product design"],
  "ux-writer": ["ux writing", "content design", "content strategy"],
  "project-manager": ["project management"],
  "engineer": [
    "software engineering", "software engineer", "software development",
    "software developer", "coding", "coder", "programming", "programmer",
  ],
  "product-owner": ["product ownership"],
  "product-manager": ["product management"],
  "business-analyst": ["business analysis", "business analytics"],
  "agile-coach": ["agile coaching", "scrum master", "scrum"],
};

for (const r of DATA.roles) {
  const aliases = new Set<string>([r.name.toLowerCase(), r.slug.replace(/-/g, " ")]);
  for (const o of r.otherTitles) aliases.add(o.toLowerCase());
  for (const a of EXTRA_ALIASES[r.slug] ?? []) aliases.add(a);
  for (const a of aliases) INDEX.push({ alias: a, role: r });
}
INDEX.sort((a, b) => b.alias.length - a.alias.length);

// Does the question name a tech role the framework covers?
export function matchTechFleetRole(query: string): TechFleetRole | null {
  const q = query.toLowerCase();
  for (const { alias, role } of INDEX) {
    if (alias.length >= 4 && q.includes(alias)) return role;
  }
  return null;
}

// Format a role into a compact grounded context block for the model.
export function buildTechFleetContext(r: TechFleetRole): string {
  const p: string[] = [`TECH FLEET SKILLS & PRACTICES FRAMEWORK — role: ${r.name}`];
  if (r.description) p.push(`ROLE: ${r.description}`);
  if (r.foundationalSkills.length)
    p.push(`FOUNDATIONAL SKILLS TO BUILD: ${r.foundationalSkills.join("; ")}`);
  if (r.skills.length) p.push(`SKILLS FOR THE ROLE: ${r.skills.join("; ")}`);
  if (r.tools.length) p.push(`TOOLS TO LEARN: ${r.tools.join("; ")}`);
  if (r.deliverables.length)
    p.push(`DELIVERABLES YOU PRODUCE (how you prove each skill): ${r.deliverables.join("; ")}`);
  if (r.specializations.length) p.push(`SPECIALIZATIONS: ${r.specializations.join("; ")}`);
  if (r.transition) {
    const t = r.transition;
    if (t.firstSteps.length) p.push(`FIRST STEPS TO MOVE INTO THIS ROLE: ${t.firstSteps.join("; ")}`);
    if (t.toolsToLearn.length) p.push(`TOOLS TO LEARN (for the switch): ${t.toolsToLearn.join("; ")}`);
    if (t.training) p.push(`TRAINING PATH: ${t.training}`);
    if (t.dayInLife) p.push(`A DAY IN THE LIFE: ${t.dayInLife}`);
  }
  return p.join("\n");
}
