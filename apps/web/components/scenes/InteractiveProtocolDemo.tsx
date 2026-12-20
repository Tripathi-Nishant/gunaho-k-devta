"use client";

import { useEffect, useState } from "react";
import {
  appendEvent,
  commitConstraints,
  commitParticipants,
  commitPermutation,
  computeBlindedTag,
  generateBoxKeypair,
  generateSignKeypair,
  randomHex,
  replayRevealDayAudit,
  sealEnvelope,
  shuffleAssignments,
  signConfirmation,
  verifyLedgerTicks,
  type LedgerTick,
} from "@santa/core";
import { Check, X, RefreshCw, ShieldAlert, Eye } from "lucide-react";

const NAMES = ["Alice", "Bob", "Clara", "Devon", "Elena", "Felix"];
const FORBIDDEN = [
  { from: "Alice", to: "Bob" },
  { from: "Clara", to: "Devon" },
];

interface SimRun {
  attempts: number;
  seedHex: string;
  saltHex: string;
  permCommit: string;
  sampleCiphertext: string;
  tags: string[];
  ticks: LedgerTick[];
  tampered: boolean;
  revealed: Array<{ giver: string; receiver: string }> | null;
  replayValid: boolean | null;
  _raw: {
    roomKey: string;
    participantsCommit: string;
    constraintsCommit: string;
    signKeys: Record<string, string>;
    confirmations: ReturnType<typeof signConfirmation>[];
    signSecretKeys: Record<string, string>;
    events: ReturnType<typeof appendEvent>[];
  };
}

