import type { OccupationFacts } from "@/lib/types";
import AddCareerButton from "@/app/components/AddCareerButton";

// Pull a direction + concise label out of the BLS outlook sentence so the
// fact card can colour it and keep it short.
function parseOutlook(s?: string) {
  if (!s) return null;
  const m = s.match(/([+-]?\d+(?:\.\d+)?)%/);
  const pct = m ? parseFloat(m[1]) : null;
  const label = (s.match(/\(([^;)]+)/)?.[1] ?? "").trim();
  let dir: "grow" | "flat" | "decline" = "flat";
  if (pct != null) dir = pct >= 1.5 ? "grow" : pct <= -1 ? "decline" : "flat";
  const pctStr = pct == null ? "" : `${pct > 0 ? "+" : ""}${pct}%`;
  return { pctStr, label, dir };
}

export default function FactCard({ facts, hideAdd = false }: { facts: OccupationFacts; hideAdd?: boolean }) {
  const hasWage = typeof facts.medianWage === "number";
  const ol = parseOutlook(facts.outlook);
  const hasEdu = !!facts.education;
  const hasExp = !!facts.experience;
  if (!hasWage && !ol && !hasEdu && !hasExp) return null;

  return (
    <section className="factcard" aria-label={`Key facts for ${facts.title}`}>
      <h3 className="factcard-title">
        {facts.title} <span className="soc">SOC {facts.socCode}</span>
      </h3>
      <dl className="facts">
        {hasWage && (
          <div className="fact">
            <dt>Median pay</dt>
            <dd className="pay">
              ${facts.medianWage!.toLocaleString("en-US")}
              <span className="unit"> / year</span>
            </dd>
          </div>
        )}
        {ol && (
          <div className="fact">
            <dt>Job outlook</dt>
            <dd>
              <span className={`pill pill-${ol.dir}`}>{ol.pctStr || ol.label}</span>
              {ol.label && <span className="outlook-label">{ol.label} · by 2035</span>}
            </dd>
          </div>
        )}
        {hasEdu && (
          <div className="fact">
            <dt>Typical education</dt>
            <dd>{facts.education}</dd>
          </div>
        )}
        {hasExp && (
          <div className="fact">
            <dt>Experience needed</dt>
            <dd>{facts.experience}</dd>
          </div>
        )}
        {facts.onJobTraining && (
          <div className="fact">
            <dt>Typical training</dt>
            <dd>{facts.onJobTraining}</dd>
          </div>
        )}
      </dl>
      {facts.workContext && facts.workContext.length > 0 && (
        <div className="conditions">
          <span className="conditions-label">Working conditions &middot; O*NET</span>
          <ul className="condition-tags">
            {facts.workContext.map((c, i) => (
              <li key={i} className="condition-tag">
                {c}
              </li>
            ))}
          </ul>
        </div>
      )}
      {facts.automation && (
        <p className="automation-note">
          <span className="automation-label">Automation exposure (estimate):</span>{" "}
          {facts.automation}
        </p>
      )}
      <p className="factcard-note">Pay &amp; outlook: U.S. Bureau of Labor Statistics, 2025–35 projections</p>
      {!hideAdd && <AddCareerButton facts={facts} />}
    </section>
  );
}
