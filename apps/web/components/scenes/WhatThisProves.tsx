import { Check, AlertTriangle } from "lucide-react";

const ROWS = [
  {
    proven: "The Dealer committed to the permutation before anyone unwrapped",
    notProven:
      "The Dealer did not read the mapping in memory (roadmap: Bayer-Groth or Circom ZK shuffle)",
  },
  {
    proven: "Everyone receives exactly once (N distinct signed blinded tags)",
    notProven: "Timing / metadata side-channels at the server layer",
  },
  {
    proven:
      "No self-gifts & no forbidden edges (self-attested live, fully replayed on Reveal Day)",
    notProven:
      "Time-lock is simulated with a server timestamp (production uses a Pietrzak VDF)",
  },
  {
    proven: "Full deterministic replay audit once Reveal Day publishes the seed",
    notProven: "Last-revealer entropy bias (mitigated by server salt commitment)",
  },
];

export function WhatThisProves() {
  return (
    <section className="mx-auto max-w-6xl px-6 py-20">
      <div className="mb-10">
        <p className="font-mono text-xs uppercase tracking-[0.26em] text-champagne">
          Honest Cryptography
        </p>
        <h2 className="mt-3 font-serif-editorial text-3xl font-semibold text-cream md:text-5xl">
          What this <span className="italic text-champagne">proves</span> — and
          what it doesn&apos;t
        </h2>
      </div>
      <div className="cream-paper overflow-hidden rounded-3xl border-2 border-champagne text-pine-deep shadow-2xl">
        <div className="grid grid-cols-1 border-b border-champagne/45 bg-pine-deep text-xs font-mono uppercase tracking-widest md:grid-cols-2">
          <div className="flex items-center gap-2 px-6 py-4 text-sage">
            <Check className="h-4 w-4 text-champagne" /> Proven
          </div>
          <div className="flex items-center gap-2 border-t border-champagne/25 px-6 py-4 text-champagne md:border-l md:border-t-0">
            <AlertTriangle className="h-4 w-4" /> Not Proven / Simulated
          </div>
        </div>
        {ROWS.map((row, idx) => (
          <div
            key={idx}
            className="grid grid-cols-1 border-b border-champagne/35 text-sm last:border-b-0 md:grid-cols-2"
          >
            <div className="px-6 py-4 font-medium text-pine-deep">{row.proven}</div>
            <div className="border-t border-champagne/35 px-6 py-4 text-pine-deep/80 md:border-l md:border-t-0">
              {row.notProven}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
