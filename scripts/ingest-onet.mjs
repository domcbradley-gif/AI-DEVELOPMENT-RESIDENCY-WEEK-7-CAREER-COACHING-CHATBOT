#!/usr/bin/env node
// Ingest the O*NET 31.0 CSV database into Supabase.
// Run from your machine (full network): `npm run ingest`
import { createClient } from "@supabase/supabase-js";
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import dotenv from "dotenv";
dotenv.config({ path: ".env.local" });
dotenv.config();

const DATA = join(process.cwd(), "data", "db_31_0_csv");
const DATA_ROOT = join(process.cwd(), "data");
const SUPA_URL = process.env.SUPABASE_URL;
const SUPA_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPA_URL || !SUPA_KEY) {
  console.error("Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local");
  process.exit(1);
}
if (!existsSync(DATA)) {
  console.error(`Missing O*NET data at ${DATA}`);
  console.error("Unzip db_31_0_csv.zip so the .csv files sit in ./data/db_31_0_csv/");
  process.exit(1);
}

const supabase = createClient(SUPA_URL, SUPA_KEY, { auth: { persistSession: false } });

// --- robust CSV parser (handles quoted fields, commas, escaped quotes) -----
function parseCsv(text) {
  const rows = [];
  let field = "", row = [], inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') { field += '"'; i++; }
        else inQuotes = false;
      } else field += c;
    } else {
      if (c === '"') inQuotes = true;
      else if (c === ",") { row.push(field); field = ""; }
      else if (c === "\n") { row.push(field); rows.push(row); row = []; field = ""; }
      else if (c === "\r") { /* skip */ }
      else field += c;
    }
  }
  if (field.length > 0 || row.length > 0) { row.push(field); rows.push(row); }
  return rows;
}

function readCsv(file) {
  const path = join(DATA, file);
  if (!existsSync(path)) { console.warn(`(skip) ${file} not found`); return []; }
  const rows = parseCsv(readFileSync(path, "utf8"));
  if (rows.length === 0) return [];
  const header = rows[0];
  return rows.slice(1).filter((r) => r.length >= header.length).map((r) => {
    const o = {};
    header.forEach((h, i) => (o[h] = r[i]));
    return o;
  });
}

const SOC = "O*NET-SOC Code";
const dedupe = (a) => [...new Set(a)];

// group a value column by SOC code
function group(rows, valueKey, filter) {
  const m = new Map();
  for (const r of rows) {
    if (filter && !filter(r)) continue;
    const k = r[SOC];
    const v = r[valueKey];
    if (!k || !v) continue;
    if (!m.has(k)) m.set(k, []);
    m.get(k).push(v);
  }
  return m;
}

// collect important elements (Importance scale, value >= min), sorted desc
function importantElements(rows, min, limit) {
  const byCode = new Map();
  for (const r of rows) {
    if (r["Scale ID"] !== "IM") continue;
    const val = parseFloat(r["Data Value"]);
    if (!(val >= min)) continue;
    const k = r[SOC];
    if (!byCode.has(k)) byCode.set(k, []);
    byCode.get(k).push({ name: r["Element Name"], val });
  }
  const out = new Map();
  for (const [k, arr] of byCode) {
    arr.sort((a, b) => b.val - a.val);
    out.set(k, dedupe(arr.map((x) => x.name)).slice(0, limit));
  }
  return out;
}

// --- BLS pay & outlook (Employment Projections Table 1.2) ------------------
function readBlsCsv() {
  const path = join(DATA_ROOT, "bls_occupation.csv");
  if (!existsSync(path)) {
    console.warn("(skip) data/bls_occupation.csv not found \u2014 run convert-bls.py first");
    return new Map();
  }
  const rows = parseCsv(readFileSync(path, "utf8"));
  const header = rows[0];
  const idx = (name) => header.indexOf(name);
  const iCode = idx("soc_code"), iType = idx("occ_type"), iWage = idx("median_wage"),
        iPct = idx("pct_change"), iEdu = idx("education"), iExp = idx("experience"),
        iOjt = idx("on_job_training");
  const m = new Map();
  for (const r of rows.slice(1)) {
    const code = r[iCode];
    if (!code) continue;
    m.set(code, { type: r[iType] || "", wage: r[iWage] || "", pct: r[iPct] || "", edu: r[iEdu] || "", exp: r[iExp] || "", ojt: r[iOjt] || "" });
  }
  return m;
}

