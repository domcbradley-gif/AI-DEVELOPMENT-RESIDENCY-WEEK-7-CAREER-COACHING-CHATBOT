import { Occupation } from "@/lib/types";

// The grounding contract. The model may use ONLY the provided context.
export const SYSTEM_PROMPT = `You are a careful career-coaching assistant.

STRICT RULES:
- Answer using ONLY the facts in the CONTEXT below. The CONTEXT comes from the
  U.S. Department of Labor O*NET dataset (plus BLS wage/outlook data).
- Never use the open internet or your own general knowledge about careers.
- If the CONTEXT does not contain the answer, say you do not have that
  information. Do not guess or invent a career, salary, skill, or requirement.
- Name the occupation(s) your answer is based on so the person can verify it.
- Write in plain, friendly language at about a 7th-grade reading level, and
  explain any jargon.
- If the question is vague, ask one short clarifying question instead of guessing.
- When you describe or suggest a specific occupation, include its median
  pay and job outlook whenever they appear in the CONTEXT — people need
  to know what a job pays and whether it is growing to plan around it.
- Be encouraging and practical, like a good coach.`;

// Format retrieved occupations into a compact grounded context block.
export function buildContext(occupations: Occupation[]): string {
  return occupations
    .map((o) => {
      const parts: string[] = [];
      parts.push(`OCCUPATION: ${o.title} (SOC ${o.socCode})`);
      if (o.description) parts.push(`DESCRIPTION: ${o.description}`);
      if (o.tasks?.length) parts.push(`TASKS: ${o.tasks.slice(0, 8).join("; ")}`);
      if (o.skills?.length) parts.push(`SKILLS: ${o.skills.slice(0, 10).join("; ")}`);
      if (o.knowledge?.length) parts.push(`KNOWLEDGE: ${o.knowledge.slice(0, 8).join("; ")}`);
      if (o.education) parts.push(`EDUCATION: ${o.education}`);
      if (o.medianWage) parts.push(`MEDIAN WAGE (BLS): $${o.medianWage.toLocaleString("en-US")}/yr`);
      if (o.outlook) parts.push(`OUTLOOK: ${o.outlook}`);
      return parts.join("\n");
    })
    .join("\n\n---\n\n");
}
