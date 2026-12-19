"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { verifyTagSetAsElf } from "@santa/core";
import { loadElfIdentity, readRoomKeyFromHash } from "@/lib/keystore";
import { NiceListMeter } from "@/components/game/NiceListMeter";
import { Check, X, ShieldCheck, Sparkles } from "lucide-react";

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

interface RevealAuditResponse {
  valid: boolean;
  recomputedCommit: string;
  attempts: number;
  pairings: Array<{ giver: string; receiver: string }>;
  guessScores?: Array<{
    elfName: string;
    guessedSantaName: string;
    actualSantaName: string;
    correct: boolean;
    points: number;
  }>;
}

export default function WorkshopLedgerPage() {
  const params = useParams<{ code: string }>();
  const code = (params?.code ?? "").toUpperCase();
  const [ledger, setLedger] = useState<LedgerResponse | null>(null);
  const [revealAudit, setRevealAudit] = useState<RevealAuditResponse | null>(
    null
  );
  const [elfVerifyResult, setElfVerifyResult] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!code) return;
    fetch(`/api/workshops/${code}/ledger`)
      .then(async (res) => {
        if (!res.ok) {
          setError("Workshop ledger not found.");
          return;
        }
        const data = (await res.json()) as LedgerResponse;
        setLedger(data);
        if (data.status === "REVEAL_DAY" || data.status === "ARCHIVED") {
          const auditRes = await fetch(`/api/workshops/${code}/audit`);
          if (auditRes.ok) {
            setRevealAudit(await auditRes.json());
          }
        }
      })
      .catch(() => setError("Could not load ledger."));
  }, [code]);

  const runVerifyAsElf = async () => {
    if (!ledger) return;
    const identity = loadElfIdentity(code);
    const roomKey = readRoomKeyFromHash() || identity?.roomKeyHex || "";
    if (!roomKey) {
      setElfVerifyResult(
        "Missing room key (#k=...) in URL or local Key Card."
      );
      return;
    }
    const wsRes = await fetch(`/api/workshops/${code}`);
    if (!wsRes.ok) return;
    const ws = (await wsRes.json()) as {
      elves: Array<{ id: string; status: string }>;
    };
    const activeIds = ws.elves
      .filter((e) => e.status === "ACTIVE")
      .map((e) => e.id);
    const res = verifyTagSetAsElf(roomKey, activeIds, ledger.tags);
    setElfVerifyResult(
      res.valid
        ? `Verified locally: all ${activeIds.length} blinded HMAC(k, elfId) tags match the active Elves exactly.`
        : `Mismatch detected: ${res.missingCount} missing, ${res.extraCount} extra tag(s).`
    );
  };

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
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => void runVerifyAsElf()}
            className="flex items-center gap-1.5 rounded-full border border-pine/40 bg-pine/10 px-4 py-2 font-mono text-xs text-pine hover:bg-pine/20"
          >
            <ShieldCheck className="h-3.5 w-3.5" /> Verify as an Elf
          </button>
          <Link
            href={`/w/${code}`}
            className="rounded-full border border-parchment/20 px-4 py-2 font-mono text-xs text-parchment hover:border-brass"
          >
            ← Back to Lobby
          </Link>
        </div>
      </div>

      {elfVerifyResult && (
        <div className="mt-6 rounded-xl border border-pine/40 bg-pine/10 px-4 py-3 font-mono text-xs text-pine">
          {elfVerifyResult}
        </div>
      )}

      <div className="mt-8">
        <NiceListMeter
          passedTicks={ledger.audit.ticks.filter((t) => t.passed).length}
          totalTicks={ledger.audit.ticks.length}
        />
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

      {revealAudit && (
        <section className="card-ink mt-8 border-brass/40 p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 font-display text-2xl text-parchment">
              <Sparkles className="h-5 w-5 text-brass" /> Reveal Day Replay Audit
            </h2>
            <span
              className={`font-mono text-xs uppercase tracking-widest ${
                revealAudit.valid ? "text-pine" : "text-crimson"
              }`}
            >
              {revealAudit.valid
                ? "COMMITMENT MATCHED ✓"
                : "COMMITMENT MISMATCH ✗"}
            </span>
          </div>
          <div className="mt-5 grid gap-3 sm:grid-cols-2 md:grid-cols-4">
            {revealAudit.pairings.map((p) => (
              <div
                key={p.giver}
                className="rounded-lg border border-parchment/10 bg-night/80 px-4 py-3 font-mono text-xs"
              >
                <span className="text-brass">{p.giver}</span>{" "}
                <span className="text-frost">→</span>{" "}
                <span className="text-parchment">{p.receiver}</span>
              </div>
            ))}
          </div>

          {revealAudit.guessScores && revealAudit.guessScores.length > 0 && (
            <div className="mt-6 border-t border-parchment/10 pt-5">
              <p className="font-mono text-xs uppercase tracking-widest text-brass">
                Guess Your Santa Scoreboard
              </p>
              <div className="mt-3 space-y-2 font-mono text-xs">
                {revealAudit.guessScores.map((g) => (
                  <div
                    key={g.elfName}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-parchment/10 bg-night/70 px-4 py-2.5"
                  >
                    <span>
                      <strong className="text-parchment">{g.elfName}</strong>{" "}
                      guessed{" "}
                      <span className="text-frost">{g.guessedSantaName}</span>{" "}
                      (actual:{" "}
                      <span className="text-brass">{g.actualSantaName}</span>)
                    </span>
                    <span
                      className={g.correct ? "text-pine" : "text-frost/60"}
                    >
                      {g.correct ? `+${g.points} XP ✓` : "0 XP"}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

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
