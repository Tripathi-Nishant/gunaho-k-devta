"use client";

import Link from "next/link";
import { Check, Eye, KeyRound, Flame, Trophy, Shuffle } from "lucide-react";

const TICKS = [
  "All N signatures valid from distinct Elves",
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
  return (
    <div className="mx-auto max-w-6xl space-y-28 px-6 py-24 md:space-y-40">
      {/* 01 / 06 · THE HAT */}
      <section
        id="scene-01"
        className="grid min-h-[75vh] items-center gap-12 lg:grid-cols-2"
      >
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.26em] text-brass">
            01 / 06 · The Hat
          </p>
          <h2 className="mt-4 font-display text-[clamp(2.4rem,5.5vw,4.5rem)] leading-[1.02] text-parchment">
            The hat has a problem.
            <br />
            It has a <span className="italic text-crimson">person</span> holding
            it.
          </h2>
          <p className="mt-6 max-w-lg text-frost">
            Traditional draws rely on one organizer not peeking, or a random
            website asking for blind trust. If a single person can see the full
            mapping, the magic is already broken.
          </p>
        </div>
        <div className="card-ink relative overflow-hidden p-8">
          <div className="flex items-center justify-between border-b border-parchment/10 pb-4 font-mono text-xs text-frost">
            <span>HAT_DRAW.LEGACY</span>
            <span className="flex items-center gap-1.5 text-crimson">
              <Eye className="h-4 w-4" /> PEEK DETECTED
            </span>
          </div>
          <div className="mt-6 grid grid-cols-2 gap-3 font-mono text-sm">
            {["Alice → ???", "Bob → ???", "Clara → ???", "Devon → ???"].map(
              (line) => (
                <div
                  key={line}
                  className="rounded-lg border border-crimson/35 bg-crimson/10 px-4 py-3 text-parchment/90"
                >
                  {line}
                </div>
              )
            )}
          </div>
        </div>
      </section>

      {/* 02 / 06 · SEAL */}
      <section
        id="scene-02"
        className="grid min-h-[75vh] items-center gap-12 lg:grid-cols-2"
      >
        <div className="card-ink order-2 p-8 lg:order-1">
          <div className="flex items-center gap-3 text-brass">
            <KeyRound className="h-6 w-6" />
            <span className="font-mono text-xs uppercase tracking-[0.2em]">
              Client-Side X25519 + Ed25519
            </span>
          </div>
          <div className="mt-6 rounded-xl border border-brass/25 bg-night/80 p-6 text-center">
            <div className="wax-shadow mx-auto flex h-16 w-16 items-center justify-center rounded-full border-2 border-parchment/25 bg-crimson font-display text-2xl italic text-parchment">
              S
            </div>
            <p className="mt-5 font-mono text-xs text-frost">
              box(pk_elf, f(elf))
            </p>
            <p className="mt-2 truncate font-mono text-[11px] text-brass/80">
              ephemeral_pk: 7f9c4e12...a802d3b1 · nonce: 91b3...44f0
            </p>
          </div>
        </div>
        <div className="order-1 lg:order-2">
          <p className="font-mono text-xs uppercase tracking-[0.26em] text-brass">
            02 / 06 · Seal
          </p>
          <h2 className="mt-4 font-display text-[clamp(2.4rem,5.5vw,4.5rem)] leading-[1.02] text-parchment">
            Lock every answer in its{" "}
            <span className="italic text-brass">own</span> envelope.
          </h2>
          <p className="mt-6 max-w-lg text-frost">
            Every Elf forges a brass keypair in their browser. Secret keys never
            leave IndexedDB. Each assignment is sealed to its giver&apos;s
            public key using an ephemeral sender key so even ciphertexts stay
            anonymous.
          </p>
        </div>
      </section>

      {/* 03 / 06 · SHUFFLE */}
      <section
        id="scene-03"
        className="grid min-h-[75vh] items-center gap-12 lg:grid-cols-2"
      >
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.26em] text-brass">
            03 / 06 · Shuffle
          </p>
          <h2 className="mt-4 font-display text-[clamp(2.4rem,5.5vw,4.5rem)] leading-[1.02] text-parchment">
            A fair shuffle, <span className="italic text-brass">committed</span>{" "}
            before anyone looks.
          </h2>
          <p className="mt-6 max-w-lg text-frost">
            Hopcroft-Karp checks feasibility first. Every Elf shakes the Snow
            Globe for entropy, combined with the server&apos;s committed salt.
            The permutation is hashed and sealed before a single envelope is
            opened.
          </p>
        </div>
        <div className="card-ink p-8 font-mono text-xs">
          <div className="flex items-center justify-between text-brass">
            <span className="flex items-center gap-2">
              <Shuffle className="h-4 w-4" /> SHA-256 Counter Stream
            </span>
            <span>attempt #4</span>
          </div>
          <div className="mt-5 space-y-2.5 text-frost">
            <div className="flex justify-between rounded border border-parchment/10 bg-night/70 px-3 py-2">
              <span>salt_commit</span>
              <span className="text-parchment">9c4a18...e7b2</span>
            </div>
            <div className="flex justify-between rounded border border-parchment/10 bg-night/70 px-3 py-2">
              <span>participants_commit</span>
              <span className="text-parchment">3f810c...5a9d</span>
            </div>
            <div className="flex justify-between rounded border border-pine/40 bg-pine/10 px-3 py-2 text-pine">
              <span>perm_commit</span>
              <span>a4d2f9...0c17</span>
            </div>
          </div>
        </div>
      </section>

      {/* 04 / 06 · PROVE */}
      <section
        id="scene-04"
        className="grid min-h-[75vh] items-center gap-12 lg:grid-cols-2"
      >
        <div className="card-ink order-2 p-8 lg:order-1">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-pine">
            Public Ledger · Live Status
          </p>
          <ul className="mt-5 space-y-3">
            {TICKS.map((label) => (
              <li
                key={label}
                className="flex items-center gap-3 rounded-lg border border-pine/30 bg-pine/10 px-4 py-3 text-sm text-parchment"
              >
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-pine text-night">
                  <Check className="h-4 w-4" strokeWidth={3} />
                </span>
                {label}
              </li>
            ))}
          </ul>
        </div>
        <div className="order-1 lg:order-2">
          <p className="font-mono text-xs uppercase tracking-[0.26em] text-pine">
            04 / 06 · Prove
          </p>
          <h2 className="mt-4 font-display text-[clamp(2.4rem,5.5vw,4.5rem)] leading-[1.02] text-parchment">
            Four green ticks.
            <br />
            <span className="italic text-pine">Zero</span> pairings.
          </h2>
          <p className="mt-6 max-w-lg text-frost">
            Each Elf decrypts locally, checks their rules, and posts a signed
            blinded tag <code className="font-mono text-brass">HMAC(k, recipient)</code>.
            Anyone can verify fairness from public data without learning a
            single match before Reveal Day.
          </p>
        </div>
      </section>

      {/* 05 / 06 · COLLAPSE */}
      <section
        id="scene-05"
        className="grid min-h-[75vh] items-center gap-12 lg:grid-cols-2"
      >
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.26em] text-crimson">
            05 / 06 · Collapse
          </p>
          <h2 className="mt-4 font-display text-[clamp(2.4rem,5.5vw,4.5rem)] leading-[1.02] text-parchment">
            When someone drops out, the old draw{" "}
            <span className="italic text-crimson">dies</span>. Nothing leaks.
          </h2>
          <p className="mt-6 max-w-lg text-frost">
            <strong>Fresh Season</strong> kills the old epoch completely and
            re-draws over the remaining Elves behind a simulated 30s time-lock.
            Or pick <strong>Rescue Auction</strong> for a fast Hero Points patch
            with explicit trade-offs.
          </p>
        </div>
        <div className="card-ink p-8">
          <div className="flex items-center justify-between border-b border-crimson/30 pb-4">
            <span className="flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-crimson">
              <Flame className="h-4 w-4" /> Chimney Collapse
            </span>
            <span className="rounded border border-crimson px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-widest text-crimson">
              DEAD SEASON
            </span>
          </div>
          <p className="mt-5 font-mono text-xs leading-relaxed text-frost">
            Season 1 ciphertexts moved out of reach. Zero references carried
            into Season 2. Fresh salt, fresh entropy, fresh commitments.
          </p>
        </div>
      </section>

      {/* 06 / 06 · PLAY */}
      <section
        id="scene-06"
        className="grid min-h-[75vh] items-center gap-12 lg:grid-cols-2"
      >
        <div className="card-ink order-2 p-8 lg:order-1">
          <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-[0.2em] text-brass">
            <Trophy className="h-4 w-4" /> Workshop Ranks
          </div>
          <div className="mt-5 space-y-2.5">
            {RANKS.map((r) => (
              <div
                key={r.name}
                className="flex items-center justify-between rounded-lg border border-parchment/10 bg-night/70 px-4 py-2.5 text-sm"
              >
                <span className="text-parchment">{r.name}</span>
                <span className="font-mono text-xs text-brass">
                  {r.xp} XP
                </span>
              </div>
            ))}
          </div>
        </div>
        <div className="order-1 lg:order-2">
          <p className="font-mono text-xs uppercase tracking-[0.26em] text-brass">
            06 / 06 · Play
          </p>
          <h2 className="mt-4 font-display text-[clamp(2.4rem,5.5vw,4.5rem)] leading-[1.02] text-parchment">
            Make it a <span className="italic text-brass">game</span>.
          </h2>
          <p className="mt-6 max-w-lg text-frost">
            Earn XP for forging keys, shaking the Snow Globe, confirming your
            envelope, and running Verify as an Elf. Fill the Nice List fairness
            meter to stamp your Workshop Certified Fair.
          </p>
          <div className="mt-8 flex flex-wrap gap-4">
            <Link
              href="/create"
              className="wax-shadow rounded-full bg-crimson px-6 py-3 text-sm font-medium text-parchment transition hover:bg-crimson-hover"
            >
              Open your Workshop
            </Link>
            <Link
              href="/demo"
              className="rounded-full border border-parchment/20 px-6 py-3 text-sm font-medium text-parchment transition hover:border-brass"
            >
              Try the 2-minute demo
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
