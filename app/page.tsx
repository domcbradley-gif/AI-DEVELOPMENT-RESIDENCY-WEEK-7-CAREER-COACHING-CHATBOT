import Workspace from "@/app/components/Workspace";
import OwlMark from "@/app/components/OwlMark";

const USE_CASES = [
  {
    tag: "Explore a career",
    q: "What does a wind turbine technician do all day?",
    note: "Real day-to-day tasks and skills, in plain language.",
  },
  {
    tag: "Compare two roles",
    q: "Compare registered nurses and software developers",
    note: "Pay, outlook, and education side by side.",
  },
  {
    tag: "Find careers by filter",
    q: "Computer & Math jobs that need no degree",
    note: "Browse by education, experience, and field.",
  },
  {
    tag: "Plan how to break in",
    q: "What do I learn to become a product manager, and how do I prove it?",
    note: "Skills to build and the work that proves them.",
  },
];

const PROMISES = [
  {
    t: "Cites every answer",
    d: "Every answer names the occupation it's based on, so you can always check it.",
  },
  {
    t: "Admits what it doesn't know",
    d: "If it's not in the data, Quinn says “I don't have that” — it never guesses.",
  },
  {
    t: "Government data only",
    d: "Only U.S. Department of Labor and BLS data — never the open internet.",
  },
  {
    t: "Built to be accessible",
    d: "Keyboard- and screen-reader-friendly, meeting WCAG 2.1 AA.",
  },
];

const SOURCES = [
  { t: "O*NET", d: "Tasks, skills, knowledge, and education for ~1,000 occupations." },
  { t: "BLS", d: "Median pay, 2025–35 growth outlook, and experience typically needed." },
  { t: "Tech Fleet", d: "For tech roles: what to learn next and the deliverables that prove it." },
  { t: "ESCO", d: "~29,000 alternative job titles, so Quinn gets how you phrase things." },
];

export default function Home() {
  return (
    <main className="landing">
      <nav className="site-nav">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">
            <OwlMark size={28} />
          </span>
          <div className="brand-text">
            <span className="brand-name">Quinn</span>
            <span className="tagline">career coach</span>
          </div>
        </div>
        <a href="/app" className="nav-cta">Ask Quinn</a>
      </nav>

      <section className="hero">
        <div className="hero-copy">
        <p className="eyebrow">Grounded in U.S. government data &middot; cites every answer</p>
        <h1>Find a career that fits &mdash; with answers you can trust.</h1>
        <p className="hero-sub">
          Quinn tells you what a job really involves, what it pays, whether it&apos;s
          growing, and how to break in &mdash; in plain language, drawn only from U.S.
          government data. It names the job behind every answer and says &ldquo;I don&apos;t
          have that&rdquo; instead of guessing.
        </p>
        <ul className="hero-promises">
          <li>Cites the occupation behind every answer</li>
          <li>Only U.S. Department of Labor data &mdash; never the open web</li>
          <li>Says &ldquo;I don&apos;t have that&rdquo; instead of making things up</li>
        </ul>
        <a href="/app" className="cta">Ask Quinn &mdash; it&apos;s free</a>

        </div>

        <div id="demo" className="demo-frame">
          <div className="demo-bar" aria-hidden="true">
            <span></span>
            <span></span>
            <span></span>
          </div>
          <div className="demo-body">
            <Workspace launcher />
          </div>
        </div>
      </section>

      <section className="section how">
        <h2>How Quinn answers</h2>
        <ol className="steps">
          <li className="step">
            <span className="step-n">1</span>
            <div>
              <h3>Ask in plain language</h3>
              <p>Type a question the way you&apos;d say it &mdash; a job, an interest, or a filter.</p>
            </div>
          </li>
          <li className="step">
            <span className="step-n">2</span>
            <div>
              <h3>Quinn checks only its trusted data</h3>
              <p>O*NET, BLS, Tech Fleet, and ESCO &mdash; never the open internet or an AI&apos;s guesses.</p>
            </div>
          </li>
          <li className="step">
            <span className="step-n">3</span>
            <div>
              <h3>You get a cited answer</h3>
              <p>Plain words, the job named, pay and outlook shown, and the source every time.</p>
            </div>
          </li>
        </ol>
      </section>

      <section className="section usecases">
        <h2>What you can ask</h2>
        <div className="usecase-grid">
          {USE_CASES.map((u) => (
            <div key={u.tag} className="usecase">
              <span className="usecase-tag">{u.tag}</span>
              <p className="usecase-q">&ldquo;{u.q}&rdquo;</p>
              <p className="usecase-note">{u.note}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="section trust">
        <h2>Grounded by design</h2>
        <p className="section-lead">
          The whole point of Quinn is that it won&apos;t make things up. Here&apos;s how
          that&apos;s built in.
        </p>
        <div className="trust-grid">
          {PROMISES.map((p) => (
            <div key={p.t} className="trust-card">
              <span className="check" aria-hidden="true">&#10003;</span>
              <h3>{p.t}</h3>
              <p>{p.d}</p>
            </div>
          ))}
        </div>

        <h3 className="sources-head">Where the facts come from</h3>
        <div className="source-grid">
          {SOURCES.map((s) => (
            <div key={s.t} className="source-card">
              <span className="source-name">{s.t}</span>
              <p>{s.d}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className="site-footer">
        <p>
          Quinn is a closed system: it answers only from the trusted datasets above,
          never the open internet. It won&apos;t guess &mdash; if it doesn&apos;t have an
          answer, it says so.
        </p>
      </footer>
    </main>
  );
}
