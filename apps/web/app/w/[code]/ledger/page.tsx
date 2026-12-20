"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { verifyTagSetAsElf } from "@santa/core";
import { loadElfIdentity, readRoomKeyFromHash } from "@/lib/keystore";
import { soundEngine } from "@/lib/sound";
import { NiceListMeter } from "@/components/game/NiceListMeter";
import { Check, ChevronDown, ShieldCheck, Sparkles, X } from "lucide-react";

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
    payloadJson: string;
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
  const [elfVerifyLog, setElfVerifyLog] = useState<string[] | null>(null);
  const [expandedSeq, setExpandedSeq] = useState<number | null>(null);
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
      setElfVerifyLog([
        "Missing room key (#k=...) in URL or local Key Card. Open via your invite link.",
      ]);
      return;
    }
    const wsRes = await fetch(`/api/workshops/${code}`);
    if (!wsRes.ok) return;
    const ws = (await wsRes.json()) as {
      elves: Array<{ id: string; displayName: string; status: string }>;
    };
    const active = ws.elves.filter((e) => e.status === "ACTIVE");
    const activeIds = active.map((e) => e.id);
    const res = verifyTagSetAsElf(roomKey, activeIds, ledger.tags);
    soundEngine.play("chime");
    setElfVerifyLog([
      `1. Loaded room key #k=${roomKey.slice(0, 10)}... locally (never sent to server).`,
      `2. Recomputed HMAC-SHA256(k, elfId) for ${activeIds.length} active Elves.`,
      res.valid
        ? `3. Exact match! All ${activeIds.length} published blinded tags correspond 1-to-1 to active participants.`
        : `3. Mismatch detected: ${res.missingCount} missing, ${res.extraCount} extra tag(s).`,
    ]);
  };

  if (error) {
    return (
      <main className="mx-auto flex min-h-screen max-w-2xl flex-col items-center justify-center px-6 pt-24 text-center">
        <p className="text-xmas-red">{error}</p>
        <Link href="/" className="mt-6 font-mono text-xs text-champagne underline">
          Back to Home
        </Link>
      </main>
    );
  }

  if (!ledger) {
    return (
      <main className="mx-auto flex min-h-screen max-w-2xl items-center justify-center px-6 pt-24 text-sage">
        Reading sealed ledger for {code}...
      </main>
    );
  }

  return (
    <main className="mx-auto min-h-screen max-w-5xl px-6 pt-28 pb-20">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-champagne/25 pb-6">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.25em] text-champagne">
            The Ledger · Public Audit · Season {ledger.epoch}
          </p>
          <h1 className="mt-2 font-serif-editorial text-4xl font-semibold text-cream">
            {ledger.name}
          </h1>
          <p className="mt-1 font-mono text-xs text-sage">
            {ledger.audit.confirmedCount} of {ledger.audit.expectedCount} Elves
            confirmed · Zero pairings exposed before Reveal Day
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => void runVerifyAsElf()}
            className="flex items-center gap-1.5 rounded-full border border-champagne/60 bg-forest px-4 py-2 font-mono text-xs font-semibold text-champagne hover:bg-champagne hover:text-pine-deep"
          >
            <ShieldCheck className="h-3.5 w-3.5" /> Verify as an Elf
          </button>
          <Link
            href={`/w/${code}`}
            className="rounded-full border border-cream/25 px-4 py-2 font-mono text-xs text-cream hover:border-champagne"
          >
            ← Back to Lobby
          </Link>
        </div>
      </div>

      {elfVerifyLog && (
        <div className="mt-6 space-y-1 rounded-2xl border border-champagne/50 bg-pine-deep/90 p-4 font-mono text-xs text-champagne">
          {elfVerifyLog.map((line) => (
            <p key={line}>{line}</p>
          ))}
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
            className={`flex items-start gap-4 rounded-2xl border p-5 shadow-lg ${
              tick.passed
                ? "border-champagne/40 bg-pine-deep/85"
                : "border-xmas-red/60 bg-burgundy/40"
            }`}
          >
            <span
              className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
                tick.passed
                  ? "bg-forest text-champagne"
                  : "bg-xmas-red text-cream"
              }`}
            >
              {tick.passed ? (
                <Check className="h-4 w-4" strokeWidth={3} />
              ) : (
                <X className="h-4 w-4" strokeWidth={3} />
              )}
            </span>
            <div>
              <p className="text-sm font-semibold text-cream">{tick.label}</p>
              <p className="mt-1 font-mono text-xs text-sage">{tick.detail}</p>
            </div>
          </div>
        ))}
      </section>

      {revealAudit && (
        <section className="cream-paper mt-8 rounded-3xl border-2 border-champagne p-6 text-pine-deep shadow-2xl">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 font-serif-editorial text-2xl font-semibold text-pine-deep">
              <Sparkles className="h-5 w-5 text-xmas-red" /> Reveal Day Replay
              Audit
            </h2>
            <span
              className={`rounded-full px-3 py-1 font-mono text-xs font-semibold uppercase tracking-widest ${
                revealAudit.valid
                  ? "bg-forest text-champagne"
                  : "bg-xmas-red text-cream"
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
                className="rounded-xl border border-champagne/50 bg-pine-deep px-4 py-3 font-mono text-xs text-cream"
              >
                <span className="text-champagne">{p.giver}</span>{" "}
                <span className="text-sage">→</span>{" "}
                <span className="text-cream">{p.receiver}</span>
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
      <section className="mt-8 rounded-3xl border border-champagne/30 bg-pine-deep/85 p-6 font-mono text-xs">
        <div className="mb-4 flex items-center gap-2 text-champagne">
          <ShieldCheck className="h-4 w-4" /> Sealed Commitments
        </div>
        <div className="space-y-2.5 text-sage">
          <div className="flex flex-wrap justify-between gap-2 rounded-xl bg-forest/55 px-3.5 py-2.5">
            <span>salt_commitment</span>
            <span className="break-all text-cream">{ledger.saltCommitment}</span>
          </div>
          {ledger.participantsCommitment && (
            <div className="flex flex-wrap justify-between gap-2 rounded-xl bg-forest/55 px-3.5 py-2.5">
              <span>participants_commitment</span>
              <span className="break-all text-cream">
                {ledger.participantsCommitment}
              </span>
            </div>
          )}
          {ledger.permutationCommitment && (
            <div className="flex flex-wrap justify-between gap-2 rounded-xl border border-champagne/40 bg-forest px-3.5 py-2.5 text-champagne">
              <span>permutation_commitment</span>
              <span className="break-all">{ledger.permutationCommitment}</span>
            </div>
          )}
        </div>
      </section>

      {/* Expandable Hash-chained Event Timeline */}
      <section className="mt-8 rounded-3xl border border-champagne/30 bg-pine-deep/85 p-6">
        <h2 className="font-serif-editorial text-2xl font-semibold text-cream">
          Append-only Event Chain
        </h2>
        <div className="mt-4 space-y-2.5 font-mono text-xs">
          {ledger.events.map((evt) => {
            const isExpanded = expandedSeq === evt.seq;
            return (
              <div
                key={evt.seq}
                className="overflow-hidden rounded-xl border border-champagne/20 bg-forest/45"
              >
                <button
                  type="button"
                  onClick={() => setExpandedSeq(isExpanded ? null : evt.seq)}
                  className="flex w-full flex-wrap items-center justify-between gap-2 px-4 py-3 text-left hover:bg-forest/70"
                >
                  <span className="font-semibold text-champagne">
                    #{evt.seq} · {evt.type}
                  </span>
                  <span className="flex items-center gap-2 text-sage">
                    hash: {evt.hash.slice(0, 18)}...
                    <ChevronDown
                      className={`h-3.5 w-3.5 transition-transform ${
                        isExpanded ? "rotate-180" : ""
                      }`}
                    />
                  </span>
                </button>
                {isExpanded && (
                  <div className="space-y-1 border-t border-champagne/15 bg-pine-deep/75 px-4 py-3 text-[11px] text-sage">
                    <p className="break-all">prev: {evt.prevHash}</p>
                    <p className="break-all text-cream">hash: {evt.hash}</p>
                    <p className="break-all text-champagne/90">
                      payload: {evt.payloadJson}
                    </p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </main>
  );
}
