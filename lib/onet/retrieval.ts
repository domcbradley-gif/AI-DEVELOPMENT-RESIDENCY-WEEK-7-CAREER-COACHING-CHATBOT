import { getSupabase } from "@/lib/supabase";
import { Occupation } from "@/lib/types";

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

function cleanQuery(q: string): string {
  const cleaned = q
    .toLowerCase()
    .replace(/[^a-z0-9\s/.+-]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 0 && !STOP.has(w))
    .join(" ")
    .trim();
  return cleaned.length > 0 ? cleaned : q;
}

// Retrieve the most relevant O*NET occupations for a query, using the ranked
// `search_occupations` SQL function (title-weighted). TODO: add pgvector
// semantic search so meaning-based queries (e.g. slang like "coder") resolve.
export async function retrieveOccupations(
  query: string,
  limit = 5
): Promise<Occupation[]> {
  const sb = getSupabase();
  if (!sb) return [];

  const { data, error } = await sb.rpc("search_occupations", {
    q: cleanQuery(query),
    k: limit,
  });
  if (error || !data) return [];

  return (data as Record<string, unknown>[]).map((row) => ({
    socCode: row.soc_code as string,
    title: row.title as string,
    description: (row.description as string) ?? "",
    tasks: (row.tasks as string[]) ?? [],
    skills: (row.skills as string[]) ?? [],
    knowledge: (row.knowledge as string[]) ?? [],
    education: (row.education as string) ?? undefined,
    medianWage: (row.median_wage as number) ?? undefined,
    outlook: (row.outlook as string) ?? undefined,
    altTitles: (row.alt_titles as string[]) ?? [],
  }));
}
