import Link from "next/link";

export default function VerifyPage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col items-center justify-center px-6 py-24 text-center">
      <p className="font-mono text-xs uppercase tracking-[0.25em] text-pine">
        Public Audit
      </p>
      <h1 className="mt-4 font-display text-4xl text-parchment md:text-5xl">
        The <span className="italic text-brass">Ledger</span>
      </h1>
      <p className="mt-4 text-frost">
        The live four-tick verifier and hash-chained event explorer arrive in Phase 5.
      </p>
      <Link href="/" className="mt-8 font-mono text-xs uppercase tracking-widest text-brass hover:underline">
        Back to Home
      </Link>
    </main>
  );
}
