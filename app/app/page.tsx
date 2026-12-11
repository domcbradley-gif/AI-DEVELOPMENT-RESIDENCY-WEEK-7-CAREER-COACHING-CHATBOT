import Link from "next/link";
import OwlMark from "@/app/components/OwlMark";
import Workspace from "@/app/components/Workspace";

type SP = { q?: string; tab?: string };

export default async function AppPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const tab =
    sp.tab === "browse" || sp.tab === "fit" || sp.tab === "bridge" || sp.tab === "plan"
      ? sp.tab
      : "ask";
  return (
    <main className="app-page">
      <header className="app-nav">
        <Link href="/" className="brand app-brand">
          <span className="brand-mark" aria-hidden="true">
            <OwlMark size={26} />
          </span>
          <span className="brand-name">Quinn</span>
        </Link>
        <Link href="/" className="nav-cta">&larr; Back to home</Link>
      </header>
      <Workspace initialQ={sp.q} initialTab={tab} />
    </main>
  );
}
