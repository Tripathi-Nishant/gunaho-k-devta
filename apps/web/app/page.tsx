import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { ProgressRail } from "@/components/scenes/ProgressRail";
import { SleighRoute } from "@/components/scenes/SleighRoute";
import { InteractiveProtocolDemo } from "@/components/scenes/InteractiveProtocolDemo";
import { StoryScenes } from "@/components/scenes/StoryScenes";
import { WhatThisProves } from "@/components/scenes/WhatThisProves";
import { WorkshopWallAndFaq } from "@/components/scenes/WorkshopWallAndFaq";
import {
  ChristmasTreeIllustration,
  FairyLightsGarland,
} from "@/components/wonderland/Illustrations";

export default function HomePage() {
  return (
    <main className="relative bg-black text-zinc-100">
      <SleighRoute />
      <ProgressRail />
      {/* HERO */}
      <section className="mx-auto max-w-6xl px-6 pt-36 pb-20">
        <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-zinc-950 px-3.5 py-1 font-mono text-[11px] uppercase tracking-[0.2em] text-zinc-400">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
          Zero-Knowledge-Inspired Secret Santa · X25519 + Ed25519
        </div>

        <h1 className="mt-8 max-w-4xl text-[clamp(2.8rem,7vw,5.75rem)] font-semibold leading-[0.98] tracking-[-0.04em] text-white">
          Everyone gives once.
          <br />
          <span className="text-zinc-500">No one sees who got whom.</span>
        </h1>

        <p className="mt-7 max-w-2xl text-base leading-relaxed text-zinc-400 md:text-lg">
          A verifiable gift exchange where assignments are sealed to each
          participant&apos;s X25519 public key, audited publicly via blinded
          HMAC tags, and cleanly isolated across seasons if anyone drops out.
        </p>

        <div className="mt-10 flex flex-wrap items-center gap-3">
          <Link
            href="/create"
            className="inline-flex items-center gap-2 rounded-lg bg-white px-6 py-3 text-sm font-medium text-black transition hover:bg-zinc-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            Open a Workshop <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            href="/demo"
            className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-zinc-950 px-6 py-3 text-sm font-medium text-zinc-200 transition hover:border-white/35 hover:text-white"
          >
            Launch 8-Bot Demo
          </Link>
          <Link
            href="/how-it-works"
            className="inline-flex items-center gap-2 px-4 py-3 font-mono text-xs uppercase tracking-widest text-zinc-400 transition hover:text-white"
          >
            Tamper Lab →
          </Link>
        </div>

        <div className="mt-14 grid grid-cols-1 gap-px overflow-hidden rounded-xl border border-white/10 bg-white/10 sm:grid-cols-3">
          <div className="bg-black px-6 py-5">
            <p className="font-mono text-[11px] uppercase tracking-widest text-zinc-500">
              Envelopes Sealed
            </p>
            <p className="mt-1.5 font-mono text-2xl font-medium text-white">
              1,284
            </p>
          </div>
          <div className="bg-black px-6 py-5">
            <p className="font-mono text-[11px] uppercase tracking-widest text-zinc-500">
              Verified Draws
            </p>
            <p className="mt-1.5 font-mono text-2xl font-medium text-emerald-400">
              312
            </p>
          </div>
          <div className="bg-black px-6 py-5">
            <p className="font-mono text-[11px] uppercase tracking-widest text-zinc-500">
              Plaintext Leaks
            </p>
            <p className="mt-1.5 font-mono text-2xl font-medium text-zinc-200">
              0
            </p>
          </div>
        </div>
      </section>

      {/* LIVE INTERACTIVE SANDBOX */}
      <InteractiveProtocolDemo />

      <StoryScenes />
      <WhatThisProves />
      <WorkshopWallAndFaq />

      {/* FOOTER */}
      <footer className="border-t border-white/10 bg-black px-6 py-14 text-center">
        <p className="text-lg font-medium tracking-tight text-white">
          Prove it&apos;s fair. Never see who got whom.
        </p>
        <nav
          aria-label="Footer navigation"
          className="mt-6 flex flex-wrap items-center justify-center gap-6 font-mono text-xs uppercase tracking-widest text-zinc-500"
        >
          <Link href="/create" className="hover:text-white">
            Open Workshop
          </Link>
          <Link href="/demo" className="hover:text-white">
            8-Bot Demo
          </Link>
          <Link href="/verify" className="hover:text-white">
            The Ledger
          </Link>
          <Link href="/how-it-works" className="hover:text-white">
            Tamper Lab
          </Link>
        </nav>
        <p className="mt-8 font-mono text-[11px] text-zinc-600">
          Secret Santa, Sorted · Simulated time-lock clearly labeled · Production
          uses a Pietrzak VDF
        </p>
      </footer>
    </main>
  );
}
