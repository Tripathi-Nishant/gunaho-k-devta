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
        <p className="font-mono text-xs uppercase tracking-[0.26em] text-brass">
          Honest Cryptography
        </p>
        <h2 className="mt-3 font-display text-3xl text-parchment md:text-5xl">
          What this <span className="italic text-brass">proves</span> — and
          what it doesn&apos;t
        </h2>
      </div>
      <div className="card-ink overflow-hidden">
        <div className="grid grid-cols-1 border-b border-parchment/10 bg-night/60 text-xs font-mono uppercase tracking-widest md:grid-cols-2">
          <div className="flex items-center gap-2 px-6 py-4 text-pine">
            <Check className="h-4 w-4" /> Proven
          </div>
          <div className="flex items-center gap-2 border-t border-parchment/10 px-6 py-4 text-brass md:border-l md:border-t-0">
            <AlertTriangle className="h-4 w-4" /> Not Proven / Simulated
          </div>
        </div>
        {ROWS.map((row, idx) => (
          <div
            key={idx}
            className="grid grid-cols-1 border-b border-parchment/10 text-sm last:border-b-0 md:grid-cols-2"
          >
            <div className="px-6 py-4 text-parchment/90">{row.proven}</div>
            <div className="border-t border-parchment/10 px-6 py-4 text-frost md:border-l md:border-t-0">
              {row.notProven}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
