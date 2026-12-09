import { getSupabase } from "@/lib/supabase";
import { Occupation } from "@/lib/types";
import { escoExpand } from "@/lib/onet/esco";

// Generic filler words that otherwise pollute keyword search with unrelated
// occupations (e.g. "what is it like to be a ..."). Distinctive words
// (nurse, outdoors, skills, designer) are kept.
const STOP = new Set([
  "what", "is", "it", "like", "likes", "to", "be", "a", "an", "the", "do",
  "does", "done", "i", "need", "needs", "become", "becoming", "of", "for",
  "about", "tell", "me", "my", "you", "your", "on", "in", "and", "or", "how",
  "can", "get", "that", "this", "these", "those", "with", "as", "are", "was",
  "were", "will", "would", "should", "could", "want", "wants", "know", "job",
  "jobs", "career", "careers", "someone", "who", "fit", "fits", "really",
  "actually", "day", "there", "their", "at", "by", "from", "up", "good",
]);

// Everyday / slang terms mapped to the words O*NET actually uses. This is the
// deterministic, keyless stand-in for semantic search: it makes the grounded
// data match how people really talk, without any external model or guessing.
const SYNONYMS: Record<string, string> = {
  coder: "software developer programmer",
  coding: "software developer programming",
  code: "software developer",
  programmer: "software developer",
  programming: "software developer",
  dev: "software developer",
  swe: "software developer",
  "front-end": "web developer software",
  frontend: "web developer software",
  backend: "software developer",
  fullstack: "software developer web",
  ux: "web digital interface designer user experience",
  ui: "web digital interface designer",
  cyber: "information security",
  cybersecurity: "information security analyst",
  infosec: "information security analyst",
  "data scientist": "data scientist statistician",
  "machine learning": "data scientist",
  ai: "data scientist computer research",
  doctor: "physician surgeon",
  doc: "physician",
  lawyer: "lawyer attorney legal",
  attorney: "lawyer",
  vet: "veterinarian",
  shrink: "psychologist counselor",
  therapist: "therapist counselor",
  accountant: "accountant auditor",
  electrician: "electrician",
  plumber: "plumber pipefitter",
  teacher: "teacher",
  nurse: "registered nurse",
};

function cleanQuery(q: string): string {
  const lower = q.toLowerCase();

  const tokens = lower
    .replace(/[^a-z0-9\s/.+-]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 0 && !STOP.has(w));

  // multi-word synonym phrases first
  let expansion = "";
  for (const phrase of Object.keys(SYNONYMS)) {
    if (phrase.includes(" ") && lower.includes(phrase)) {
      expansion += " " + SYNONYMS[phrase];
    }
  }
  // single-token synonyms
  for (const t of tokens) {
    if (SYNONYMS[t]) expansion += " " + SYNONYMS[t];
  }

  // ESCO everyday job-title phrasings -> standard occupation names
  for (const label of escoExpand(lower)) expansion += " " + label;

  const cleaned = (tokens.join(" ") + expansion).trim();
  return cleaned.length > 0 ? cleaned : q;
}

// Longest, most distinctive token — used to loosen an over-constrained query
// so it returns the nearest in-scope occupations instead of a flat no-match.
function longestToken(q: string): string | null {
  const t = cleanQuery(q)
    .split(/\s+/)
    .filter((w) => w.length >= 4)
    .sort((a, b) => b.length - a.length);
  return t[0] ?? null;
}

function mapRows(data: unknown): Occupation[] {
  return (data as Record<string, unknown>[]).map((row) => ({
    socCode: row.soc_code as string,
    title: row.title as string,
    description: (row.description as string) ?? "",
    tasks: (row.tasks as string[]) ?? [],
    skills: (row.skills as string[]) ?? [],
    knowledge: (row.knowledge as string[]) ?? [],
    education: (row.education as string) ?? undefined,
    experience: (row.experience as string) ?? undefined,
    onJobTraining: (row.on_job_training as string) ?? undefined,
    medianWage: (row.median_wage as number) ?? undefined,
    outlook: (row.outlook as string) ?? undefined,
    altTitles: (row.alt_titles as string[]) ?? [],
    related: (row.related as { socCode: string; title: string }[]) ?? [],
    workContext: (row.work_context as string[]) ?? [],
    automation: (row.automation as string) ?? undefined,
    growthPct: (row.growth_pct as number) ?? undefined,
  }));
}

// Retrieve the most relevant O*NET occupations for a query using the ranked,
// title-weighted `search_occupations` SQL function, with a synonym layer and a
// nearest-token fallback to reduce flat "no match" results.
export async function retrieveOccupations(
  query: string,
  limit = 5
): Promise<Occupation[]> {
  const sb = getSupabase();
  if (!sb) return [];

  const q = cleanQuery(query);
  const { data, error } = await sb.rpc("search_occupations", { q, k: limit });
  if (error) return [];
  if (data && (data as unknown[]).length > 0) return mapRows(data);

  // Fallback: loosen to the single most distinctive word.
  const token = longestToken(query);
  if (token && token !== q) {
    const { data: d2, error: e2 } = await sb.rpc("search_occupations", {
      q: token,
      k: limit,
    });
    if (!e2 && d2) return mapRows(d2);
  }
  return [];
}
