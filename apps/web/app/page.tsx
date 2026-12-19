import Link from "next/link";

export default function HomePage() {
  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center px-6 py-24 text-center">
      <p className="font-mono text-xs uppercase tracking-[0.28em] text-brass">
        Operation North Pole · Phase 0 Scaffold
      </p>
      <h1 className="mt-6 max-w-4xl font-display text-[clamp(3.2rem,8vw,7rem)] leading-[0.95] tracking-tight text-parchment">
        Everyone gives.
        <br />
        <span className="italic text-brass">No one</span> sees.
      </h1>
      <p className="mt-6 max-w-xl text-base text-frost md:text-lg">
        Secret Santa with a fairness proof you can check yourself. Blinded tags,
        signed confirmations, and leak-free dropout handling.
      </p>
      <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
        <Link
          href="/create"
          className="wax-shadow rounded-full bg-crimson px-7 py-3.5 text-sm font-medium text-parchment transition hover:bg-crimson-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brass"
        >
          Open a Workshop
        </Link>
        <Link
          href="/demo"
          className="rounded-full border border-parchment/15 bg-ink/80 px-7 py-3.5 text-sm font-medium text-parchment transition hover:border-brass/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brass"
        >
          Try the 2-minute demo
        </Link>
      </div>
      <nav
        aria-label="Primary routes"
        className="mt-14 flex flex-wrap items-center justify-center gap-6 font-mono text-xs uppercase tracking-widest text-frost/80"
      >
        <Link href="/verify" className="hover:text-brass">
          The Ledger
        </Link>
        <Link href="/how-it-works" className="hover:text-brass">
          Elf Academy
        </Link>
      </nav>
    </main>
  );
}
