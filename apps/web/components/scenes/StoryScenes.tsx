"use client";

import Link from "next/link";
import { motion } from "framer-motion";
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
    <div className="mx-auto max-w-6xl space-y-24 px-6 py-20 md:space-y-36">
      {/* 01 / 06 · THE HAT */}
      <motion.section
        id="scene-01"
        initial={{ opacity: 0, y: 28 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.25 }}
        transition={{ duration: 0.65 }}
        className="grid min-h-[70vh] items-center gap-12 lg:grid-cols-2"
      >
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.26em] text-champagne">
            01 / 06 · The Hat
          </p>
          <h2 className="mt-4 font-serif-editorial text-[clamp(2.3rem,5vw,4.3rem)] leading-[1.04] font-semibold text-cream">
            The hat has a problem.
            <br />
            It has a <span className="italic text-xmas-red">person</span> holding
            it.
          </h2>
          <p className="mt-6 max-w-lg text-base leading-relaxed text-sage">
            Traditional draws rely on one organizer not peeking, or a random
            website asking for blind trust. If a single person can see the full
            mapping, the magic is already broken.
          </p>
        </div>

        <div className="rounded-3xl border border-champagne/30 bg-pine-deep/85 p-8 shadow-2xl backdrop-blur-xs">
          <div className="flex items-center justify-between border-b border-champagne/20 pb-4 font-mono text-xs text-sage">
            <span>HAT_DRAW.LEGACY</span>
            <span className="flex items-center gap-1.5 text-xmas-red">
              <Eye className="h-4 w-4" /> PEEK DETECTED
            </span>
          </div>
          <div className="mt-6 grid grid-cols-2 gap-3 font-mono text-sm">
            {["Alice → ???", "Bob → ???", "Clara → ???", "Devon → ???"].map(
              (line) => (
                <div
                  key={line}
                  className="rounded-xl border border-xmas-red/45 bg-burgundy/35 px-4 py-3 text-cream"
                >
                  {line}
                </div>
              )
            )}
          </div>
        </div>
      </motion.section>

      {/* 02 / 06 · SEAL */}
      <motion.section
        id="scene-02"
        initial={{ opacity: 0, y: 28 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.25 }}
        transition={{ duration: 0.65 }}
        className="grid min-h-[70vh] items-center gap-12 lg:grid-cols-2"
      >
        <div className="cream-paper order-2 rounded-3xl border-2 border-champagne p-8 text-pine-deep shadow-2xl lg:order-1">
          <div className="flex items-center gap-3 text-burgundy">
            <KeyRound className="h-6 w-6" />
            <span className="font-mono text-xs font-semibold uppercase tracking-[0.2em]">
              Client-Side X25519 + Ed25519
            </span>
          </div>
          <div className="mt-6 rounded-2xl border border-champagne/60 bg-pine-deep p-6 text-center text-cream">
            <div className="wax-shadow mx-auto flex h-16 w-16 items-center justify-center rounded-full border-2 border-champagne/60 bg-xmas-red font-serif-editorial text-2xl italic text-cream">
              S
            </div>
            <p className="mt-5 font-mono text-xs text-sage">
              box(pk_elf, f(elf))
            </p>
            <p className="mt-2 truncate font-mono text-[11px] text-champagne">
              ephemeral_pk: 7f9c4e12...a802d3b1 · nonce: 91b3...44f0
            </p>
          </div>
        </div>

        <div className="order-1 lg:order-2">
          <p className="font-mono text-xs uppercase tracking-[0.26em] text-champagne">
            02 / 06 · Seal
          </p>
          <h2 className="mt-4 font-serif-editorial text-[clamp(2.3rem,5vw,4.3rem)] leading-[1.04] font-semibold text-cream">
            Lock every answer in its{" "}
            <span className="italic text-champagne">own</span> envelope.
          </h2>
          <p className="mt-6 max-w-lg text-base leading-relaxed text-sage">
            Every Elf forges an Elf Key in their browser. Secret keys stay on
            your device (with an exportable Key Card). Each assignment is sealed
            to its giver&apos;s public key using an ephemeral sender key so even
            ciphertexts stay anonymous.
          </p>
        </div>
      </motion.section>

      {/* 03 / 06 · SHUFFLE */}
      <motion.section
        id="scene-03"
        initial={{ opacity: 0, y: 28 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.25 }}
        transition={{ duration: 0.65 }}
        className="grid min-h-[70vh] items-center gap-12 lg:grid-cols-2"
      >
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.26em] text-champagne">
            03 / 06 · Shuffle
          </p>
          <h2 className="mt-4 font-serif-editorial text-[clamp(2.3rem,5vw,4.3rem)] leading-[1.04] font-semibold text-cream">
            A fair shuffle,{" "}
            <span className="italic text-champagne">committed</span> before
            anyone looks.
          </h2>
          <p className="mt-6 max-w-lg text-base leading-relaxed text-sage">
            Hopcroft-Karp checks off-limits pairs first so impossible constraints
            are caught immediately. Every Elf shakes the Snow Globe for entropy,
            combined with the server&apos;s committed salt, and the permutation
            is committed before a single seal breaks.
          </p>
        </div>

        <div className="rounded-3xl border border-champagne/30 bg-pine-deep/85 p-8 font-mono text-xs shadow-2xl backdrop-blur-xs">
          <div className="flex items-center justify-between text-champagne">
            <span className="flex items-center gap-2">
              <Shuffle className="h-4 w-4" /> SHA-256 Counter Stream
            </span>
            <span>attempt #4</span>
          </div>
          <div className="mt-5 space-y-2.5 text-sage">
            <div className="flex justify-between rounded-xl border border-champagne/20 bg-forest/50 px-3.5 py-2.5">
              <span>salt_commit</span>
              <span className="text-cream">9c4a18...e7b2</span>
            </div>
            <div className="flex justify-between rounded-xl border border-champagne/20 bg-forest/50 px-3.5 py-2.5">
              <span>constraints_commit</span>
              <span className="text-cream">3f810c...5a9d</span>
            </div>
            <div className="flex justify-between rounded-xl border border-champagne/50 bg-forest px-3.5 py-2.5 text-champagne">
              <span>perm_commit</span>
              <span>a4d2f9...0c17</span>
            </div>
          </div>
        </div>
      </motion.section>

      {/* 04 / 06 · PROVE */}
      <motion.section
        id="scene-04"
        initial={{ opacity: 0, y: 28 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.25 }}
        transition={{ duration: 0.65 }}
        className="grid min-h-[70vh] items-center gap-12 lg:grid-cols-2"
      >
        <div className="cream-paper order-2 rounded-3xl border-2 border-champagne p-8 text-pine-deep shadow-2xl lg:order-1">
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-forest">
            The Ledger · Public Audit
          </p>
          <ul className="mt-5 space-y-3">
            {TICKS.map((label) => (
              <li
                key={label}
                className="flex items-center gap-3 rounded-xl border border-forest/20 bg-forest/8 px-4 py-3 text-sm font-medium text-pine-deep"
              >
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-forest text-champagne">
                  <Check className="h-3.5 w-3.5" strokeWidth={3} />
                </span>
                {label}
              </li>
            ))}
          </ul>
        </div>

        <div className="order-1 lg:order-2">
          <p className="font-mono text-xs uppercase tracking-[0.26em] text-champagne">
            04 / 06 · Prove
          </p>
          <h2 className="mt-4 font-serif-editorial text-[clamp(2.3rem,5vw,4.3rem)] leading-[1.04] font-semibold text-cream">
            Four green ticks.
            <br />
            <span className="italic text-champagne">Zero</span> pairings.
          </h2>
          <p className="mt-6 max-w-lg text-base leading-relaxed text-sage">
            Each Elf decrypts locally, checks their rules, and posts a signed
            blinded tag <code className="font-mono text-champagne">HMAC(k, recipient)</code>.
            Anyone can verify fairness from public data without learning a
            single match before Reveal Day.
          </p>
        </div>
      </motion.section>

      {/* 05 / 06 · COLLAPSE */}
      <motion.section
        id="scene-05"
        initial={{ opacity: 0, y: 28 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.25 }}
        transition={{ duration: 0.65 }}
        className="grid min-h-[70vh] items-center gap-12 lg:grid-cols-2"
      >
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.26em] text-xmas-red">
            05 / 06 · Collapse
          </p>
          <h2 className="mt-4 font-serif-editorial text-[clamp(2.3rem,5vw,4.3rem)] leading-[1.04] font-semibold text-cream">
            When someone drops out, the old draw{" "}
            <span className="italic text-xmas-red">dies</span>. Nothing leaks.
          </h2>
          <p className="mt-6 max-w-lg text-base leading-relaxed text-sage">
            <strong className="text-cream">Fresh Season</strong> kills the old
            epoch completely and re-draws over the remaining Elves behind a
            simulated 30s time-lock. Or pick{" "}
            <strong className="text-cream">Rescue Auction</strong> for a fast
            Hero Points patch with explicit trade-offs.
          </p>
        </div>

        <div className="rounded-3xl border border-xmas-red/45 bg-burgundy/40 p-8 shadow-2xl backdrop-blur-xs">
          <div className="flex items-center justify-between border-b border-champagne/25 pb-4">
            <span className="flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-champagne">
              <Flame className="h-4 w-4 text-xmas-red" /> Chimney Collapse
            </span>
            <span className="rounded-full border border-xmas-red bg-xmas-red px-3 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-widest text-cream">
              DEAD SEASON
            </span>
          </div>
          <p className="mt-5 font-mono text-xs leading-relaxed text-cream/85">
            Season 1 ciphertexts moved out of reach. Zero references carried
            into Season 2. Fresh salt, fresh entropy, fresh commitments.
          </p>
        </div>
      </motion.section>

      {/* 06 / 06 · PLAY */}
      <motion.section
        id="scene-06"
        initial={{ opacity: 0, y: 28 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.25 }}
        transition={{ duration: 0.65 }}
        className="grid min-h-[70vh] items-center gap-12 lg:grid-cols-2"
      >
        <div className="rounded-3xl border border-champagne/30 bg-pine-deep/85 p-8 shadow-2xl lg:order-1 order-2">
          <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-[0.2em] text-champagne">
            <Trophy className="h-4 w-4" /> Workshop Ranks
          </div>
          <div className="mt-5 space-y-2.5">
            {RANKS.map((r) => (
              <div
                key={r.name}
                className="flex items-center justify-between rounded-xl border border-champagne/20 bg-forest/55 px-4 py-2.5 text-sm"
              >
                <span className="text-cream">{r.name}</span>
                <span className="font-mono text-xs text-champagne">
                  {r.xp} XP
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="order-1 lg:order-2">
          <p className="font-mono text-xs uppercase tracking-[0.26em] text-champagne">
            06 / 06 · Play
          </p>
          <h2 className="mt-4 font-serif-editorial text-[clamp(2.3rem,5vw,4.3rem)] leading-[1.04] font-semibold text-cream">
            Make it a <span className="font-script text-6xl font-normal text-champagne">game</span>.
          </h2>
          <p className="mt-6 max-w-lg text-base leading-relaxed text-sage">
            Earn XP for forging keys, shaking the Snow Globe, confirming your
            envelope, sharing your private wishlist, and running Verify as an
            Elf. Fill the Nice List meter to stamp your Workshop Certified Fair.
          </p>
          <div className="mt-8 flex flex-wrap gap-4">
            <Link
              href="/create"
              className="wax-shadow rounded-full bg-xmas-red px-7 py-3.5 text-sm font-semibold text-cream transition hover:bg-burgundy"
            >
              Open your Workshop
            </Link>
            <Link
              href="/demo"
              className="rounded-full border border-champagne/55 bg-pine-deep/60 px-7 py-3.5 text-sm font-semibold text-cream transition hover:border-champagne hover:bg-champagne/15"
            >
              Try the 2-minute demo
            </Link>
          </div>
        </div>
      </motion.section>
    </div>
  );
}
