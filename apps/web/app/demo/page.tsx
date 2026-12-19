"use client";

import { useState } from "react";
import Link from "next/link";
import {
  appendEvent,
  commitConstraints,
  commitEntropy,
  commitParticipants,
  commitPermutation,
  commitSalt,
  computeBlindedTag,
  deriveSeed,
  generateBoxKeypair,
  generateSignKeypair,
  openEnvelope,
  randomHex,
  replayRevealDayAudit,
  sealEnvelope,
  shuffleAssignments,
  signConfirmation,
  verifyLedgerTicks,
  type ChainedEvent,
  type ElfConfirmation,
  type LedgerTick,
} from "@santa/core";
import { hexToBytes } from "@noble/hashes/utils";
import { Check, X, Sparkles, AlertTriangle, Play, Flame } from "lucide-react";

const BOT_NAMES = [
  "Pip",
  "Bramble",
  "Clover",
  "Tinsel",
  "Juniper",
  "Nutmeg",
  "Cinder",
  "Holly",
];

interface DemoState {
  epoch: number;
  roomKey: string;
  saltHex: string;
  seedHex: string;
  permCommit: string;
  attempts: number;
  ticks: LedgerTick[];
  tampered: boolean;
  revealed: boolean;
  revealValid: boolean | null;
  pairings: Array<{ giver: string; receiver: string }>;
  bots: Array<{ id: string; name: string; signPk: string; signSk: string }>;
  confirmations: ElfConfirmation[];
  events: ChainedEvent[];
  participantsCommit: string;
  constraintsCommit: string;
}

