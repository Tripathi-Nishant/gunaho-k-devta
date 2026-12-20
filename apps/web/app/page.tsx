import Link from "next/link";
import { ChevronDown, Gift, ShieldCheck, Sparkles } from "lucide-react";
import { ProgressRail } from "@/components/scenes/ProgressRail";
import { SleighRoute } from "@/components/scenes/SleighRoute";
import { StoryScenes } from "@/components/scenes/StoryScenes";
import { WhatThisProves } from "@/components/scenes/WhatThisProves";
import { WorkshopWallAndFaq } from "@/components/scenes/WorkshopWallAndFaq";
import {
  ChristmasTreeIllustration,
  FairyLightsGarland,
} from "@/components/wonderland/Illustrations";

export default function HomePage() {
  return (
    <main className="relative overflow-x-hidden text-cream">
      <SleighRoute />
      <ProgressRail />

      {/* HERO */}
      <section className="relative flex min-h-screen flex-col justify-center pt-20 pb-16">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/2 h-[520px] w-[780px] -translate-x-1/2 rounded-full bg-champagne/10 blur-[120px]"
        />

        <div className="mx-auto w-full max-w-7xl px-2">
          <FairyLightsGarland className="h-12 opacity-90 sm:h-14" />
        </div>

        <div className="mx-auto grid max-w-6xl items-center gap-12 px-6 pt-6 lg:grid-cols-12">
          <div className="text-center lg:col-span-7 lg:text-left">
            <p className="inline-flex items-center gap-2 rounded-full border border-champagne/40 bg-pine-deep/75 px-4 py-1.5 font-mono text-[11px] uppercase tracking-[0.24em] text-champagne">
              <Sparkles className="h-3.5 w-3.5" /> Operation North Pole ·
              Secret Santa, Sorted
            </p>
            <p className="mt-4 font-script text-3xl text-champagne sm:text-4xl">
              Prove it&apos;s fair. Never see who got whom.
            </p>
            <h1 className="mt-2 font-serif-editorial text-[clamp(3rem,7.2vw,6.2rem)] leading-[0.98] font-semibold tracking-tight text-cream">
              Everyone gives.
              <br />
              <span className="italic text-champagne">No one</span> sees.
            </h1>
            <p className="mx-auto mt-6 max-w-xl text-base leading-relaxed text-sage md:text-lg lg:mx-0">
              Run a Christmas gift exchange for friends in different cities.
              Set a budget, block off-limits pairs, share private wishlists, and
              handle late dropouts without revealing assignments.
            </p>

            <div className="mt-9 flex flex-wrap items-center justify-center gap-4 lg:justify-start">
              <Link
                href="/create"
                className="wax-shadow inline-flex items-center gap-2 rounded-full bg-xmas-red px-7 py-3.5 text-sm font-semibold text-cream transition hover:bg-burgundy focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-champagne"
              >
                <Gift className="h-4 w-4 text-champagne" />
                Open a Workshop
              </Link>
              <a
                href="#scene-01"
                className="rounded-full border border-champagne/55 bg-pine-deep/70 px-7 py-3.5 text-sm font-semibold text-cream transition hover:border-champagne hover:bg-champagne/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-champagne"
              >
                Watch it work
              </a>
              <Link
                href="/demo"
                className="inline-flex items-center gap-1.5 rounded-full border border-cream/20 px-5 py-3.5 text-sm font-medium text-champagne transition hover:border-champagne"
              >
                2-Min Demo →
              </Link>
            </div>

            <div className="mt-10 inline-flex flex-wrap items-center justify-center gap-x-6 gap-y-2 rounded-full border border-champagne/30 bg-pine-deep/75 px-6 py-2.5 font-mono text-xs text-sage backdrop-blur lg:justify-start">
              <span>
                <strong className="text-cream">X25519 + Ed25519</strong> client keys
              </span>
              <span className="text-champagne/60">·</span>
              <span>
                <strong className="text-champagne">4 green ticks</strong> public audit
              </span>
              <span className="text-champagne/60">·</span>
              <span>
                <strong className="text-cream">Leak-free</strong> dropout seasons
              </span>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-3xl border border-champagne/25 bg-pine-deep/55 p-6 shadow-2xl backdrop-blur-xs">
              <ChristmasTreeIllustration />
              <div className="mt-2 flex items-center justify-between border-t border-champagne/20 pt-4 text-xs">
                <span className="font-mono text-sage">
                  #k= stays in URL fragment
                </span>
                <Link
                  href="/verify"
                  className="inline-flex items-center gap-1 font-semibold text-champagne hover:underline"
                >
                  <ShieldCheck className="h-3.5 w-3.5" /> Inspect Ledger
                </Link>
              </div>
            </div>
          </div>
        </div>

        <a
          href="#scene-01"
          className="mt-12 flex flex-col items-center gap-2 font-mono text-[11px] uppercase tracking-[0.25em] text-champagne/80 transition hover:text-cream"
        >
          <span>Scroll to deal</span>
          <ChevronDown className="h-4 w-4 animate-bounce text-champagne" />
        </a>
      </section>

      <StoryScenes />
      <WhatThisProves />
      <WorkshopWallAndFaq />

      {/* FOOTER */}
      <footer className="border-t border-champagne/20 bg-pine-deep/60 px-6 py-14 text-center backdrop-blur-[2px]">
        <p className="font-serif-editorial text-2xl font-semibold text-cream">
          Prove it&apos;s <span className="italic text-champagne">fair</span>.
          Never see who got whom.
        </p>
        <nav
          aria-label="Footer navigation"
          className="mt-6 flex flex-wrap items-center justify-center gap-6 font-mono text-xs uppercase tracking-widest text-sage"
        >
          <Link href="/create" className="hover:text-champagne">
            Open a Workshop
          </Link>
          <Link href="/demo" className="hover:text-champagne">
            2-Minute Demo
          </Link>
          <Link href="/verify" className="hover:text-champagne">
            The Ledger
          </Link>
          <Link href="/how-it-works" className="hover:text-champagne">
            Elf Academy
          </Link>
        </nav>
        <p className="mt-8 font-mono text-[11px] text-sage/75">
          Operation North Pole · Simulated time-lock clearly labeled · Production
          uses a Pietrzak VDF
        </p>
      </footer>
    </main>
  );
}
