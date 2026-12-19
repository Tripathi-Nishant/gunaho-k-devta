import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { ProgressRail } from "@/components/scenes/ProgressRail";
import { SleighRoute } from "@/components/scenes/SleighRoute";
import { StoryScenes } from "@/components/scenes/StoryScenes";
import { WhatThisProves } from "@/components/scenes/WhatThisProves";
import { WorkshopWallAndFaq } from "@/components/scenes/WorkshopWallAndFaq";

export default function HomePage() {
  return (
    <main className="relative overflow-x-hidden">
      <SleighRoute />
      <ProgressRail />

      {/* HERO */}
      <section className="relative flex min-h-screen flex-col items-center justify-center px-6 py-24 text-center">
        <p className="font-mono text-xs uppercase tracking-[0.28em] text-brass">
          Operation North Pole · Secret Santa, Sorted
        </p>
        <h1 className="mt-6 max-w-5xl font-display text-[clamp(3.2rem,8.5vw,7.5rem)] leading-[0.94] tracking-tight text-parchment">
          Everyone gives.
          <br />
          <span className="italic text-brass">No one</span> sees.
        </h1>
        <p className="mt-6 max-w-xl text-base text-frost md:text-lg">
          Secret Santa with a fairness proof you can check yourself. Blinded
          tags, signed confirmations, and leak-free dropout handling.
        </p>
        <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
          <Link
            href="/create"
            className="wax-shadow rounded-full bg-crimson px-7 py-3.5 text-sm font-medium text-parchment transition hover:bg-crimson-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brass"
          >
            Open a Workshop
          </Link>
          <a
            href="#scene-01"
            className="rounded-full border border-parchment/15 bg-ink/80 px-7 py-3.5 text-sm font-medium text-parchment transition hover:border-brass/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brass"
          >
            Watch it work
          </a>
        </div>

        <div className="mt-12 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 rounded-full border border-parchment/10 bg-ink/60 px-6 py-2.5 font-mono text-xs text-frost backdrop-blur">
          <span>
            <strong className="text-parchment">1,284</strong> envelopes sealed
          </span>
          <span className="text-brass/50">·</span>
          <span>
            <strong className="text-pine">312</strong> draws verified
          </span>
        </div>

        <a
          href="#scene-01"
          className="mt-16 flex flex-col items-center gap-2 font-mono text-[11px] uppercase tracking-[0.25em] text-frost/70 transition hover:text-brass"
        >
          <span>Scroll to deal</span>
          <ChevronDown className="h-4 w-4 animate-bounce text-brass" />
        </a>
      </section>

      <StoryScenes />
      <WhatThisProves />
      <WorkshopWallAndFaq />

      {/* FOOTER */}
      <footer className="border-t border-parchment/10 bg-ink/40 px-6 py-14 text-center">
        <p className="font-display text-2xl text-parchment">
          Prove it&apos;s <span className="italic text-brass">fair</span>. Never
          see who got whom.
        </p>
        <nav
          aria-label="Footer navigation"
          className="mt-6 flex flex-wrap items-center justify-center gap-6 font-mono text-xs uppercase tracking-widest text-frost/80"
        >
          <Link href="/create" className="hover:text-brass">
            Open a Workshop
          </Link>
          <Link href="/demo" className="hover:text-brass">
            2-Minute Demo
          </Link>
          <Link href="/verify" className="hover:text-brass">
            The Ledger
          </Link>
          <Link href="/how-it-works" className="hover:text-brass">
            Elf Academy
          </Link>
        </nav>
        <p className="mt-8 font-mono text-[11px] text-frost/50">
          Operation North Pole · Simulated time-lock clearly labeled · Production
          uses a Pietrzak VDF
        </p>
      </footer>
    </main>
  );
}
