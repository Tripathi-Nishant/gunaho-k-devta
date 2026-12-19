"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, X, RotateCcw, AlertTriangle } from "lucide-react";

type TamperMode = "none" | "duplicate-tag" | "bad-signature" | "broken-chain";

export default function HowItWorksPage() {
  const [tamper, setTamper] = useState<TamperMode>("none");

  const ticks = [
    {
      label: "Distinct signed confirmations",
      passed: tamper !== "bad-signature",
      detail:
        tamper === "bad-signature"
          ? "Invalid Ed25519 signature detected on Elf #2"
          : "4 of 4 valid signatures from distinct Elves",
    },
    {
      label: "Everyone receives exactly once",
      passed: tamper !== "duplicate-tag",
      detail:
        tamper === "duplicate-tag"
          ? "Duplicate blinded tag detected (3/4 unique) — someone got 2 Santas!"
          : "4 distinct HMAC tags (bijection holds)",
    },
    {
      label: "No self-gifts or forbidden edges",
      passed: tamper !== "bad-signature",
      detail:
        tamper === "bad-signature"
          ? "3 of 4 Elves attested (signature failure)"
          : "All 4 Elves self-attested constraint compliance",
    },
    {
      label: "Commitments & event chain valid",
      passed: tamper !== "broken-chain",
      detail:
        tamper === "broken-chain"
          ? "Event hash chain broken at seq #3"
          : "Commitments, chain, and envelope count consistent",
    },
  ];

  return (
    <main className="mx-auto min-h-screen max-w-4xl px-6 py-16">
      <Link
        href="/"
        className="font-mono text-xs uppercase tracking-[0.22em] text-frost hover:text-brass"
      >
        ← Operation North Pole
      </Link>

      <p className="mt-6 font-mono text-xs uppercase tracking-[0.25em] text-brass">
        Elf Academy · Interactive Tamper Lab
      </p>
      <h1 className="mt-3 font-display text-4xl text-parchment md:text-5xl">
        Break the draw. Watch the{" "}
        <span className="italic text-crimson">Ledger</span> catch it.
      </h1>
      <p className="mt-4 max-w-2xl text-frost">
        Toggle an attack below to see how public blinded tags, Ed25519
        signatures, and the hash-chained event log expose tampering without ever
        revealing who got whom.
      </p>

      <div className="mt-8 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => setTamper("duplicate-tag")}
          className={`flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-medium transition ${
            tamper === "duplicate-tag"
              ? "border-crimson bg-crimson text-parchment"
              : "border-parchment/20 bg-ink text-parchment hover:border-crimson/60"
          }`}
        >
          <AlertTriangle className="h-3.5 w-3.5" /> Duplicate a Tag
        </button>
        <button
          type="button"
          onClick={() => setTamper("bad-signature")}
          className={`flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-medium transition ${
            tamper === "bad-signature"
              ? "border-crimson bg-crimson text-parchment"
              : "border-parchment/20 bg-ink text-parchment hover:border-crimson/60"
          }`}
        >
          <AlertTriangle className="h-3.5 w-3.5" /> Forge a Signature
        </button>
        <button
          type="button"
          onClick={() => setTamper("broken-chain")}
          className={`flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-medium transition ${
            tamper === "broken-chain"
              ? "border-crimson bg-crimson text-parchment"
              : "border-parchment/20 bg-ink text-parchment hover:border-crimson/60"
          }`}
        >
          <AlertTriangle className="h-3.5 w-3.5" /> Alter an Event Hash
        </button>
        <button
          type="button"
          onClick={() => setTamper("none")}
          className="flex items-center gap-2 rounded-full border border-pine/40 bg-pine/10 px-4 py-2 text-xs font-medium text-pine hover:bg-pine/20"
        >
          <RotateCcw className="h-3.5 w-3.5" /> Reset Honest Draw
        </button>
      </div>

      <section className="mt-8 grid gap-4 md:grid-cols-2">
        {ticks.map((t) => (
          <div
            key={t.label}
            className={`card-ink flex items-start gap-4 p-5 ${
              t.passed ? "border-pine/40" : "border-crimson/50 bg-crimson/5"
            }`}
          >
            <span
              className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
                t.passed
                  ? "bg-pine/20 text-pine"
                  : "bg-crimson/20 text-crimson"
              }`}
            >
              {t.passed ? (
                <Check className="h-4 w-4" strokeWidth={3} />
              ) : (
                <X className="h-4 w-4" strokeWidth={3} />
              )}
            </span>
            <div>
              <p className="text-sm font-medium text-parchment">{t.label}</p>
              <p
                className={`mt-1 font-mono text-xs ${
                  t.passed ? "text-frost" : "text-crimson"
                }`}
              >
                {t.detail}
              </p>
            </div>
          </div>
        ))}
      </section>
    </main>
  );
}
