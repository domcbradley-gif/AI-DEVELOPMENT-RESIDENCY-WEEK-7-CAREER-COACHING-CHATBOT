import { NextRequest, NextResponse } from "next/server";
import { retrieveOccupations } from "@/lib/onet/retrieval";
import { callModel, isModelReady } from "@/lib/ai/openrouter";
import { isDataLayerReady } from "@/lib/supabase";
import { matchTechFleetRole, buildTechFleetContext } from "@/lib/onet/techfleet";

export const runtime = "nodejs";

const DRAFT_SYSTEM = `You are Quinn, helping a job-seeker draft a RESUME or COVER LETTER for a target role.
You are given REAL facts about the role from U.S. government data (O*NET), sometimes the Tech Fleet framework, and the person's own background in their words.

Hard rules:
- Ground the language in the ROLE FACTS provided — tie skills and phrasing to the role's actual tasks and required skills.
- NEVER invent the person's experience: no employers, job titles, dates, metrics, or achievements they did not give you. Use ONLY what they wrote under "THEIR BACKGROUND".
- Where a specific detail would strengthen the draft but they did not provide it, insert a clearly marked placeholder in square brackets, e.g. [add a specific example], [employer], [X]%, [company name].
- Be honest and concrete. No clichés, no inflated or unverifiable claims.
- Warm, plain, professional tone.

If asked for a RESUME: write a short professional summary (2-3 sentences), then 4-6 achievement-style bullet points mapped to the role's real tasks/skills (each with a placeholder where the person adds specifics), then a one-line "Skills to highlight:" drawn from the role's real skills.
If asked for a COVER LETTER: write a 3-paragraph letter — (1) the role and why them, (2) what they bring, mapped to the role's real needs using their background, (3) a brief close. Use placeholders for company name and personal specifics.

Begin directly with the draft. End with exactly one line: "Fill in the [bracketed] parts with your own specifics."`;

export async function POST(req: NextRequest) {
  let kind = "resume";
  let role = "";
  let background = "";
  try {
    const body = await req.json();
    kind = body?.kind === "cover" ? "cover" : "resume";
    role = (body?.role ?? "").toString();
    background = (body?.background ?? "").toString();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  if (!role.trim()) {
    return NextResponse.json({ error: "Tell me the role you're aiming for." }, { status: 400 });
  }
  if (!isDataLayerReady() || !isModelReady()) {
    return NextResponse.json(
      { error: "Drafting isn't available right now." },
      { status: 503 }
    );
  }

  const occs = await retrieveOccupations(role, 1);
  const occ = occs[0];
  const tf = matchTechFleetRole(role);
  if (!occ && !tf) {
    return NextResponse.json({
      error: `I don't have grounded data for "${role}", so I won't make up a draft. Try the exact occupation title (e.g. "registered nurse", "software developer").`,
    });
  }

  const ctx: string[] = [`TARGET ROLE (as entered): ${role}`];
  if (occ) {
    ctx.push(`OCCUPATION: ${occ.title} (SOC ${occ.socCode})`);
    if (occ.description) ctx.push(`WHAT THEY DO: ${occ.description}`);
    if (occ.tasks?.length) ctx.push(`REAL TASKS: ${occ.tasks.slice(0, 8).join("; ")}`);
    if (occ.skills?.length) ctx.push(`REQUIRED SKILLS: ${occ.skills.slice(0, 10).join("; ")}`);
    if (occ.knowledge?.length) ctx.push(`KNOWLEDGE AREAS: ${occ.knowledge.slice(0, 8).join("; ")}`);
    if (occ.education) ctx.push(`TYPICAL EDUCATION: ${occ.education}`);
  }
  if (tf) ctx.push(buildTechFleetContext(tf));
  ctx.push(
    `THEIR BACKGROUND (their own words — use only this for personal facts): ${background.trim() || "(none provided — rely on placeholders for all personal specifics)"}`
  );

  const want =
    kind === "cover"
      ? "Write the COVER LETTER now."
      : "Write the RESUME summary and bullets now.";

  try {
    const answer = await callModel([
      { role: "system", content: DRAFT_SYSTEM },
      { role: "user", content: `${ctx.join("\n")}\n\n${want}` },
    ]);
    return NextResponse.json({
      kind,
      role: occ?.title ?? role,
      answer,
      grounded: true,
    });
  } catch {
    return NextResponse.json(
      { error: "Something went wrong drafting that. Please try again." },
      { status: 500 }
    );
  }
}
