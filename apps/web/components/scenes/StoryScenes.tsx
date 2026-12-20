"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Check, EyeOff, KeyRound, Flame, Trophy, Shuffle } from "lucide-react";

gsap.registerPlugin(ScrollTrigger);

const TICKS = [
  "All N signatures valid from distinct participants",
  "All N blinded tags distinct (bijection holds)",
  "No self-gifts or forbidden edges (self-attested)",
  "Commitments, hash chain & envelope count match",
];

const RANKS = [
  { name: "Apprentice Elf", xp: 0 },
  { name: "Toy Maker", xp: 100 },
  { name: "Gift Wrangler", xp: 250 },
  { name: "Head Elf", xp: 500 },
  { name: "Santa's Right Hand", xp: 900 },
];

export function StoryScenes() {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (prefersReduced || !containerRef.current) return;

    const ctx = gsap.context(() => {
      const sections = gsap.utils.toArray<HTMLElement>("[data-story-scene]");
      for (const sec of sections) {
        gsap.from(sec, {
          y: 36,
          opacity: 0,
          duration: 0.75,
          ease: "power3.out",
          scrollTrigger: {
            trigger: sec,
            start: "top 82%",
            once: true,
          },
        });
      }
    }, containerRef);

    return () => ctx.revert();
  }, []);

  return (
    <div
      ref={containerRef}
      className="mx-auto max-w-6xl space-y-24 px-6 py-16 md:space-y-32"
    >
      {/* 01 / 06 */}
      <section
        id="scene-01"
        data-story-scene
        className="grid items-center gap-12 border-t border-white/10 pt-16 lg:grid-cols-2"
      >
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-zinc-500">
            01 / 06 · The Problem
          </p>
          <h2 className="mt-3 text-3xl font-semibold tracking-tight text-white md:text-5xl">
            The hat has a problem. Someone is holding it.
          </h2>
          <p className="mt-5 max-w-lg text-zinc-400">
            Traditional draws rely on one organizer not peeking, or a random
            website asking for blind trust. Separating computing from knowing
            eliminates single-party visibility.
          </p>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#09090B] p-6">
          <div className="flex items-center justify-between border-b border-white/10 pb-3 font-mono text-xs text-zinc-500">
            <span>NAIVE_DRAW.LOG</span>
            <span className="flex items-center gap-1.5 text-red-400">
              <EyeOff className="h-3.5 w-3.5" /> CENTRALIZED TRUST
            </span>
          </div>
          <div className="mt-5 grid grid-cols-2 gap-2.5 font-mono text-xs">
            {["Alice → ???", "Bob → ???", "Clara → ???", "Devon → ???"].map(
              (line) => (
                <div
                  key={line}
                  className="rounded-lg border border-red-500/25 bg-red-500/5 px-3.5 py-2.5 text-zinc-300"
                >
                  {line}
                </div>
              )
            )}
          </div>
        </div>
      </motion.section>

      {/* 02 / 06 */}
      <section
        id="scene-02"
        data-story-scene
        className="grid items-center gap-12 border-t border-white/10 pt-16 lg:grid-cols-2"
      >
        <div className="order-2 rounded-xl border border-white/10 bg-[#09090B] p-6 lg:order-1">
          <div className="flex items-center gap-2.5 font-mono text-xs uppercase tracking-widest text-zinc-400">
            <KeyRound className="h-4 w-4 text-amber-400" />
            <span>Client-Side X25519 + Ed25519</span>
          </div>
          <div className="mt-5 rounded-lg border border-white/10 bg-black p-5 font-mono text-xs">
            <p className="text-zinc-300">box(pk_giver, f(giver))</p>
            <p className="mt-2 truncate text-zinc-500">
              ephemeral_pk: 7f9c4e12...a802d3b1 · nonce: 91b3...44f0
            </p>
          </div>
        </div>

        <div className="order-1 lg:order-2">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-zinc-500">
            02 / 06 · Asymmetric Sealing
          </p>
          <h2 className="mt-3 text-3xl font-semibold tracking-tight text-white md:text-5xl">
            Every assignment locked in its own sealed box.
          </h2>
          <p className="mt-5 max-w-lg text-zinc-400">
            Each browser generates X25519 + Ed25519 keys locally and stores them
            in browser storage with an exportable Key Card. Ciphertexts use
            ephemeral sender keys so nothing links sender to receiver.
          </p>
        </div>
      </motion.section>

      {/* 03 / 06 */}
      <section
        id="scene-03"
        data-story-scene
        className="grid items-center gap-12 border-t border-white/10 pt-16 lg:grid-cols-2"
      >
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-zinc-500">
            03 / 06 · Committed Shuffle
          </p>
          <h2 className="mt-3 text-3xl font-semibold tracking-tight text-white md:text-5xl">
            Fair shuffle, committed before anyone unwraps.
          </h2>
          <p className="mt-5 max-w-lg text-zinc-400">
            Hopcroft-Karp bipartite matching verifies feasibility first.
            Participant entropy and a committed server salt seed a SHA-256
            counter-stream Fisher-Yates shuffle with rejection sampling.
          </p>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#09090B] p-6 font-mono text-xs">
          <div className="flex items-center justify-between text-zinc-300">
            <span className="flex items-center gap-2">
              <Shuffle className="h-4 w-4 text-amber-400" /> SHA-256 Counter
              Stream
            </span>
            <span className="text-zinc-500">attempt #4</span>
          </div>
          <div className="mt-4 space-y-2 text-zinc-400">
            <div className="flex justify-between rounded border border-white/10 bg-black px-3 py-2">
              <span>salt_commit</span>
              <span className="text-zinc-200">9c4a18...e7b2</span>
            </div>
            <div className="flex justify-between rounded border border-white/10 bg-black px-3 py-2">
              <span>participants_commit</span>
              <span className="text-zinc-200">3f810c...5a9d</span>
            </div>
            <div className="flex justify-between rounded border border-emerald-500/30 bg-emerald-500/5 px-3 py-2 text-emerald-400">
              <span>perm_commit</span>
              <span>a4d2f9...0c17</span>
            </div>
          </div>
        </div>
      </motion.section>

      {/* 04 / 06 */}
      <section
        id="scene-04"
        data-story-scene
        className="grid items-center gap-12 border-t border-white/10 pt-16 lg:grid-cols-2"
      >
        <div className="order-2 rounded-xl border border-white/10 bg-[#09090B] p-6 lg:order-1">
          <p className="font-mono text-xs uppercase tracking-widest text-emerald-400">
            Public Ledger · 4 Checks
          </p>
          <ul className="mt-4 space-y-2.5">
            {TICKS.map((label) => (
              <li
                key={label}
                className="flex items-center gap-3 rounded-lg border border-emerald-500/25 bg-emerald-500/5 px-3.5 py-2.5 text-sm text-zinc-200"
              >
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-400">
                  <Check className="h-3.5 w-3.5" strokeWidth={3} />
                </span>
                {label}
              </li>
            ))}
          </ul>
        </div>

        <div className="order-1 lg:order-2">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-zinc-500">
            04 / 06 · Distributed Audit
          </p>
          <h2 className="mt-3 text-3xl font-semibold tracking-tight text-white md:text-5xl">
            Four green ticks. Zero pairings exposed.
          </h2>
          <p className="mt-5 max-w-lg text-zinc-400">
            Each participant decrypts locally, checks constraints, and posts a
            signed blinded tag <code className="font-mono text-zinc-200">HMAC(k, recipient)</code>.
            Anyone can verify fairness from public data without learning any
            match before Reveal Day.
          </p>
        </div>
      </motion.section>

      {/* 05 / 06 */}
      <section
        id="scene-05"
        data-story-scene
        className="grid items-center gap-12 border-t border-white/10 pt-16 lg:grid-cols-2"
      >
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-zinc-500">
            05 / 06 · Dropout Recovery
          </p>
          <h2 className="mt-3 text-3xl font-semibold tracking-tight text-white md:text-5xl">
            When someone drops out, the old epoch dies.
          </h2>
          <p className="mt-5 max-w-lg text-zinc-400">
            <strong>Fresh Season</strong> isolates the old epoch permanently and
            re-draws over remaining participants behind a simulated 30s
            time-lock. Or use <strong>Rescue Auction</strong> for a fast Hero
            Points reassignment.
          </p>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#09090B] p-6">
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <span className="flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-red-400">
              <Flame className="h-4 w-4" /> Chimney Collapse
            </span>
            <span className="rounded border border-red-500/40 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-widest text-red-400">
              DEAD SEASON
            </span>
          </div>
          <p className="mt-4 font-mono text-xs leading-relaxed text-zinc-400">
            Season 1 ciphertexts moved to dead storage. Zero references carried
            into Season 2. Fresh salt, fresh seed, fresh commitments.
          </p>
        </div>
      </motion.section>

      {/* 06 / 06 */}
      <section
        id="scene-06"
        data-story-scene
        className="grid items-center gap-12 border-t border-white/10 pt-16 lg:grid-cols-2"
      >
        <div className="order-2 rounded-xl border border-white/10 bg-[#09090B] p-6 lg:order-1">
          <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-zinc-400">
            <Trophy className="h-4 w-4 text-amber-400" /> Progression &amp; XP
          </div>
          <div className="mt-4 space-y-2">
            {RANKS.map((r) => (
              <div
                key={r.name}
                className="flex items-center justify-between rounded-lg border border-white/10 bg-black px-4 py-2 text-sm"
              >
                <span className="text-zinc-200">{r.name}</span>
                <span className="font-mono text-xs text-amber-400">
                  {r.xp} XP
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="order-1 lg:order-2">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-zinc-500">
            06 / 06 · Engagement
          </p>
          <h2 className="mt-3 text-3xl font-semibold tracking-tight text-white md:text-5xl">
            Built for real groups, not just demos.
          </h2>
          <p className="mt-5 max-w-lg text-zinc-400">
            Private wishlists, cross-city shipping notes, E2E-encrypted Santa
            Hotline chat, `.ics` calendar export, and Key Card backup.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/create"
              className="rounded-lg bg-white px-5 py-2.5 text-sm font-medium text-black transition hover:bg-zinc-200"
            >
              Open a Workshop
            </Link>
            <Link
              href="/demo"
              className="rounded-lg border border-white/15 px-5 py-2.5 text-sm font-medium text-zinc-200 transition hover:border-white/35"
            >
              Try 8-Bot Demo
            </Link>
          </div>
        </div>
      </motion.section>
    </div>
  );
}
