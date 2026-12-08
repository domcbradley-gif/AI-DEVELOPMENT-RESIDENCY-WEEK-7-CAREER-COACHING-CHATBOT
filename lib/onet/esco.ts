// ESCO (EU occupation classification) alternative-title layer. A bundled,
// internal map of ~29k everyday job-title phrasings -> a standard occupation
// name. Used only to expand a query so it matches the right O*NET occupation;
// it never adds facts to an answer. No live calls.
import aliases from "@/lib/data/esco-aliases.json";

const MAP = aliases as Record<string, string>;

// Find standard occupation names hidden in the user's phrasing, matching the
// longest job-title n-grams first (up to 4 words). Returns up to 3 labels.
export function escoExpand(query: string): string[] {
  const words = query
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter(Boolean);
  const used = new Array(words.length).fill(false);
  const found: string[] = [];

  for (let n = 4; n >= 1; n--) {
    for (let i = 0; i + n <= words.length; i++) {
      if (n === 1 && words[i].length < 6) continue;
      let overlap = false;
      for (let j = i; j < i + n; j++) if (used[j]) { overlap = true; break; }
      if (overlap) continue;
      const gram = words.slice(i, i + n).join(" ");
      const pref = MAP[gram];
      if (pref) {
        if (!found.includes(pref)) found.push(pref);
        for (let j = i; j < i + n; j++) used[j] = true;
        if (found.length >= 3) return found;
      }
    }
  }
  return found;
}
