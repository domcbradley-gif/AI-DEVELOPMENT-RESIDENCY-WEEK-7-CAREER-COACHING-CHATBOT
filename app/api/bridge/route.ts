import { NextRequest, NextResponse } from "next/server";
import { retrieveOccupations } from "@/lib/onet/retrieval";
import { isDataLayerReady } from "@/lib/supabase";
import type { Occupation, OccupationFacts } from "@/lib/types";

export const runtime = "nodejs";

function facts(o: Occupation): OccupationFacts {
  return {
    socCode: o.socCode,
    title: o.title,
    medianWage: o.medianWage,
    outlook: o.outlook,
    education: o.education,
    experience: o.experience,
    workContext: o.workContext,
  };
}

export async function POST(req: NextRequest) {
  if (!isDataLayerReady()) return NextResponse.json({ error: "Data not configured." });
  let body: { current?: string; target?: string } = {};
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  const current = (body.current ?? "").toString().trim();
  const target = (body.target ?? "").toString().trim();
  if (!current || !target) {
    return NextResponse.json({ error: "Enter a current role and a target role." }, { status: 400 });
  }

  const [co, to] = await Promise.all([
    retrieveOccupations(current, 1),
    retrieveOccupations(target, 1),
  ]);
  if (co.length === 0 || to.length === 0) {
    return NextResponse.json({
      error: "I couldn't find one of those roles in O*NET. Try a different job title.",
    });
  }
  const c = co[0];
  const t = to[0];
  const norm = (s: string) => s.toLowerCase().trim();
  const cset = new Set((c.skills ?? []).map(norm));
  const shared = (t.skills ?? []).filter((s) => cset.has(norm(s)));
  const toBuild = (t.skills ?? []).filter((s) => !cset.has(norm(s)));

  return NextResponse.json({
    current: { socCode: c.socCode, title: c.title },
    target: facts(t),
    shared,
    toBuild,
  });
}
