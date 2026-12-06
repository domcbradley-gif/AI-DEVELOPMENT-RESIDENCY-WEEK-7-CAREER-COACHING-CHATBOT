import { getSupabase } from "@/lib/supabase";
import { Occupation } from "@/lib/types";

// Retrieve the most relevant O*NET occupations for a query.
// Uses the ranked `search_occupations` SQL function (title-weighted, OR-matched),
// so the best match comes first. TODO: add pgvector semantic search on top.
export async function retrieveOccupations(
  query: string,
  limit = 5
): Promise<Occupation[]> {
  const sb = getSupabase();
  if (!sb) return [];

  const { data, error } = await sb.rpc("search_occupations", { q: query, k: limit });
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
