import Workspace from "@/app/components/Workspace";
import OwlMark from "@/app/components/OwlMark";

export default function Home() {
  return (
    <main className="page">
      <header className="site-header">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">
            <OwlMark size={34} />
          </span>
          <div className="brand-text">
            <h1>Quinn</h1>
            <p className="tagline">your career coach</p>
          </div>
        </div>
        <p className="intro">
          Ask me anything about a career &mdash; what it involves, the skills, the pay,
          and whether it&apos;s growing. I answer only from U.S. Department of Labor
          data, and I always tell you which job I&apos;m looking at.
        </p>
        <p className="grounding">
          <span className="dot" aria-hidden="true" />
          Grounded in O*NET + BLS data
        </p>
      </header>
      <Workspace />
      <footer className="site-footer">
        <details className="data-note">
          <summary>How Quinn answers &mdash; and where the facts come from</summary>
          <p>
            Quinn is a <b>closed</b> system: it answers only from a few trusted,
            built-in datasets &mdash; never the open internet or an AI&apos;s own
            guesses. If the answer isn&apos;t in the data, it says so plainly.
          </p>
          <ul>
            <li>
              <b>O*NET</b> (U.S. Department of Labor) &mdash; the day-to-day tasks,
              skills, knowledge, and education for about 1,000 occupations.
            </li>
            <li>
              <b>BLS</b> (U.S. Bureau of Labor Statistics) &mdash; median pay and the
              2025&ndash;35 job-growth outlook.
            </li>
            <li>
              <b>Tech Fleet Skills &amp; Practices Framework</b> &mdash; for tech roles,
              what to learn next, the tools to pick up, and the deliverables that prove
              each skill, plus a transition path for career-changers.
            </li>
            <li>
              <b>ESCO</b> (the EU&apos;s occupation vocabulary) &mdash; about 29,000
              alternative job titles, so Quinn recognises the many different ways people
              name the same job and can point you to the right occupation.
            </li>
          </ul>
          <p>
            These layers work together: O*NET and BLS describe <i>what a job is, what it
            pays, and where it&apos;s heading</i>; the Tech Fleet framework adds <i>how to
            get there and show you can do the work</i>. Every answer names the source it
            used, so you can always check it.
          </p>
        </details>
      </footer>
    </main>
  );
}