export default function DemoPage() {
  const [state, setState] = useState<DemoState | null>(null);
  const [running, setRunning] = useState(false);

  const runDemo = (epoch = 1, activeNames = BOT_NAMES) => {
    setRunning(true);
    const roomKey = randomHex(32);
    const saltHex = randomHex(32);
    const saltCommit = commitSalt(saltHex);

    const bots = activeNames.map((name, i) => {
      const box = generateBoxKeypair();
      const sign = generateSignKeypair();
      const entropyHex = randomHex(32);
      return {
        id: `bot-${i + 1}`,
        name,
        box,
        sign,
        entropyHex,
        entropyCommit: commitEntropy(entropyHex),
      };
    });

    const participantsCommit = commitParticipants(
      bots.map((b) => `${b.box.publicKey}:${b.sign.publicKey}`)
    );
    const constraintsCommit = commitConstraints([]);
    const seedHex = deriveSeed(
      hexToBytes(saltHex),
      participantsCommit,
      constraintsCommit,
      bots.map((b) => ({ elfId: b.id, entropyHex: b.entropyHex }))
    );

    const shuffled = shuffleAssignments(
      bots.map((b) => b.id),
      [],
      seedHex
    );
    const permCommit = commitPermutation(shuffled.mapping, saltHex);

    const nameById = new Map(bots.map((b) => [b.id, b.name]));
    const confirmations = bots.map((giver) => {
      const recipientId = shuffled.mapping[giver.id]!;
      const sealed = sealEnvelope(
        {
          recipientId,
          recipientName: nameById.get(recipientId) ?? recipientId,
          epoch,
          nonce: randomHex(8),
        },
        giver.box.publicKey
      );
      const opened = openEnvelope(sealed, giver.box.secretKey);
      const tag = computeBlindedTag(roomKey, opened.recipientId);
      return signConfirmation(epoch, giver.id, tag, giver.sign.secretKey);
    });

    const e1 = appendEvent(null, "WORKSHOP_CREATED", { epoch, saltCommit });
    const e2 = appendEvent(e1, "DEALER_SHUFFLED", {
      epoch,
      attempts: shuffled.attempts,
      permCommit,
    });
    const events = [e1, e2];

    const signKeys: Record<string, string> = {};
    for (const b of bots) signKeys[b.id] = b.sign.publicKey;

    const audit = verifyLedgerTicks({
      epoch,
      participantSignKeys: signKeys,
      envelopeCount: bots.length,
      confirmations,
      events,
      participantsCommit,
      constraintsCommit,
      permutationCommit: permCommit,
    });

    setState({
      epoch,
      roomKey,
      saltHex,
      seedHex,
      permCommit,
      attempts: shuffled.attempts,
      ticks: audit.ticks,
      tampered: false,
      revealed: false,
      revealValid: null,
      pairings: bots.map((b) => ({
        giver: b.name,
        receiver: nameById.get(shuffled.mapping[b.id]!) ?? "?",
      })),
      bots: bots.map((b) => ({
        id: b.id,
        name: b.name,
        signPk: b.sign.publicKey,
        signSk: b.sign.secretKey,
      })),
      confirmations,
      events,
      participantsCommit,
      constraintsCommit,
    });
    setRunning(false);
  };

  const toggleTamper = () => {
    if (!state) return;
    const nextTampered = !state.tampered;
    const confs = [...state.confirmations];
    if (nextTampered && confs.length >= 2) {
      confs[1] = signConfirmation(
        state.epoch,
        state.bots[1]!.id,
        confs[0]!.tag,
        state.bots[1]!.signSk
      );
    }
    const signKeys: Record<string, string> = {};
    for (const b of state.bots) signKeys[b.id] = b.signPk;

    const audit = verifyLedgerTicks({
      epoch: state.epoch,
      participantSignKeys: signKeys,
      envelopeCount: state.bots.length,
      confirmations: confs,
      events: state.events,
      participantsCommit: state.participantsCommit,
      constraintsCommit: state.constraintsCommit,
      permutationCommit: state.permCommit,
    });
    setState({ ...state, tampered: nextTampered, ticks: audit.ticks });
  };

  const triggerChaos = () => {
    if (!state) return;
    // Fresh Season: drop one bot and run a statistically independent re-draw
    const nextEpoch = state.epoch + 1;
    const remaining = state.bots.slice(0, -1).map((b) => b.name);
    if (remaining.length >= 2) {
      runDemo(nextEpoch, remaining);
    }
  };

  const runRevealDay = () => {
    if (!state) return;
    const replay = replayRevealDayAudit({
      elfIds: state.bots.map((b) => b.id),
      forbiddenEdges: [],
      seedHex: state.seedHex,
      saltHex: state.saltHex,
      expectedPermutationCommit: state.permCommit,
    });
    setState({ ...state, revealed: true, revealValid: replay.valid });
  };

  return (
    <main className="mx-auto min-h-screen max-w-5xl px-6 py-16">
      <Link
        href="/"
        className="font-mono text-xs uppercase tracking-[0.22em] text-frost hover:text-brass"
      >
        ← Operation North Pole
      </Link>

      <div className="mt-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.25em] text-crimson">
            Director&apos;s Cut · Real @santa/core Crypto
          </p>
          <h1 className="mt-2 font-display text-4xl text-parchment md:text-5xl">
            2-Minute <span className="italic text-brass">Demo</span>
          </h1>
          <p className="mt-2 max-w-xl text-sm text-frost">
            Runs real X25519 sealed boxes, Ed25519 signatures, HMAC blinded tags,
            Fresh Season re-draws, and Reveal Day replay directly in your browser.
          </p>
        </div>

        <button
          type="button"
          onClick={() => runDemo(1, BOT_NAMES)}
          disabled={running}
          className="wax-shadow flex items-center gap-2 rounded-full bg-crimson px-6 py-3 text-sm font-medium text-parchment hover:bg-crimson-hover"
        >
          <Play className="h-4 w-4" />
          {state ? "Restart 8-Bot Draw" : "Start 8-Bot Draw"}
        </button>
      </div>

      {state && (
        <div className="mt-8 space-y-6">
          <div className="card-ink flex flex-wrap items-center justify-between gap-4 p-5">
            <div className="font-mono text-xs text-frost">
              Season <strong className="text-brass">{state.epoch}</strong> ·{" "}
              <strong className="text-parchment">{state.bots.length}</strong>{" "}
              bot Elves · shuffled in{" "}
              <strong className="text-pine">{state.attempts}</strong> attempt(s)
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={toggleTamper}
                className="flex items-center gap-1.5 rounded-full border border-crimson/40 bg-crimson/10 px-4 py-1.5 font-mono text-xs text-crimson hover:bg-crimson/20"
              >
                <AlertTriangle className="h-3.5 w-3.5" />
                {state.tampered ? "Fix Tampered Tag" : "Tamper a Tag"}
              </button>
              <button
                type="button"
                onClick={triggerChaos}
                className="flex items-center gap-1.5 rounded-full border border-brass/40 bg-brass/10 px-4 py-1.5 font-mono text-xs text-brass hover:bg-brass/20"
              >
                <Flame className="h-3.5 w-3.5" /> Chaos Button (Fresh Season)
              </button>
              <button
                type="button"
                onClick={runRevealDay}
                className="flex items-center gap-1.5 rounded-full bg-pine px-4 py-1.5 font-mono text-xs font-medium text-night"
              >
                <Sparkles className="h-3.5 w-3.5" /> Reveal Day Replay
              </button>
            </div>
          </div>

          <section className="grid gap-4 md:grid-cols-2">
            {state.ticks.map((tick) => (
              <div
                key={tick.id}
                className={`card-ink flex items-start gap-4 p-5 ${
                  tick.passed ? "border-pine/40" : "border-crimson/50 bg-crimson/5"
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
                  <p className="text-sm font-medium text-parchment">
                    {tick.label}
                  </p>
                  <p
                    className={`mt-1 font-mono text-xs ${
                      tick.passed ? "text-frost" : "text-crimson"
                    }`}
                  >
                    {tick.detail}
                  </p>
                </div>
              </div>
            ))}
          </section>

          {state.revealed && (
            <section className="card-ink border-brass/40 p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-2xl text-parchment">
                  Reveal Day Replay Audit
                </h2>
                <span
                  className={`font-mono text-xs uppercase tracking-widest ${
                    state.revealValid ? "text-pine" : "text-crimson"
                  }`}
                >
                  {state.revealValid
                    ? "COMMITMENT MATCHED ✓"
                    : "COMMITMENT MISMATCH ✗"}
                </span>
              </div>
              <div className="mt-5 grid gap-3 sm:grid-cols-2 md:grid-cols-4">
                {state.pairings.map((p) => (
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
            </section>
          )}
        </div>
      )}
    </main>
  );
}
