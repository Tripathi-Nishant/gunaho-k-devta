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
  verifyTagSetAsElf,
  type ChainedEvent,
  type ElfConfirmation,
  type ForbiddenEdge,
  type LedgerTick,
} from "@santa/core";
import { hexToBytes } from "@noble/hashes/utils";
import { soundEngine } from "@/lib/sound";
import {
  AlertTriangle,
  Check,
  Flame,
  Play,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";

const BOT_NAMES = [
  "Pip (NYC)",
  "Bramble (SF)",
  "Clover (Austin)",
  "Tinsel (Chicago)",
  "Juniper (Seattle)",
  "Nutmeg (Boston)",
  "Cinder (Denver)",
  "Holly (Miami)",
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
  elfVerifyMsg: string | null;
  forbiddenEdges: ForbiddenEdge[];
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

    // 3 realistic off-limits pairs when 6+ bots are active
    const forbiddenEdges: ForbiddenEdge[] =
      bots.length >= 6
        ? [
            { from: bots[0]!.id, to: bots[1]!.id },
            { from: bots[2]!.id, to: bots[3]!.id },
            { from: bots[4]!.id, to: bots[5]!.id },
          ]
        : [];

    const participantsCommit = commitParticipants(
      bots.map((b) => `${b.box.publicKey}:${b.sign.publicKey}`)
    );
    const constraintsCommit = commitConstraints(forbiddenEdges);
    const seedHex = deriveSeed(
      hexToBytes(saltHex),
      participantsCommit,
      constraintsCommit,
      bots.map((b) => ({ elfId: b.id, entropyHex: b.entropyHex }))
    );

    const shuffled = shuffleAssignments(
      bots.map((b) => b.id),
      forbiddenEdges,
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

    soundEngine.play("reveal");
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
      elfVerifyMsg: null,
      forbiddenEdges,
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
    soundEngine.play("click");
    setState({ ...state, tampered: nextTampered, ticks: audit.ticks });
  };

  const runVerifyAsElf = () => {
    if (!state) return;
    const res = verifyTagSetAsElf(
      state.roomKey,
      state.bots.map((b) => b.id),
      state.confirmations.map((c) => c.tag)
    );
    soundEngine.play("chime");
    setState({
      ...state,
      elfVerifyMsg: res.valid
        ? `Verified locally with #k=: all ${state.bots.length} blinded HMAC tags match the participants 1-to-1.`
        : `Tag mismatch: ${res.missingCount} missing, ${res.extraCount} extra.`,
    });
  };

  const triggerChaos = () => {
    if (!state) return;
    const nextEpoch = state.epoch + 1;
    const remaining = state.bots.slice(0, -1).map((b) => b.name);
    if (remaining.length >= 2) {
      soundEngine.play("stamp");
      runDemo(nextEpoch, remaining);
    }
  };

  const runRevealDay = () => {
    if (!state) return;
    const replay = replayRevealDayAudit({
      elfIds: state.bots.map((b) => b.id),
      forbiddenEdges: state.forbiddenEdges,
      seedHex: state.seedHex,
      saltHex: state.saltHex,
      expectedPermutationCommit: state.permCommit,
    });
    soundEngine.play("reveal");
    setState({ ...state, revealed: true, revealValid: replay.valid });
  };

  return (
    <main className="mx-auto min-h-screen max-w-5xl px-6 pt-28 pb-20">
      <Link
        href="/"
        className="font-mono text-xs uppercase tracking-[0.22em] text-champagne hover:text-cream"
      >
        ← Operation North Pole
      </Link>

      <div className="mt-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.25em] text-champagne">
            Director&apos;s Cut · Real @santa/core Crypto
          </p>
          <h1 className="mt-2 font-serif-editorial text-4xl font-semibold text-cream md:text-5xl">
            2-Minute{" "}
            <span className="font-script text-5xl font-normal text-champagne md:text-6xl">
              Demo
            </span>
          </h1>
          <p className="mt-2 max-w-xl text-sm text-sage">
            Runs an 8-city Secret Santa draw with 3 off-limits pairs using real
            X25519 sealed boxes, Ed25519 signatures, blinded HMAC tags, Fresh
            Season re-draws, and Reveal Day replay.
          </p>
        </div>

        <button
          type="button"
          onClick={() => runDemo(1, BOT_NAMES)}
          disabled={running}
          className="wax-shadow flex items-center gap-2 rounded-full bg-xmas-red px-6 py-3 text-sm font-semibold text-cream hover:bg-burgundy"
        >
          <Play className="h-4 w-4 text-champagne" />
          {state ? "Restart 8-Bot Draw" : "Start 8-Bot Draw"}
        </button>
      </div>

      {/* 2-Minute Judge Script */}
      <section className="mt-8 rounded-2xl border border-champagne/30 bg-pine-deep/80 p-5">
        <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-champagne">
          Guided Walkthrough
        </p>
        <div className="mt-3 grid gap-2 text-xs text-sage sm:grid-cols-4">
          <div className="rounded-xl bg-forest/50 px-3 py-2">
            <strong className="text-cream">1. Start Draw:</strong> 8 Elves, 3
            off-limits edges
          </div>
          <div className="rounded-xl bg-forest/50 px-3 py-2">
            <strong className="text-cream">2. Audit:</strong> Verify as an Elf +
            Tamper a Tag
          </div>
          <div className="rounded-xl bg-forest/50 px-3 py-2">
            <strong className="text-cream">3. Chaos Button:</strong> Fresh
            Season dropout
          </div>
          <div className="rounded-xl bg-forest/50 px-3 py-2">
            <strong className="text-cream">4. Reveal Day:</strong> Replay &amp;
            match hash
          </div>
        </div>
      </section>

      {state && (
        <div className="mt-8 space-y-6">
          <div className="cream-paper flex flex-wrap items-center justify-between gap-4 rounded-3xl border-2 border-champagne p-5 text-pine-deep shadow-xl">
            <div className="font-mono text-xs">
              Season <strong className="text-xmas-red">{state.epoch}</strong> ·{" "}
              <strong>{state.bots.length}</strong> bot Elves ·{" "}
              <strong>{state.forbiddenEdges.length}</strong> off-limits edges ·
              shuffled in{" "}
              <strong className="text-forest">{state.attempts}</strong>{" "}
              attempt(s)
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={runVerifyAsElf}
                className="flex items-center gap-1.5 rounded-full border border-forest/35 bg-forest/10 px-4 py-1.5 font-mono text-xs font-semibold text-forest hover:bg-forest hover:text-cream"
              >
                <ShieldCheck className="h-3.5 w-3.5" /> Verify as Elf
              </button>
              <button
                type="button"
                onClick={toggleTamper}
                className="flex items-center gap-1.5 rounded-full border border-xmas-red/45 bg-xmas-red/10 px-4 py-1.5 font-mono text-xs font-semibold text-xmas-red hover:bg-xmas-red hover:text-cream"
              >
                <AlertTriangle className="h-3.5 w-3.5" />
                {state.tampered ? "Fix Tampered Tag" : "Tamper a Tag"}
              </button>
              <button
                type="button"
                onClick={triggerChaos}
                className="flex items-center gap-1.5 rounded-full border border-pine-deep/25 bg-pine-deep px-4 py-1.5 font-mono text-xs font-semibold text-champagne hover:brightness-110"
              >
                <Flame className="h-3.5 w-3.5 text-xmas-red" /> Chaos Button
                (Fresh Season)
              </button>
              <button
                type="button"
                onClick={runRevealDay}
                className="wax-shadow flex items-center gap-1.5 rounded-full bg-xmas-red px-4 py-1.5 font-mono text-xs font-semibold text-cream hover:bg-burgundy"
              >
                <Sparkles className="h-3.5 w-3.5 text-champagne" /> Reveal Day
                Replay
              </button>
            </div>
          </div>

          {state.elfVerifyMsg && (
            <div className="rounded-2xl border border-champagne/45 bg-pine-deep/90 px-4 py-3 font-mono text-xs text-champagne">
              {state.elfVerifyMsg}
            </div>
          )}

          <section className="grid gap-4 md:grid-cols-2">
            {state.ticks.map((tick) => (
              <div
                key={tick.id}
                className={`flex items-start gap-4 rounded-2xl border p-5 shadow-lg ${
                  tick.passed
                    ? "border-champagne/40 bg-pine-deep/85"
                    : "border-xmas-red/70 bg-burgundy/45"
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
                  <p className="text-sm font-semibold text-cream">
                    {tick.label}
                  </p>
                  <p
                    className={`mt-1 font-mono text-xs ${
                      tick.passed ? "text-sage" : "text-cream"
                    }`}
                  >
                    {tick.detail}
                  </p>
                </div>
              </div>
            ))}
          </section>

          {state.revealed && (
            <section className="cream-paper rounded-3xl border-2 border-champagne p-6 text-pine-deep shadow-2xl">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-serif-editorial text-2xl font-semibold text-pine-deep">
                  Reveal Day Replay Audit
                </h2>
                <span
                  className={`rounded-full px-3 py-1 font-mono text-xs font-semibold uppercase tracking-widest ${
                    state.revealValid
                      ? "bg-forest text-champagne"
                      : "bg-xmas-red text-cream"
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
                    className="rounded-xl border border-champagne/50 bg-pine-deep px-4 py-3 font-mono text-xs text-cream"
                  >
                    <span className="text-champagne">{p.giver}</span>{" "}
                    <span className="text-sage">→</span>{" "}
                    <span className="text-cream">{p.receiver}</span>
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
