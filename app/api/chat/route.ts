import { NextRequest, NextResponse } from "next/server";
import { retrieveOccupations } from "@/lib/onet/retrieval";
import { buildContext, SYSTEM_PROMPT } from "@/lib/ai/prompt";
import { callModel, isModelReady } from "@/lib/ai/openrouter";
import { isDataLayerReady } from "@/lib/supabase";
import type { ChatResponse } from "@/lib/types";

// The service layer: the only place the model and data are reached.
export const runtime = "nodejs";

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

  // Honest fallback until data + model are configured (this models the real
  // out-of-scope behavior rather than failing).
  if (!isDataLayerReady() || !isModelReady()) {
    const res: ChatResponse = {
      answer:
        "I'm not connected to the O*NET data and model yet, so I can't answer career questions. Once they're configured, I'll answer only from O*NET and name the occupation behind every answer.",
      citations: [],
      grounded: false,
    };
    return NextResponse.json(res);
  }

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

  try {
    const context = buildContext(occupations);
    const answer = await callModel([
      { role: "system", content: SYSTEM_PROMPT },
      { role: "user", content: `CONTEXT:\n${context}\n\nQUESTION: ${message}` },
    ]);
    const top = occupations[0];
    const res: ChatResponse = {
      answer,
      citations: occupations.slice(0, 3).map((o) => ({ socCode: o.socCode, title: o.title })),
      grounded: true,
      primary: top
        ? {
            socCode: top.socCode,
            title: top.title,
            medianWage: top.medianWage,
            outlook: top.outlook,
            education: top.education,
          }
        : undefined,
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
