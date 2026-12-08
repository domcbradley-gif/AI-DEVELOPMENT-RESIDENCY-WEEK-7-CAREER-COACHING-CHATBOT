import Chat from "@/app/components/Chat";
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
      <Chat />
      <footer className="site-footer">
        <p>
          Quinn only knows what&apos;s in the U.S. Department of Labor O*NET dataset and
          Bureau of Labor Statistics wage &amp; outlook data. It won&apos;t guess or make
          things up &mdash; if it doesn&apos;t have an answer, it says so.
        </p>
      </footer>
    </main>
  );
}
