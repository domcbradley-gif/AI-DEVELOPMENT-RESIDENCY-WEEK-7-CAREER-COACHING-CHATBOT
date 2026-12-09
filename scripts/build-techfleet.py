#!/usr/bin/env python3
"""Build a compact, bundled Tech Fleet 'Skills & Practices Framework' data file
for the app from a local clone of techfleetworks/skills-and-practices-framework.
Usage: python3 scripts/build-techfleet.py <path-to-clone>"""
import json, sys, os

SRC = sys.argv[1] if len(sys.argv) > 1 else os.path.expanduser("~/spf-src")
FW = os.path.join(SRC, "data/json/framework-data")
TR = os.path.join(SRC, "data/json/career-transitioning")
OUT = "lib/data/techfleet.json"

# Tech Fleet job function -> nearest O*NET SOC (for alignment with the fact card)
SOC = {
    "ux-designer": "15-1255.00", "ui-designer": "15-1255.00",
    "ux-researcher": "15-1255.00", "product-designer": "15-1255.00",
    "ux-writer": "27-3042.00", "project-manager": "13-1082.00",
    "engineer": "15-1252.00", "product-owner": "13-1082.00",
    "product-manager": "13-1082.00", "business-analyst": "13-1111.00",
    "agile-coach": "13-1082.00",
}
# transition guide file (by role slug)
TRANS = {
    "ux-designer": "Transitioning_into_UX_Design.json",
    "ux-researcher": "Transitioning_into_UX_Research.json",
    "ux-writer": "Transitioning_into_UX_Writing.json",
    "engineer": "Transitioning_into_Software_Engineering.json",
    "product-manager": "Transitioning_into_Product_Management.json",
    "product-owner": "Transitioning_into_Product_Ownership.json",
    "business-analyst": "Transitioning_into_Business_Analysis.json",
    "agile-coach": "Transitioning_into_Agile_Coaching.json",
}

def labels(v, cap=None):
    out = []
    if isinstance(v, list):
        for x in v:
            if isinstance(x, dict):
                lab = x.get("label")
                if lab: out.append(lab)
            elif isinstance(x, str) and x.strip():
                out.append(x.strip())
    elif isinstance(v, str) and v.strip():
        out = [s.strip() for s in v.split(",") if s.strip()]
    # dedupe keep order
    seen=set(); ded=[]
    for o in out:
        if o.lower() not in seen:
            seen.add(o.lower()); ded.append(o)
    return ded[:cap] if cap else ded

def first_text(v):
    if isinstance(v, str): return v.strip()
    return ""

jf = json.load(open(os.path.join(FW, "job-functions.json")))
roles = []
for r in jf:
    slug = r["slug"]
    role = {
        "slug": slug,
        "name": r["Job Function"],
        "socCode": SOC.get(slug),
        "description": (r.get("Job Function Description") or "").strip()[:500],
        "otherTitles": labels(r.get("Other Job Titles You May See in the World"), 6),
        "foundationalSkills": labels(r.get("Foundational Skills"), 10),
        "skills": labels(r.get("Skills Required for the Role") or r.get("Skills"), 12),
        "tools": labels(r.get("Required Tools"), 10),
        "deliverables": labels(r.get("Responsible Deliverables"), 10),
        "specializations": labels(r.get("Possible Specializations"), 6),
    }
    # transition guidance (for career-changers)
    tf = TRANS.get(slug)
    if tf and os.path.exists(os.path.join(TR, tf)):
        entries = json.load(open(os.path.join(TR, tf)))
        firstSteps, foundTo, toolsTo = [], [], []
        dayInLife = ""; training = ""
        for e in entries:
            firstSteps += labels(e.get("First Steps"))
            foundTo += labels(e.get("Foundational Skills to Build"))
            toolsTo += labels(e.get("Tools to Learn"))
            if not dayInLife:
                dayInLife = first_text(e.get("A Day in the Life"))
            if not training:
                training = first_text(e.get("Training Recommendations"))
        def dd(x, cap):
            seen=set(); o=[]
            for i in x:
                if i.lower() not in seen: seen.add(i.lower()); o.append(i)
            return o[:cap]
        role["transition"] = {
            "firstSteps": dd(firstSteps, 7),
            "training": training[:420],
            "foundationalToBuild": dd(foundTo, 10),
            "toolsToLearn": dd(toolsTo, 8),
            "dayInLife": dayInLife[:450],
        }
    else:
        role["transition"] = None
    roles.append(role)

# Skill guides: how to build (activities), prove (deliverables), and learn more.
sk = json.load(open(os.path.join(FW, "skills.json")))
dl = json.load(open(os.path.join(FW, "deliverables.json")))
# invert deliverables -> which skills they prove
proves = {}
for d in dl:
    dn = d.get("Deliverable Name")
    for sref in labels(d.get("Required Skills for the Deliverable")):
        proves.setdefault(sref, [])
        if dn and dn not in proves[sref]:
            proves[sref].append(dn)
skillGuides = {}
for sk_item in sk:
    name = sk_item.get("Skill Name")
    if not name:
        continue
    learn = (sk_item.get("Where Can I Learn More?") or "").strip()
    acts = labels(sk_item.get("Activities Involving the Skill"), 3)
    prove = proves.get(name, [])[:3]
    if not (learn or acts or prove):
        continue
    skillGuides[name] = {
        "build": acts,
        "prove": prove,
        "learn": learn[:200],
    }

data = {
    "source": "Tech Fleet — Skills & Practices Framework (v1)",
    "sourceUrl": "https://github.com/techfleetworks/skills-and-practices-framework",
    "license": "See repository (CC-BY-style); used as an internal grounded data layer.",
    "roles": roles,
    "skillGuides": skillGuides,
}
os.makedirs("lib/data", exist_ok=True)
json.dump(data, open(OUT, "w"), indent=2, ensure_ascii=False)
print(f"Wrote {OUT}: {len(roles)} roles, {len(skillGuides)} skill guides")
print("size:", os.path.getsize(OUT), "bytes")
