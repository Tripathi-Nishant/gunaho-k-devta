import Link from "next/link";
import { ChevronDown, Sparkles, ShieldCheck, Gift } from "lucide-react";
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
      <section className="relative flex min-h-screen flex-col items-center justify-center px-6 pt-28 pb-28 text-center">
        <div className="inline-flex items-center gap-2 rounded-full border border-brass/35 bg-ink/80 px-4 py-1.5 font-mono text-[11px] uppercase tracking-[0.26em] text-brass backdrop-blur">
          <Sparkles className="h-3.5 w-3.5 text-brass" />
          Operation North Pole · Winter 2026
        </div>

        <h1 className="mt-7 max-w-5xl font-display text-[clamp(3.3rem,8.8vw,7.8rem)] leading-[0.94] tracking-tight text-parchment">
          Everyone gives.
          <br />
          <span className="text-gold-shimmer italic">No one</span> sees.
        </h1>

        <p className="mt-6 max-w-xl text-base leading-relaxed text-frost md:text-lg">
          A Victorian-postal Secret Santa with a fairness proof you can check
          yourself. Blinded tags, sealed wax envelopes, and leak-free dropout
          recovery.
        </p>

        <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
          <Link
            href="/create"
            className="wax-shadow flex items-center gap-2 rounded-full bg-crimson px-7 py-3.5 text-sm font-medium text-parchment transition hover:scale-[1.02] hover:bg-crimson-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brass"
          >
            <Gift className="h-4 w-4" /> Open a Workshop
          </Link>
          <Link
            href="/demo"
            className="flex items-center gap-2 rounded-full border border-brass/45 bg-brass/10 px-7 py-3.5 text-sm font-medium text-brass transition hover:bg-brass/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brass"
          >
            <Sparkles className="h-4 w-4" /> Try 2-Min Demo
          </Link>
          <a
            href="#scene-01"
            className="rounded-full border border-parchment/15 bg-ink/80 px-6 py-3.5 text-sm font-medium text-parchment transition hover:border-brass/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brass"
          >
            Watch it work
          </a>
        </div>

        <div className="mt-12 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 rounded-full border border-brass/25 bg-ink/75 px-6 py-2.5 font-mono text-xs text-frost backdrop-blur-md">
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-crimson" />
            <strong className="text-parchment">1,284</strong> envelopes sealed
          </span>
          <span className="text-brass/50">·</span>
          <span className="flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-pine" />
            <strong className="text-pine">312</strong> draws verified
          </span>
        </div>

        <a
          href="#scene-01"
          className="mt-14 flex flex-col items-center gap-2 font-mono text-[11px] uppercase tracking-[0.25em] text-brass/80 transition hover:text-brass"
        >
          <span>Scroll to deal</span>
          <ChevronDown className="h-4 w-4 animate-bounce text-brass" />
        </a>

        {/* Winter Village & Pine Silhouette */}
        <svg
          aria-hidden="true"
          viewBox="0 0 1440 160"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-24 w-full opacity-75 md:h-32"
          preserveAspectRatio="none"
        >
          <path
            d="M0 160 L0 128 L45 128 L65 92 L85 128 L130 128 L145 78 L160 128 L220 128 L220 96 L275 96 L275 128 L330 128 L350 84 L370 128 L460 128 L460 88 L525 88 L525 128 L590 128 L610 74 L630 128 L720 128 L745 92 L770 128 L860 128 L860 94 L930 94 L930 128 L995 128 L1015 80 L1035 128 L1130 128 L1130 90 L1200 90 L1200 128 L1265 128 L1285 76 L1305 128 L1380 128 L1405 94 L1430 128 L1440 128 L1440 160 Z"
            fill="#0A1120"
          />
          {/* Glowing Warm Cottage Windows */}
          <rect x="234" y="108" width="10" height="12" rx="1" fill="#F5C451" opacity="0.85" />
          <rect x="252" y="108" width="10" height="12" rx="1" fill="#F5C451" opacity="0.65" />
          <rect x="476" y="102" width="11" height="14" rx="1" fill="#F5C451" opacity="0.9" />
          <rect x="498" y="102" width="11" height="14" rx="1" fill="#D92638" opacity="0.7" />
          <rect x="878" y="108" width="10" height="12" rx="1" fill="#F5C451" opacity="0.85" />
          <rect x="898" y="108" width="10" height="12" rx="1" fill="#10B981" opacity="0.7" />
          <rect x="1148" y="104" width="11" height="13" rx="1" fill="#F5C451" opacity="0.9" />
          <rect x="1170" y="104" width="11" height="13" rx="1" fill="#F5C451" opacity="0.7" />
        </svg>
      </section>

      <StoryScenes />
      <WhatThisProves />
      <WorkshopWallAndFaq />

      {/* FOOTER */}
      <footer className="border-t border-brass/20 bg-ink/60 px-6 py-14 text-center backdrop-blur">
        <p className="font-display text-2xl text-parchment">
          Prove it&apos;s <span className="text-gold-shimmer italic">fair</span>.
          Never see who got whom.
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
        <p className="mt-8 font-mono text-[11px] text-frost/55">
          Operation North Pole · Simulated time-lock clearly labeled · Production
          uses a Pietrzak VDF
        </p>
      </footer>
    </main>
  );
}
