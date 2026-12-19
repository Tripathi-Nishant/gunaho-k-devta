"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Search, ShieldCheck } from "lucide-react";

export default function VerifyPage() {
  const router = useRouter();
  const [code, setCode] = useState("");

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = code.trim().toUpperCase();
    if (!cleaned) return;
    router.push(`/w/${cleaned}/ledger`);
  };

  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col items-center justify-center px-6 py-24 text-center">
      <Link
        href="/"
        className="mb-8 font-mono text-xs uppercase tracking-[0.22em] text-frost hover:text-brass"
      >
        ← Operation North Pole
      </Link>

      <p className="font-mono text-xs uppercase tracking-[0.25em] text-pine">
        Public Audit
      </p>
      <h1 className="mt-3 font-display text-4xl text-parchment md:text-5xl">
        Verify a <span className="italic text-brass">Workshop</span>
      </h1>
      <p className="mt-4 text-frost">
        Enter any Workshop code to inspect its four proof ticks, commitments,
        and hash-chained event log — without seeing a single pairing.
      </p>

      <form
        onSubmit={onSubmit}
        className="card-ink mt-8 flex w-full max-w-md flex-col gap-3 p-6 sm:flex-row"
      >
        <input
          type="text"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="ELF-4K9Q"
          aria-label="Workshop code"
          className="w-full rounded-lg border border-parchment/15 bg-night px-4 py-3 font-mono text-sm uppercase tracking-widest text-brass outline-none focus:border-pine"
        />
        <button
          type="submit"
          className="flex shrink-0 items-center justify-center gap-2 rounded-lg bg-pine px-5 py-3 text-sm font-medium text-night transition hover:brightness-110"
        >
          <Search className="h-4 w-4" /> Inspect
        </button>
      </form>

      <p className="mt-6 flex items-center gap-2 font-mono text-xs text-frost/70">
        <ShieldCheck className="h-4 w-4 text-pine" /> Want to test tampering?{" "}
        <Link href="/how-it-works" className="text-brass underline">
          Open Elf Academy
        </Link>
      </p>
    </main>
  );
}
