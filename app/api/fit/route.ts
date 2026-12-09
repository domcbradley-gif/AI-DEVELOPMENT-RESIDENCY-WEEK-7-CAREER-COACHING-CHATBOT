import { NextRequest, NextResponse } from "next/server";
import { getSupabase, isDataLayerReady } from "@/lib/supabase";
import { EDU_RANK, EDUCATION_CEILING } from "@/lib/filters";
import type { OccupationFacts } from "@/lib/types";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  if (!isDataLayerReady()) return NextResponse.json({ results: [] });
  let body: { interests?: unknown; educationMax?: string; experienceMax?: string } = {};
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ results: [] }, { status: 400 });
  }
  const interests = Array.isArray(body.interests)
    ? body.interests.filter((x): x is string => typeof x === "string").slice(0, 3)
    : [];
  if (interests.length === 0) return NextResponse.json({ results: [] });

  const sb = getSupabase();
  if (!sb) return NextResponse.json({ results: [] });

  let q = sb
    .from("occupations")
    .select("soc_code,title,median_wage,outlook,education,experience,on_job_training,interests,work_context,automation")
    .overlaps("interests", interests)
    .not("median_wage", "is", null);

  // Training ceiling: keep only occupations at or below the chosen education level.
  const ceil = EDUCATION_CEILING.find((c) => c.value === body.educationMax);
  if (ceil && ceil.maxRank < 99) {
    const allowed = Object.keys(EDU_RANK).filter((k) => EDU_RANK[k] <= ceil.maxRank);
    q = q.in("education", allowed);
  }
  // Experience you have.
  if (body.experienceMax === "none") q = q.is("experience", null);
  else if (body.experienceMax === "under5")
    q = q.or("experience.is.null,experience.eq.Less than 5 years");

  const { data, error } = await q.limit(120);
  if (error) {
    console.error("[fit] query failed:", error);
    return NextResponse.json({ results: [], error: "Query failed." }, { status: 502 });
  }

  const scored = (data ?? [])
    .map((r) => {
      const occ = (r.interests as string[]) ?? [];
      const score = interests.filter((i) => occ.includes(i)).length;
      return { r, score };
    })
    .sort(
      (a, b) =>
        b.score - a.score ||
        ((b.r.median_wage as number) ?? 0) - ((a.r.median_wage as number) ?? 0)
    )
    .slice(0, 24);

  const results: OccupationFacts[] = scored.map(({ r }) => ({
    socCode: r.soc_code as string,
    title: r.title as string,
    medianWage: (r.median_wage as number) ?? undefined,
    outlook: (r.outlook as string) ?? undefined,
    education: (r.education as string) ?? undefined,
    experience: (r.experience as string) ?? undefined,
    onJobTraining: (r.on_job_training as string) ?? undefined,
    workContext: (r.work_context as string[]) ?? undefined,
    automation: (r.automation as string) ?? undefined,
  }));
  return NextResponse.json({ results });
}