export function InteractiveProtocolDemo() {
  const [run, setRun] = useState<SimRun | null>(null);

  const executeDraw = () => {
    const roomKey = randomHex(32);
    const saltHex = randomHex(32);
    const seedHex = randomHex(32);

    const actors = NAMES.map((name) => ({
      id: name,
      box: generateBoxKeypair(),
      sign: generateSignKeypair(),
    }));

    const participantsCommit = commitParticipants(
      actors.map((a) => `${a.box.publicKey}:${a.sign.publicKey}`)
    );
    const constraintsCommit = commitConstraints(FORBIDDEN);
    const shuffled = shuffleAssignments(NAMES, FORBIDDEN, seedHex);
    const permCommit = commitPermutation(shuffled.mapping, saltHex);

    const firstSealed = sealEnvelope(
      {
        recipientId: shuffled.mapping[NAMES[0]!]!,
        recipientName: shuffled.mapping[NAMES[0]!]!,
        epoch: 1,
        nonce: randomHex(8),
      },
      actors[0]!.box.publicKey
    );

    const confirmations = actors.map((a) => {
      const target = shuffled.mapping[a.id]!;
      const tag = computeBlindedTag(roomKey, target);
      return signConfirmation(1, a.id, tag, a.sign.secretKey);
    });

    const e1 = appendEvent(null, "DOORS_LOCKED", { participantsCommit });
    const e2 = appendEvent(e1, "DEALER_SHUFFLED", {
      attempts: shuffled.attempts,
      permCommit,
    });
    const events = [e1, e2];

    const signKeys: Record<string, string> = {};
    const signSecretKeys: Record<string, string> = {};
    for (const a of actors) {
      signKeys[a.id] = a.sign.publicKey;
      signSecretKeys[a.id] = a.sign.secretKey;
    }

    const audit = verifyLedgerTicks({
      epoch: 1,
      participantSignKeys: signKeys,
      envelopeCount: actors.length,
      confirmations,
      events,
      participantsCommit,
      constraintsCommit,
      permutationCommit: permCommit,
    });

    setRun({
      attempts: shuffled.attempts,
      seedHex,
      saltHex,
      permCommit,
      sampleCiphertext: `${firstSealed.ephemeralPublicKey.slice(0, 16)}...${firstSealed.ciphertext.slice(0, 24)}`,
      tags: confirmations.map((c) => c.tag),
      ticks: audit.ticks,
      tampered: false,
      revealed: null,
      replayValid: null,
      _raw: {
        roomKey,
        participantsCommit,
        constraintsCommit,
        signKeys,
        confirmations,
        signSecretKeys,
        events,
      },
    });
  };

  useEffect(() => {
    executeDraw();
  }, []);

  const toggleTamper = () => {
    if (!run) return;
    const nextTampered = !run.tampered;
    const confs = [...run._raw.confirmations];
    if (nextTampered && confs.length >= 2) {
      confs[1] = signConfirmation(
        1,
        NAMES[1]!,
        confs[0]!.tag,
        run._raw.signSecretKeys[NAMES[1]!]!
      );
    }
    const audit = verifyLedgerTicks({
      epoch: 1,
      participantSignKeys: run._raw.signKeys,
      envelopeCount: NAMES.length,
      confirmations: confs,
      events: run._raw.events,
      participantsCommit: run._raw.participantsCommit,
      constraintsCommit: run._raw.constraintsCommit,
      permutationCommit: run.permCommit,
    });
    setRun({
      ...run,
      tampered: nextTampered,
      ticks: audit.ticks,
      tags: confs.map((c) => c.tag),
    });
  };

  const revealAudit = () => {
    if (!run) return;
    const res = replayRevealDayAudit({
      elfIds: NAMES,
      forbiddenEdges: FORBIDDEN,
      seedHex: run.seedHex,
      saltHex: run.saltHex,
      expectedPermutationCommit: run.permCommit,
    });
    setRun({
      ...run,
      replayValid: res.valid,
      revealed: Object.entries(res.mapping).map(([giver, receiver]) => ({
        giver,
        receiver,
      })),
    });
  };

  if (!run) return null;

  return (
    <section
      aria-label="Live cryptographic protocol sandbox"
      className="mx-auto max-w-6xl px-6 pb-24"
    >
      <div className="overflow-hidden rounded-xl border border-white/10 bg-[#070709]">
        {/* Sandbox Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 bg-[#0C0C0F] px-5 py-3.5">
          <div className="flex items-center gap-3 font-mono text-xs text-zinc-400">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            <span className="text-zinc-200">LIVE CRYPTO SANDBOX</span>
            <span className="hidden sm:inline text-zinc-600">|</span>
            <span className="hidden sm:inline">
              6 Participants · 2 Forbidden Edges · Attempt #{run.attempts}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={executeDraw}
              className="inline-flex items-center gap-1.5 rounded-md border border-white/15 bg-black px-3 py-1.5 font-mono text-xs text-zinc-200 transition hover:border-white/30"
            >
              <RefreshCw className="h-3 w-3" /> Reshuffle
            </button>
            <button
              type="button"
              onClick={toggleTamper}
              className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 font-mono text-xs transition ${
                run.tampered
                  ? "border-red-500/60 bg-red-500/15 text-red-400"
                  : "border-white/15 bg-black text-zinc-300 hover:border-red-500/50 hover:text-red-400"
              }`}
            >
              <ShieldAlert className="h-3 w-3" />
              {run.tampered ? "Restore Honest Tag" : "Simulate Cheat (Duplicate Tag)"}
            </button>
            <button
              type="button"
              onClick={revealAudit}
              className="inline-flex items-center gap-1.5 rounded-md bg-white px-3 py-1.5 font-mono text-xs font-medium text-black transition hover:bg-zinc-200"
            >
              <Eye className="h-3 w-3" /> Reveal Day Replay
            </button>
          </div>
        </div>

        {/* Sandbox Body */}
        <div className="grid divide-y divide-white/10 lg:grid-cols-2 lg:divide-x lg:divide-y-0">
          {/* Left: Public Ledger Ticks */}
          <div className="p-6">
            <p className="font-mono text-[11px] uppercase tracking-widest text-zinc-500">
              Public Verification (Zero Pairings Exposed)
            </p>
            <div className="mt-4 space-y-2.5">
              {run.ticks.map((t) => (
                <div
                  key={t.id}
                  className={`flex items-start gap-3 rounded-lg border p-3.5 transition ${
                    t.passed
                      ? "border-emerald-500/25 bg-emerald-500/5"
                      : "border-red-500/40 bg-red-500/10"
                  }`}
                >
                  <span
                    className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${
                      t.passed
                        ? "bg-emerald-500/20 text-emerald-400"
                        : "bg-red-500/20 text-red-400"
                    }`}
                  >
                    {t.passed ? (
                      <Check className="h-3 w-3" strokeWidth={3} />
                    ) : (
                      <X className="h-3 w-3" strokeWidth={3} />
                    )}
                  </span>
                  <div>
                    <p className="text-sm font-medium text-zinc-100">
                      {t.label}
                    </p>
                    <p
                      className={`mt-0.5 font-mono text-xs ${
                        t.passed ? "text-zinc-400" : "text-red-400"
                      }`}
                    >
                      {t.detail}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right: Real Cryptographic Artifacts */}
          <div className="p-6 font-mono text-xs">
            <p className="text-[11px] uppercase tracking-widest text-zinc-500">
              Live @santa/core Artifacts
            </p>
            <div className="mt-4 space-y-3">
              <div className="rounded-lg border border-white/10 bg-black p-3">
                <span className="text-zinc-500">perm_commitment (SHA-256)</span>
                <p className="mt-1 truncate text-zinc-200">{run.permCommit}</p>
              </div>
              <div className="rounded-lg border border-white/10 bg-black p-3">
                <span className="text-zinc-500">
                  alice_envelope (X25519 Sealed Box)
                </span>
                <p className="mt-1 truncate text-amber-400">
                  {run.sampleCiphertext}
                </p>
              </div>
              <div className="rounded-lg border border-white/10 bg-black p-3">
                <span className="text-zinc-500">
                  blinded_tags (HMAC-SHA256)
                </span>
                <div className="mt-1.5 grid grid-cols-2 gap-1.5 text-[11px] text-zinc-400">
                  {run.tags.slice(0, 4).map((tag, idx) => (
                    <span key={idx} className="truncate">
                      #{idx + 1}: {tag.slice(0, 14)}...
                    </span>
                  ))}
                </div>
              </div>

              {run.revealed && (
                <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-3">
                  <div className="flex items-center justify-between text-emerald-400">
                    <span>REVEAL DAY REPLAY</span>
                    <span>
                      {run.replayValid ? "HASH MATCHED ✓" : "MISMATCH"}
                    </span>
                  </div>
                  <div className="mt-2 grid grid-cols-2 gap-1.5 text-[11px] text-zinc-200">
                    {run.revealed.map((p) => (
                      <span key={p.giver}>
                        {p.giver} → {p.receiver}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
