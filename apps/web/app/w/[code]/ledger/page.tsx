"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { Check, X, ShieldCheck } from "lucide-react";

interface LedgerResponse {
  code: string;
  name: string;
  status: string;
  epoch: number;
  saltCommitment: string;
  participantsCommitment: string | null;
  constraintsCommitment: string | null;
  permutationCommitment: string | null;
  attempts: number | null;
  audit: {
    allPassed: boolean;
    confirmedCount: number;
    expectedCount: number;
    ticks: Array<{
      id: string;
      label: string;
      passed: boolean;
      detail: string;
    }>;
  };
  events: Array<{
    seq: number;
    type: string;
    hash: string;
    prevHash: string;
    createdAt: string;
  }>;
  tags: string[];
}

export default function WorkshopLedgerPage() {
  const params = useParams<{ code: string }>();
  const code = (params?.code ?? "").toUpperCase();
  const [ledger, setLedger] = useState<LedgerResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!code) return;
    fetch(`/api/workshops/${code}/ledger`)
      .then(async (res) => {
        if (!res.ok) {
          setError("Workshop ledger not found.");
          return;
        }
        setLedger(await res.json());
      })
      .catch(() => setError("Could not load ledger."));
  }, [code]);

  if (error) {
    return (
      <main className="mx-auto flex min-h-screen max-w-2xl flex-col items-center justify-center px-6 text-center">
        <p className="text-crimson">{error}</p>
        <Link href="/" className="mt-6 font-mono text-xs text-brass underline">
          Back to Home
        </Link>
      </main>
    );
  }

  if (!ledger) {
    return (
      <main className="mx-auto flex min-h-screen max-w-2xl items-center justify-center px-6 text-frost">
        Reading sealed ledger for {code}...
      </main>
    );
  }

  return (
    <main className="mx-auto min-h-screen max-w-5xl px-6 py-16">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-parchment/10 pb-6">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.25em] text-pine">
            The Ledger · Public Audit · Season {ledger.epoch}
          </p>
          <h1 className="mt-2 font-display text-4xl text-parchment">
            {ledger.name}
          </h1>
          <p className="mt-1 font-mono text-xs text-frost">
            {ledger.audit.confirmedCount} of {ledger.audit.expectedCount} Elves
            confirmed · Zero pairings exposed before Reveal Day
          </p>
        </div>
        <Link
          href={`/w/${code}`}
          className="rounded-full border border-parchment/20 px-4 py-2 font-mono text-xs text-parchment hover:border-brass"
        >
          ← Back to Lobby
        </Link>
      </div>

      {/* 4 Proof Ticks */}
      <section className="mt-8 grid gap-4 md:grid-cols-2">
        {ledger.audit.ticks.map((tick) => (
          <div
            key={tick.id}
            className={`card-ink flex items-start gap-4 p-5 ${
              tick.passed ? "border-pine/40" : "border-crimson/35"
            }`}
          >
            <span
              className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
                tick.passed
                  ? "bg-pine/20 text-pine"
                  : "bg-crimson/20 text-crimson"
              }`}
            >
              {tick.passed ? (
                <Check className="h-4 w-4" strokeWidth={3} />
              ) : (
                <X className="h-4 w-4" strokeWidth={3} />
              )}
            </span>
            <div>
              <p className="text-sm font-medium text-parchment">{tick.label}</p>
              <p className="mt-1 font-mono text-xs text-frost">{tick.detail}</p>
            </div>
          </div>
        ))}
      </section>

      {/* Commitments */}
      <section className="card-ink mt-8 p-6 font-mono text-xs">
        <div className="mb-4 flex items-center gap-2 text-brass">
          <ShieldCheck className="h-4 w-4" /> Sealed Commitments
        </div>
        <div className="space-y-2.5 text-frost">
          <div className="flex flex-wrap justify-between gap-2 rounded bg-night px-3 py-2">
            <span>salt_commitment</span>
            <span className="break-all text-parchment">
              {ledger.saltCommitment}
            </span>
          </div>
          {ledger.participantsCommitment && (
            <div className="flex flex-wrap justify-between gap-2 rounded bg-night px-3 py-2">
              <span>participants_commitment</span>
              <span className="break-all text-parchment">
                {ledger.participantsCommitment}
              </span>
            </div>
          )}
          {ledger.permutationCommitment && (
            <div className="flex flex-wrap justify-between gap-2 rounded bg-night px-3 py-2">
              <span>permutation_commitment</span>
              <span className="break-all text-pine">
                {ledger.permutationCommitment}
              </span>
            </div>
          )}
        </div>
      </section>

      {/* Hash-chained Event Timeline */}
      <section className="card-ink mt-8 p-6">
        <h2 className="font-display text-2xl text-parchment">
          Append-only Event Chain
        </h2>
        <div className="mt-4 space-y-2.5 font-mono text-xs">
          {ledger.events.map((evt) => (
            <div
              key={evt.seq}
              className="flex flex-wrap items-center justify-between gap-2 rounded border border-parchment/10 bg-night/70 px-4 py-2.5"
            >
              <span className="text-brass">
                #{evt.seq} · {evt.type}
              </span>
              <span className="truncate text-frost/80">
                hash: {evt.hash.slice(0, 18)}...
              </span>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