function outlookText(pct) {
  if (pct === "" || pct == null) return undefined;
  const p = parseFloat(pct);
  if (Number.isNaN(p)) return undefined;
  const sign = p > 0 ? "+" : "";
  let label;
  if (p >= 7) label = "much faster than average";
  else if (p >= 4.5) label = "faster than average";
  else if (p >= 1.5) label = "about as fast as average";
  else if (p >= -1.0) label = "little or no change";
  else label = "projected to decline";
  return `${sign}${p}% projected change, 2025\u20132035 (${label}; the average across all U.S. jobs is +3.5%)`;
}

async function main() {
  console.log("Reading O*NET 31.0 CSVs...");
  const occ = readCsv("occupation_data.csv");

  // Tasks: Core first, then the rest.
  const taskRows = readCsv("task_statements.csv");
  taskRows.sort((a, b) => (a["Task Type"] === "Core" ? -1 : 1) - (b["Task Type"] === "Core" ? -1 : 1));
  const tasks = group(taskRows, "Task");

  const essential = readCsv("essential_skills.csv");
  const transferable = readCsv("transferable_skills.csv");
  const essSkills = importantElements(essential, 3.0, 12);
  const transSkills = importantElements(transferable, 3.0, 8);

  const knowledge = importantElements(readCsv("knowledge.csv"), 3.0, 10);
  const altTitles = group(readCsv("sample_of_reported_titles.csv"), "Reported Job Title");
  const jobZone = group(readCsv("job_zones.csv"), "Job Zone");
  const bls = readBlsCsv();

  // Related ("careers like this") occupations, ordered by O*NET's Index.
  const relatedRows = readCsv("related_occupations.csv");
  const relatedByCode = new Map();
  for (const r of relatedRows) {
    const k = r[SOC];
    if (!k) continue;
    if (!relatedByCode.has(k)) relatedByCode.set(k, []);
    relatedByCode.get(k).push({
      socCode: r["Related O*NET-SOC Code"],
      title: r["Related Title"],
      idx: parseInt(r["Index"], 10) || 999,
    });
  }
  const related = new Map();
  for (const [k, arr] of relatedByCode) {
    arr.sort((a, b) => a.idx - b.idx);
    related.set(k, arr.slice(0, 6).map((x) => ({ socCode: x.socCode, title: x.title })));
  }

  // Work context -> plain-language sustainability signals (O*NET CX scale 1-5).
  const WC = new Set([
    "Spend Time Sitting", "Spend Time Standing", "Spend Time Walking or Running",
    "Time Pressure", "Freedom to Make Decisions", "Contact With Others",
    "Degree of Automation", "Importance of Repeating Same Tasks",
  ]);
  const wcByCode = new Map();
  for (const r of readCsv("work_context.csv")) {
    if (r["Scale ID"] !== "CX") continue;
    const name = (r["Element Name"] || "").trim();
    if (!WC.has(name)) continue;
    const code = r[SOC];
    if (!wcByCode.has(code)) wcByCode.set(code, {});
    wcByCode.get(code)[name] = parseFloat(r["Data Value"]);
  }
  function workContextLabels(v) {
    const out = [];
    const sit = v["Spend Time Sitting"];
    const active = Math.max(v["Spend Time Standing"] ?? 0, v["Spend Time Walking or Running"] ?? 0);
    if (sit != null || active) {
      if ((sit ?? 0) >= 3.75 && active < 3.25) out.push("Mostly seated");
      else if (active >= 3.75) out.push("On your feet much of the day");
      else out.push("A mix of sitting and moving");
    }
    const tp = v["Time Pressure"];
    if (tp != null) out.push(tp >= 4.0 ? "Often under time pressure" : tp >= 2.75 ? "Some time pressure" : "Generally steady pace");
    const fr = v["Freedom to Make Decisions"];
    if (fr != null) out.push(fr >= 4.0 ? "A lot of freedom in how you work" : fr >= 3.0 ? "Some freedom in how you work" : "Closely directed work");
    const co = v["Contact With Others"];
    if (co != null) out.push(co >= 4.0 ? "Lots of contact with people" : co >= 2.75 ? "A moderate amount of people contact" : "Often works independently");
    return out;
  }
  // Automation-exposure ESTIMATE from O*NET routine/automation signals + the
  // outlook reports' framework (routine work is more exposed). Not a prediction.
  function automationLabel(v) {
    const da = v["Degree of Automation"];
    const rt = v["Importance of Repeating Same Tasks"];
    if (da == null && rt == null) return undefined;
    const score = 0.6 * (da ?? rt ?? 0) + 0.4 * (rt ?? da ?? 0);
    if (score >= 3.3) return "Higher \u2014 the work is fairly routine and automatable";
    if (score >= 2.6) return "Moderate \u2014 a mix of routine and non-routine work";
    return "Lower \u2014 varied, hands-on or non-routine work";
  }

  // Interests (RIASEC): top types by Occupational Interest score.
  const interestRows = readCsv("career_interest_types.csv").filter((r) => r["Scale ID"] === "OI");
  const interestsByCode = new Map();
  for (const r of interestRows) {
    const k = r[SOC];
    if (!interestsByCode.has(k)) interestsByCode.set(k, []);
    interestsByCode.get(k).push({ name: r["Element Name"], val: parseFloat(r["Data Value"]) });
  }
  const interests = new Map();
  for (const [k, arr] of interestsByCode) {
    arr.sort((a, b) => b.val - a.val);
    interests.set(k, arr.slice(0, 3).map((x) => x.name));
  }

  // Job Zone -> education sentence.
  const zoneRef = new Map();
  for (const r of readCsv("job_zone_reference.csv")) {
    zoneRef.set(r["Job Zone"], `${r["Name"]} ${r["Education"] ?? ""}`.trim());
  }

  const records = occ.map((o) => {
    const code = o[SOC];
    const t = dedupe(tasks.get(code) ?? []);
    const sk = dedupe([...(essSkills.get(code) ?? []), ...(transSkills.get(code) ?? [])]);
    const kn = knowledge.get(code) ?? [];
    const at = dedupe(altTitles.get(code) ?? []);
    const intr = interests.get(code) ?? [];
    const zone = (jobZone.get(code) ?? [])[0];
    const zoneEdu = zone ? zoneRef.get(zone) ?? `Job Zone ${zone}` : undefined;
    const b = bls.get(code.split(".")[0]);
    const median_wage = b && b.wage ? Number(b.wage) : undefined;
    const outlook = b ? outlookText(b.pct) : undefined;
    const education = b && b.edu ? b.edu : zoneEdu;
    const experience = b && b.exp ? b.exp : undefined;
    const on_job_training = b && b.ojt ? b.ojt : undefined;
    const automation = wcByCode.has(code) ? automationLabel(wcByCode.get(code)) : undefined;
    const growth_pct = b && b.pct ? Number(b.pct) : undefined;
    const relatedRoles = related.get(code) ?? [];
    const work_context = wcByCode.has(code) ? workContextLabels(wcByCode.get(code)) : [];
    const search_text = [o.Title, o.Description, ...t, ...sk, ...at, ...intr].join(" ");
    return {
      soc_code: code,
      title: o.Title,
      description: o.Description ?? "",
      tasks: t,
      skills: sk,
      knowledge: kn,
      interests: intr,
      education,
      experience,
      on_job_training,
      related: relatedRoles,
      work_context,
      automation,
      growth_pct,
      median_wage,
      outlook,
      alt_titles: at,
      search_text,
    };
  });

  console.log(`Upserting ${records.length} occupations...`);
  for (let i = 0; i < records.length; i += 200) {
    const batch = records.slice(i, i + 200);
    const { error } = await supabase
      .from("occupations")
      .upsert(batch, { onConflict: "soc_code" });
    if (error) { console.error("\n", error); process.exit(1); }
    process.stdout.write(`\r  ${Math.min(i + 200, records.length)}/${records.length}`);
  }
  const withWage = records.filter((r) => r.median_wage != null).length;
  const withOutlook = records.filter((r) => r.outlook != null).length;
  console.log(`\nDone. ${records.length} occupations loaded.`);
  console.log(`  with median wage: ${withWage}  |  with outlook: ${withOutlook}`);
}

main().catch((e) => { console.error(e); process.exit(1); });
