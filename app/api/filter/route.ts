import { NextRequest, NextResponse } from "next/server";
import { getSupabase, isDataLayerReady } from "@/lib/supabase";
import { EDUCATION_OPTIONS } from "@/lib/filters";
import type { OccupationFacts } from "@/lib/types";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  if (!isDataLayerReady()) {
    return NextResponse.json({ results: [], error: "Data layer not configured." });
  }
  let body: { education?: string; experience?: string; field?: string; sort?: string } = {};
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ results: [] }, { status: 400 });
  }
  const sb = getSupabase();
  if (!sb) return NextResponse.json({ results: [] });

  let q = sb
    .from("occupations")
    .select("soc_code,title,median_wage,outlook,education,experience,on_job_training,work_context,automation,growth_pct");

  const edu = EDUCATION_OPTIONS.find((e) => e.value === body.education);
  if (edu) q = q.in("education", edu.raw as unknown as string[]);

  if (body.experience === "none") q = q.is("experience", null);
  else if (body.experience === "under5") q = q.eq("experience", "Less than 5 years");
  else if (body.experience === "5plus") q = q.eq("experience", "5 years or more");

  if (typeof body.field === "string" && /^\d{2}-$/.test(body.field)) {
    q = q.like("soc_code", `${body.field}%`);
  }

  if (body.sort === "growth") {
    q = q.not("growth_pct", "is", null).order("growth_pct", { ascending: false });
  } else {
    q = q.not("median_wage", "is", null).order("median_wage", { ascending: false });
  }
  q = q.limit(24);

  const { data, error } = await q;
  if (error) {
    console.error("[filter] query failed:", error);
    return NextResponse.json({ results: [], error: "Query failed." }, { status: 502 });
  }

  const results: OccupationFacts[] = (data ?? []).map((r) => ({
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
