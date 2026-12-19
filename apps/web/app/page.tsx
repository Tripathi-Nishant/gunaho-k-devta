import Link from "next/link";
import { ArrowRight, ArrowDown } from "lucide-react";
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

      {/* HERO — Editorial Victorian Postal Archive */}
      <section className="relative mx-auto flex min-h-screen max-w-6xl flex-col justify-between px-6 pt-28 pb-14">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-parchment/10 pb-5 font-mono text-[11px] uppercase tracking-[0.22em] text-frost/75">
          <span>Secret Santa, Sorted · Protocol v1.0</span>
          <span className="hidden text-brass/80 sm:inline">
            X25519 · Ed25519 · HMAC-SHA256
          </span>
        </div>

        <div className="relative my-auto py-16">
          {/* Subtle Engraved Wax Seal Watermark */}
          <svg
            aria-hidden="true"
            viewBox="0 0 240 240"
            className="pointer-events-none absolute right-0 top-1/2 hidden h-72 w-72 -translate-y-1/2 opacity-[0.09] lg:block"
          >
            <circle
              cx="120"
              cy="120"
              r="112"
              fill="none"
              stroke="#C5A059"
              strokeWidth="1"
              strokeDasharray="3 5"
            />
            <circle
              cx="120"
              cy="120"
              r="92"
              fill="none"
              stroke="#C5A059"
              strokeWidth="1.2"
            />
            <circle
              cx="120"
              cy="120"
              r="64"
              fill="none"
              stroke="#8F1D2C"
              strokeWidth="1.5"
            />
            <text
              x="120"
              y="134"
              textAnchor="middle"
              fill="#C5A059"
              fontSize="44"
              fontFamily="Georgia, serif"
              fontStyle="italic"
            >
              S
            </text>
          </svg>

          <p className="font-mono text-xs uppercase tracking-[0.28em] text-brass">
            Prove it&apos;s fair. Never see who got whom.
          </p>

          <h1 className="mt-6 max-w-4xl font-display text-[clamp(3.3rem,8.4vw,7.4rem)] leading-[0.94] tracking-[-0.03em] text-parchment">
            Everyone gives.
            <br />
            <span className="italic text-brass">No one</span> sees.
          </h1>

          <p className="mt-8 max-w-xl text-base leading-relaxed text-frost md:text-lg">
            A cryptographic gift exchange built like a Victorian postal vault.
            Every assignment is sealed to its giver&apos;s public key, audited
            via blinded tags, and isolated across seasons if anyone drops out.
          </p>

          <div className="mt-10 flex flex-wrap items-center gap-4">
            <Link
              href="/create"
              className="wax-shadow inline-flex items-center gap-2.5 border border-brass/30 bg-crimson px-7 py-3.5 text-sm font-medium tracking-wide text-parchment transition hover:bg-crimson-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brass"
            >
              Open a Workshop <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/demo"
              className="inline-flex items-center gap-2 border border-parchment/20 bg-ink/80 px-7 py-3.5 text-sm font-medium tracking-wide text-parchment transition hover:border-brass/60 hover:text-brass focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brass"
            >
              Run 2-Minute Demo
            </Link>
            <a
              href="#scene-01"
              className="inline-flex items-center gap-1.5 px-3 py-3 text-xs font-mono uppercase tracking-[0.2em] text-frost/80 transition hover:text-brass"
            >
              Read the Proof <ArrowDown className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>

        {/* Architectural Spec Strip */}
        <div className="grid grid-cols-1 divide-y divide-parchment/10 border-t border-parchment/10 pt-5 font-mono text-xs sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          <div className="pb-3 sm:pb-0 sm:pr-6">
            <span className="text-frost/60">SEALED ENVELOPES</span>
            <p className="mt-1 text-lg text-parchment">1,284</p>
          </div>
          <div className="py-3 sm:px-6 sm:py-0">
            <span className="text-frost/60">VERIFIED DRAWS</span>
            <p className="mt-1 text-lg text-pine">312</p>
          </div>
          <div className="pt-3 sm:pl-6 sm:pt-0">
            <span className="text-frost/60">PAIRINGS EXPOSED</span>
            <p className="mt-1 text-lg text-brass">0</p>
          </div>
        </div>
      </section>

      <StoryScenes />
      <WhatThisProves />
      <WorkshopWallAndFaq />

      {/* FOOTER */}
      <footer className="border-t border-parchment/10 bg-ink/50 px-6 py-14 text-center">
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
        <p className="mt-8 font-mono text-[11px] text-frost/55">
          Operation North Pole · Simulated time-lock clearly labeled · Production
          uses a Pietrzak VDF
        </p>
      </footer>
    </main>
  );
}
