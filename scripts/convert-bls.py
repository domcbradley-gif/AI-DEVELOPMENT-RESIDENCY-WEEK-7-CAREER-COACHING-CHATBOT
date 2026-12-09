#!/usr/bin/env python3
"""Convert the BLS Employment Projections 'occupation.xlsx' (Table 1.2) into a
clean CSV the ingest script can read: soc_code, occ_type, median_wage,
pct_change, education. Run on the user's machine (openpyxl/pandas available)."""
import sys, csv, re
import pandas as pd

SRC = sys.argv[1] if len(sys.argv) > 1 else "data/occupation.xlsx"
OUT = sys.argv[2] if len(sys.argv) > 2 else "data/bls_occupation.csv"

raw = pd.read_excel(SRC, sheet_name="Table 1.2", header=None, dtype=str, engine="openpyxl")

# Find the header row: the one containing 'National Employment Matrix code'
hdr_idx = None
for i in range(min(15, len(raw))):
    joined = " ".join(str(x) for x in raw.iloc[i].tolist())
    if "Matrix code" in joined:
        hdr_idx = i
        break
if hdr_idx is None:
    sys.exit("Could not find the header row (no 'Matrix code' cell in first 15 rows).")

header = [str(x).strip() for x in raw.iloc[hdr_idx].tolist()]

def col(substr):
    for j, h in enumerate(header):
        if substr.lower() in h.lower():
            return j
    return None

c_code = col("Matrix code")
c_type = col("Occupation type")
c_pct  = col("change, percent")
c_wage = col("Median annual wage")
c_edu  = col("Typical education")
c_exp  = col("Work experience")
c_ojt  = col("on-the-job training")

if c_code is None or c_wage is None or c_pct is None:
    sys.exit(f"Missing expected columns. Found header: {header}")

def num(v):
    if v is None: return ""
    s = str(v).strip().replace(",", "").replace("$", "")
    if s in ("", "nan", "—", "-", "N/A", "NA"): return ""
    m = re.search(r"-?\d+(?:\.\d+)?", s)
    return m.group(0) if m else ""

rows = []
for i in range(hdr_idx + 1, len(raw)):
    r = raw.iloc[i].tolist()
    code = str(r[c_code]).strip() if c_code is not None and c_code < len(r) else ""
    if not re.match(r"^\d{2}-\d{4}$", code):   # 6-digit SOC only
        continue
    occ_type = str(r[c_type]).strip() if c_type is not None and c_type < len(r) else ""
    wage = num(r[c_wage]) if c_wage < len(r) else ""
    pct  = num(r[c_pct]) if c_pct < len(r) else ""
    edu  = str(r[c_edu]).strip() if c_edu is not None and c_edu < len(r) else ""
    if edu in ("nan", "—", "-"): edu = ""
    exp  = str(r[c_exp]).strip() if c_exp is not None and c_exp < len(r) else ""
    if exp in ("nan", "—", "-"): exp = ""
    ojt  = str(r[c_ojt]).strip() if c_ojt is not None and c_ojt < len(r) else ""
    if ojt in ("nan", "—", "-", "None"): ojt = ""
    rows.append([code, occ_type, wage, pct, edu, exp, ojt])

with open(OUT, "w", newline="", encoding="utf-8") as f:
    w = csv.writer(f)
    w.writerow(["soc_code", "occ_type", "median_wage", "pct_change", "education", "experience", "on_job_training"])
    w.writerows(rows)

print(f"Wrote {len(rows)} rows to {OUT}")
line_items = sum(1 for r in rows if r[1].lower() == "line item")
with_wage = sum(1 for r in rows if r[2])
print(f"  line items: {line_items}  |  rows with a median wage: {with_wage}")
