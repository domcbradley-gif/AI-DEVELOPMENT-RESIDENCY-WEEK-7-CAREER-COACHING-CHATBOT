import { NextRequest, NextResponse } from "next/server";
import { getSupabase, isDataLayerReady } from "@/lib/supabase";
import type { OccupationFacts } from "@/lib/types";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  if (!isDataLayerReady()) return NextResponse.json({ results: [] });
  let body: { interests?: unknown } = {};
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

  const { data, error } = await sb
    .from("occupations")
    .select("soc_code,title,median_wage,outlook,education,experience,interests,work_context")
    .overlaps("interests", interests)
    .not("median_wage", "is", null)
    .limit(90);
  if (error) {
    console.error("[fit] query failed:", error);
    return NextResponse.json({ results: [], error: "Query failed." }, { status: 502 });
  }

  // Rank by how many chosen interests the occupation shares, then by pay.
  const scored = (data ?? [])
    .map((r) => {
      const occ = (r.interests as string[]) ?? [];
      const score = interests.filter((i) => occ.includes(i)).length;
      return { r, score };
    })
    .sort((a, b) => b.score - a.score || ((b.r.median_wage as number) ?? 0) - ((a.r.median_wage as number) ?? 0))
    .slice(0, 24);

  const results: OccupationFacts[] = scored.map(({ r }) => ({
    socCode: r.soc_code as string,
    title: r.title as string,
    medianWage: (r.median_wage as number) ?? undefined,
    outlook: (r.outlook as string) ?? undefined,
    education: (r.education as string) ?? undefined,
    experience: (r.experience as string) ?? undefined,
    workContext: (r.work_context as string[]) ?? undefined,
  }));
  return NextResponse.json({ results });
}
