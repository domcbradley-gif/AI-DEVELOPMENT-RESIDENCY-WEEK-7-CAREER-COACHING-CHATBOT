import Chat from "@/app/components/Chat";

export default function Home() {
  return (
    <main className="page">
      <header className="site-header">
        <h1>Career Coach</h1>
        <p>
          Plain-language answers about careers, grounded only in U.S. Department of Labor
          O*NET data &mdash; with the source named every time.
        </p>
      </header>
      <Chat />
    </main>
  );
}
