#!/usr/bin/env python3
"""Build a compact ESCO alternative-title -> preferred-title map for retrieval.
Usage: python3 scripts/build-esco.py "<path to occupations_en.csv>" """
import csv, json, sys, re

SRC = sys.argv[1]
OUT = "lib/data/esco-aliases.json"

GENERIC = {
    "expert","specialist","manager","assistant","officer","worker","operator",
    "coordinator","analyst","consultant","engineer","technician","director",
    "administrator","supervisor","professional","agent","adviser","advisor",
}

amap = {}
with open(SRC, encoding="utf-8") as f:
    for row in csv.DictReader(f):
        pref = (row.get("preferredLabel") or "").strip()
        if not pref:
            continue
        alts = (row.get("altLabels") or "").split("\n")
        for a in alts:
            a = a.strip().lower()
            if len(a) < 5:
                continue
            if re.search(r"\d", a):
                continue
            # skip single generic words (would over-match)
            if " " not in a and a in GENERIC:
                continue
            if a == pref.lower():
                continue
            if a not in amap:              # first occurrence wins
                amap[a] = pref

json.dump(amap, open(OUT, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
print(f"Wrote {OUT}: {len(amap)} alias->occupation entries")
import os; print("size:", round(os.path.getsize(OUT)/1024), "KB")
# quick lookups
for t in ["coder","programmer","sonographer","data wrangler","ux designer","care assistant"]:
    print(f"  {t!r:20} -> {amap.get(t)}")
