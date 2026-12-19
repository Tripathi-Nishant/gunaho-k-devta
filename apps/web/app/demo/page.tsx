import Link from "next/link";

export default function DemoPage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col items-center justify-center px-6 py-24 text-center">
      <p className="font-mono text-xs uppercase tracking-[0.25em] text-crimson">
        Director&apos;s Cut
      </p>
      <h1 className="mt-4 font-display text-4xl text-parchment md:text-5xl">
        2-Minute <span className="italic text-brass">Demo</span>
      </h1>
      <p className="mt-4 text-frost">
        8 scripted bot Elves running real Web Worker keygen &amp; signing arrive in Phase 8.
      </p>
      <Link href="/" className="mt-8 font-mono text-xs uppercase tracking-widest text-brass hover:underline">
        Back to Home
      </Link>
    </main>
  );
}
