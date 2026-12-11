import { NextRequest, NextResponse } from "next/server";
import { getSkillGuide } from "@/lib/onet/techfleet";

export const runtime = "nodejs";

// Returns the free/low-cost build + prove steps for one skill (Tech Fleet data).
export async function POST(req: NextRequest) {
  let name = "";
  try {
    const body = await req.json();
    name = (body?.name ?? "").toString();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  if (!name.trim()) {
    return NextResponse.json({ error: "Missing skill name." }, { status: 400 });
  }
  const g = getSkillGuide(name);
  return NextResponse.json({
    name,
    build: g?.build ?? [],
    prove: g?.prove ?? [],
    learn: g?.learn ?? "",
  });
}
