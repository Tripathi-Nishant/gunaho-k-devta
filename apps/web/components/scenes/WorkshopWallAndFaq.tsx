"use client";

import { useState } from "react";
import { Check, ChevronDown } from "lucide-react";

const WORKSHOPS = [
  { code: "ELF-4K9Q", elves: 12, season: 1, ticks: 4 },
  { code: "ELF-7M2X", elves: 8, season: 2, ticks: 4 },
  { code: "ELF-9P3R", elves: 16, season: 1, ticks: 4 },
  { code: "ELF-2W8V", elves: 6, season: 1, ticks: 4 },
  { code: "ELF-5N6T", elves: 24, season: 3, ticks: 4 },
  { code: "ELF-8H1C", elves: 10, season: 1, ticks: 4 },
];

const FAQS = [
  {
    q: "Can the server see who got whom?",
    a: "No pairings are ever stored in plaintext. Immediately after shuffling, every assignment is sealed to its giver's X25519 public key and discarded from memory. We are also transparent that the Dealer temporarily computes the shuffle in memory before Reveal Day.",
  },
  {
    q: "What happens if I lose my Elf Key?",
    a: "Your secret key lives only in your browser. Export your Key Card (JSON) when you join so you can import and recover on another device—without it, your sealed envelope cannot be decrypted.",
  },
  {
    q: "Why does the invite link have #k=... in it?",
    a: "The URL fragment after # is never sent to the server by browsers. Your browser uses k to compute blinded HMAC tags so the public Ledger proves everyone receives once without exposing names.",
  },
  {
    q: "Is the time-lock real cryptography?",
    a: "No—we label it honestly everywhere: the 30-second Fresh Season lock is simulated with a server timestamp. Production would use a Pietrzak VDF.",
  },
];

export function WorkshopWallAndFaq() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <div className="mx-auto max-w-6xl space-y-24 px-6 py-16">
      <section>
        <p className="font-mono text-xs uppercase tracking-[0.26em] text-champagne">
          Wall of Workshops
        </p>
        <h2 className="mt-3 font-serif-editorial text-3xl font-semibold text-cream md:text-5xl">
          Anonymous draws. <span className="italic text-champagne">Verified</span>{" "}
          publicly.
        </h2>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {WORKSHOPS.map((w) => (
            <div
              key={w.code}
              className="rounded-2xl border border-champagne/30 bg-pine-deep/85 p-6 shadow-xl transition hover:-translate-y-1 hover:border-champagne/60"
            >
              <div className="flex items-center justify-between font-mono text-xs">
                <span className="text-champagne">{w.code}</span>
                <span className="text-sage">Season {w.season}</span>
              </div>
              <p className="mt-4 font-serif-editorial text-2xl font-semibold text-cream">
                {w.elves} Elves
              </p>
              <div className="mt-4 flex items-center gap-1.5">
                {Array.from({ length: w.ticks }).map((_, i) => (
                  <span
                    key={i}
                    className="flex h-5 w-5 items-center justify-center rounded-full bg-forest text-champagne"
                  >
                    <Check className="h-3 w-3" strokeWidth={3} />
                  </span>
                ))}
                <span className="ml-2 font-mono text-[11px] text-sage">
                  4/4 ticks
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-3xl">
        <p className="font-mono text-xs uppercase tracking-[0.26em] text-champagne">
          FAQ
        </p>
        <h2 className="mt-3 font-serif-editorial text-3xl font-semibold text-cream md:text-4xl">
          Questions from the{" "}
          <span className="font-script text-5xl font-normal text-champagne">
            Workshop
          </span>
        </h2>
        <div className="mt-8 space-y-3">
          {FAQS.map((item, idx) => {
            const isOpen = openIdx === idx;
            return (
              <div
                key={item.q}
                className="overflow-hidden rounded-2xl border border-champagne/30 bg-pine-deep/85"
              >
                <button
                  type="button"
                  onClick={() => setOpenIdx(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                  className="flex w-full items-center justify-between px-6 py-4 text-left text-sm font-medium text-cream transition hover:text-champagne focus-visible:outline-2 focus-visible:outline-champagne"
                >
                  <span>{item.q}</span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-champagne transition-transform ${
                      isOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>
                {isOpen && (
                  <p className="border-t border-champagne/20 px-6 py-4 text-sm leading-relaxed text-sage">
                    {item.a}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
