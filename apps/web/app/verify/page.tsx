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
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col items-center justify-center px-6 pt-28 pb-20 text-center">
      <Link
        href="/"
        className="mb-6 font-mono text-xs uppercase tracking-[0.22em] text-champagne hover:text-cream"
      >
        ← Operation North Pole
      </Link>

      <p className="font-mono text-xs uppercase tracking-[0.25em] text-champagne">
        Public Audit
      </p>
      <h1 className="mt-2 font-serif-editorial text-4xl font-semibold text-cream md:text-5xl">
        Verify a{" "}
        <span className="font-script text-5xl font-normal text-champagne md:text-6xl">
          Workshop
        </span>
      </h1>
      <p className="mt-4 text-sage">
        Enter any Workshop code to inspect its four proof ticks, commitments,
        and hash-chained event log — without seeing a single pairing.
      </p>

      <form
        onSubmit={onSubmit}
        className="cream-paper mt-8 flex w-full max-w-md flex-col gap-3 rounded-3xl border-2 border-champagne p-5 shadow-2xl sm:flex-row"
      >
        <input
          type="text"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="ELF-4K9Q"
          aria-label="Workshop code"
          className="w-full rounded-xl border border-pine-deep/20 bg-white/85 px-4 py-3 font-mono text-sm uppercase tracking-widest text-pine-deep outline-none focus:border-xmas-red"
        />
        <button
          type="submit"
          className="wax-shadow flex shrink-0 items-center justify-center gap-2 rounded-xl bg-xmas-red px-5 py-3 text-sm font-semibold text-cream transition hover:bg-burgundy"
        >
          <Search className="h-4 w-4 text-champagne" /> Inspect
        </button>
      </form>

      <p className="mt-6 flex items-center gap-2 font-mono text-xs text-sage">
        <ShieldCheck className="h-4 w-4 text-champagne" /> Want to test
        tampering?{" "}
        <Link href="/how-it-works" className="text-champagne underline">
          Open Elf Academy
        </Link>
      </p>
    </main>
  );
}
