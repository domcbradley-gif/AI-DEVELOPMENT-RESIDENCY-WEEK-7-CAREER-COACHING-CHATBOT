import { NextRequest, NextResponse } from "next/server";
import { retrieveOccupations } from "@/lib/onet/retrieval";
import { buildContext, SYSTEM_PROMPT } from "@/lib/ai/prompt";
import { callModel, isModelReady } from "@/lib/ai/openrouter";
import { isDataLayerReady } from "@/lib/supabase";
import { matchTechFleetRole, buildTechFleetContext, TECHFLEET_SOURCE } from "@/lib/onet/techfleet";
import type { ChatResponse, Occupation, OccupationFacts } from "@/lib/types";

// The service layer: the only place the model and data are reached.
export const runtime = "nodejs";

function facts(o: Occupation): OccupationFacts {
  return {
    socCode: o.socCode,
    title: o.title,
    medianWage: o.medianWage,
    outlook: o.outlook,
    education: o.education,
    experience: o.experience,
    onJobTraining: o.onJobTraining,
    workContext: o.workContext,
    automation: o.automation,
  };
}

// Detect "compare A and B" style questions and pull out the two role phrases.
function parseComparison(msg: string): [string, string] | null {
  const m =
    msg.match(/\bcompare\s+(.+?)\s+(?:and|vs\.?|versus|with|or|to)\s+(.+?)[?.!]*$/i) ||
    msg.match(/^(.+?)\s+vs\.?\s+(.+?)[?.!]*$/i);
  if (!m) return null;
  const a = m[1].replace(/^(a|an|the)\s+/i, "").trim();
  const b = m[2].replace(/^(a|an|the)\s+/i, "").trim();
  if (!a || !b || a.length > 60 || b.length > 60) return null;
  return [a, b];
}

export async function POST(req: NextRequest) {
  let message = "";
  try {
    const body = await req.json();
    message = (body?.message ?? "").toString();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  if (!message.trim()) {
    return NextResponse.json({ error: "Please enter a question." }, { status: 400 });
  }

  // Honest fallback until data + model are configured.
  if (!isDataLayerReady() || !isModelReady()) {
    const res: ChatResponse = {
      answer:
        "I'm not connected to the O*NET data and model yet, so I can't answer career questions. Once they're configured, I'll answer only from O*NET and name the occupation behind every answer.",
      citations: [],
      grounded: false,
    };
    return NextResponse.json(res);
  }

  try {
    // --- Comparison path: "compare A and B" / "A vs B" ---
    const cmp = parseComparison(message);
    if (cmp) {
      const [qa, qb] = cmp;
      const [occA, occB] = await Promise.all([
        retrieveOccupations(qa, 3),
        retrieveOccupations(qb, 3),
      ]);
      if (occA.length > 0 && occB.length > 0) {
        const a = occA[0];
        const b = occB[0];
        const context = buildContext([a, b]);
        const answer = await callModel([
          { role: "system", content: SYSTEM_PROMPT },
          {
            role: "user",
            content: `CONTEXT:\n${context}\n\nThe person wants to COMPARE these two occupations. Give a short, balanced comparison that helps them decide — touch on the day-to-day work, skills or education, pay, and outlook where the context has them. QUESTION: ${message}`,
          },
        ]);
        const res: ChatResponse = {
          answer,
          citations: [
            { socCode: a.socCode, title: a.title },
            { socCode: b.socCode, title: b.title },
          ],
          grounded: true,
          comparison: [facts(a), facts(b)],
        };
        return NextResponse.json(res);
      }
      // If either side isn't found, fall through to the normal single path,
      // which will answer on what it can or give an honest no-match.
    }

    // --- Normal single-answer path ---
    const occupations = await retrieveOccupations(message);
    if (occupations.length === 0) {
      const res: ChatResponse = {
        answer:
          "I don't have that in my data. I can only answer from the U.S. Department of Labor O*NET dataset — try naming a job, or describe the kind of work or interests you have.",
        citations: [],
        grounded: false,
      };
      return NextResponse.json(res);
    }

    const tfRole = matchTechFleetRole(message);
    let context = buildContext(occupations);
    if (tfRole) context += `\n\n---\n\n${buildTechFleetContext(tfRole)}`;
    const answer = await callModel([
      { role: "system", content: SYSTEM_PROMPT },
      { role: "user", content: `CONTEXT:\n${context}\n\nQUESTION: ${message}` },
    ]);
    const top = occupations[0];
    const citations = occupations
      .slice(0, 3)
      .map((o) => ({ socCode: o.socCode, title: o.title }));
    if (tfRole) citations.push({ socCode: "", title: TECHFLEET_SOURCE });
    const res: ChatResponse = {
      answer,
      citations,
      grounded: true,
      primary: top ? facts(top) : undefined,
      relatedRoles: top?.related && top.related.length > 0 ? top.related.slice(0, 6) : undefined,
    };
    return NextResponse.json(res);
  } catch (e) {
    console.error("[chat] model call failed:", e);
    return NextResponse.json(
      { error: "Something went wrong reaching the model. Please try again." },
      { status: 502 }
    );
  }
}
