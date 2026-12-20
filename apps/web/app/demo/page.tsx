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
  type SealedEnvelope,
} from "@santa/core";
import { hexToBytes } from "@noble/hashes/utils";
import {
  Check,
  X,
  Sparkles,
  AlertTriangle,
  Play,
  Flame,
  MailOpen,
  ListChecks,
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

interface BotActor {
  id: string;
  name: string;
  signPk: string;
  signSk: string;
  boxSk: string;
  sealed: SealedEnvelope;
  tag: string;
}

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
  bots: BotActor[];
  confirmations: ElfConfirmation[];
  events: ChainedEvent[];
  participantsCommit: string;
  constraintsCommit: string;
}

export default function DemoPage() {
  const [state, setState] = useState<DemoState | null>(null);
  const [running, setRunning] = useState(false);
  const [inspectedBot, setInspectedBot] = useState<{
    botName: string;
    recipientName: string;
    tag: string;
    ciphertextPreview: string;
  } | null>(null);
  const [stepsDone, setStepsDone] = useState({
    drawn: false,
    inspected: false,
    tampered: false,
    chaos: false,
    replayed: false,
  });

  const runDemo = (epoch = 1, activeNames = BOT_NAMES, isChaos = false) => {
    setRunning(true);
    setInspectedBot(null);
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
    const sealedMap = new Map<string, SealedEnvelope>();
    const tagMap = new Map<string, string>();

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
      sealedMap.set(giver.id, sealed);
      const opened = openEnvelope(sealed, giver.box.secretKey);
      const tag = computeBlindedTag(roomKey, opened.recipientId);
      tagMap.set(giver.id, tag);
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
        boxSk: b.box.secretKey,
        sealed: sealedMap.get(b.id)!,
        tag: tagMap.get(b.id)!,
      })),
      confirmations,
      events,
      participantsCommit,
      constraintsCommit,
    });
    setStepsDone((prev) => ({
      ...prev,
      drawn: true,
      chaos: prev.chaos || isChaos,
    }));
    setRunning(false);
  };

  const inspectBotEnvelope = (bot: BotActor) => {
    const opened = openEnvelope(bot.sealed, bot.boxSk);
    setInspectedBot({
      botName: bot.name,
      recipientName: opened.recipientName,
      tag: bot.tag,
      ciphertextPreview: `${bot.sealed.ephemeralPublicKey.slice(0, 14)}...${bot.sealed.ciphertext.slice(0, 20)}`,
    });
    setStepsDone((prev) => ({ ...prev, inspected: true }));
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
    if (nextTampered) {
      setStepsDone((prev) => ({ ...prev, tampered: true }));
    }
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
      runDemo(nextEpoch, remaining, true);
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
    setStepsDone((prev) => ({ ...prev, replayed: true }));
  };

  const checklist = [
    { key: "drawn", label: "1. Run 8-Bot Draw" },
    { key: "inspected", label: "2. Decrypt a Bot Envelope" },
    { key: "tampered", label: "3. Tamper a Tag" },
    { key: "chaos", label: "4. Trigger Chaos (Fresh Season)" },
    { key: "replayed", label: "5. Run Reveal Day Replay" },
  ] as const;

  return (
    <main className="mx-auto min-h-screen max-w-6xl px-6 pt-24 pb-16">
      <Link
        href="/"
        className="font-mono text-xs uppercase tracking-[0.22em] text-zinc-400 hover:text-white"
      >
        ← Back to Home
      </Link>

      <div className="mt-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.25em] text-amber-400">
            Director&apos;s Cut · Real @santa/core Crypto
          </p>
          <h1 className="mt-2 text-4xl font-semibold tracking-tight text-white md:text-5xl">
            2-Minute Judge Demo
          </h1>
          <p className="mt-2 max-w-xl text-sm text-zinc-400">
            Runs real X25519 sealed boxes, Ed25519 signatures, HMAC blinded tags,
            Fresh Season re-draws, and Reveal Day replay directly in your browser.
          </p>
        </div>

        <button
          type="button"
          onClick={() => runDemo(1, BOT_NAMES)}
          disabled={running}
          className="wax-shadow flex items-center gap-2 rounded-lg bg-crimson px-6 py-3 text-sm font-medium text-white hover:bg-crimson-hover"
        >
          <Play className="h-4 w-4 text-champagne" />
          {state ? "Restart 8-Bot Draw" : "Start 8-Bot Draw"}
        </button>
      </div>

      {/* 2-Minute Guided Judge Checklist */}
      <div className="mt-8 rounded-xl border border-white/10 bg-[#09090B] p-5">
        <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-zinc-400">
          <ListChecks className="h-4 w-4 text-emerald-400" /> 2-Minute Judge
          Walkthrough
        </div>
        <div className="mt-3 grid gap-2 sm:grid-cols-5">
          {checklist.map((item) => {
            const done = stepsDone[item.key];
            return (
              <div
                key={item.key}
                className={`flex items-center gap-2 rounded-lg border px-3 py-2 font-mono text-[11px] transition ${
                  done
                    ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                    : "border-white/10 bg-black text-zinc-500"
                }`}
              >
                <Check
                  className={`h-3.5 w-3.5 shrink-0 ${
                    done ? "opacity-100" : "opacity-25"
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </div>
            );
          })}
        </div>
      </div>

      {state && (
        <div className="mt-8 space-y-6">
          <div className="card-ink flex flex-wrap items-center justify-between gap-4 p-5">
            <div className="font-mono text-xs text-zinc-400">
              Season <strong className="text-amber-400">{state.epoch}</strong> ·{" "}
              <strong className="text-white">{state.bots.length}</strong> bot
              participants · shuffled in{" "}
              <strong className="text-emerald-400">{state.attempts}</strong>{" "}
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
                className="flex items-center gap-1.5 rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-1.5 font-mono text-xs text-red-400 hover:bg-red-500/20"
              >
                <AlertTriangle className="h-3.5 w-3.5" />
                {state.tampered ? "Fix Tampered Tag" : "Tamper a Tag"}
              </button>
              <button
                type="button"
                onClick={triggerChaos}
                className="flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/10 px-4 py-1.5 font-mono text-xs text-amber-400 hover:bg-amber-500/20"
              >
                <Flame className="h-3.5 w-3.5 text-xmas-red" /> Chaos Button
                (Fresh Season)
              </button>
              <button
                type="button"
                onClick={runRevealDay}
                className="flex items-center gap-1.5 rounded-lg bg-emerald-500 px-4 py-1.5 font-mono text-xs font-medium text-black hover:bg-emerald-400"
              >
                <Sparkles className="h-3.5 w-3.5 text-champagne" /> Reveal Day
                Replay
              </button>
            </div>
          </div>

          {/* Bot Envelope Inspector */}
          <div className="card-ink p-5">
            <p className="flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-zinc-400">
              <MailOpen className="h-4 w-4 text-amber-400" /> Click Any Bot to
              Locally Decrypt Their X25519 Sealed Envelope
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {state.bots.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => inspectBotEnvelope(b)}
                  className={`rounded-lg border px-3.5 py-1.5 font-mono text-xs transition ${
                    inspectedBot?.botName === b.name
                      ? "border-amber-400 bg-amber-400/15 text-amber-300"
                      : "border-white/10 bg-black text-zinc-300 hover:border-white/30"
                  }`}
                >
                  {b.name}
                </button>
              ))}
            </div>
            {inspectedBot && (
              <div className="mt-4 grid gap-3 rounded-lg border border-amber-400/30 bg-black p-4 font-mono text-xs sm:grid-cols-3">
                <div>
                  <span className="text-zinc-500">DECRYPTED ASSIGNMENT</span>
                  <p className="mt-1 text-white">
                    {inspectedBot.botName} →{" "}
                    <strong className="text-amber-400">
                      {inspectedBot.recipientName}
                    </strong>
                  </p>
                </div>
                <div>
                  <span className="text-zinc-500">SEALED BOX CIPHERTEXT</span>
                  <p className="mt-1 truncate text-zinc-300">
                    {inspectedBot.ciphertextPreview}
                  </p>
                </div>
                <div>
                  <span className="text-zinc-500">BLINDED HMAC TAG</span>
                  <p className="mt-1 truncate text-emerald-400">
                    {inspectedBot.tag}
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* 4 Ledger Ticks */}
          <section className="grid gap-4 md:grid-cols-2">
            {state.ticks.map((tick) => (
              <div
                key={tick.id}
                className={`card-ink flex items-start gap-4 p-5 ${
                  tick.passed
                    ? "border-emerald-500/30"
                    : "border-red-500/50 bg-red-500/5"
                }`}
              >
                <span
                  className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
                    tick.passed
                      ? "bg-emerald-500/20 text-emerald-400"
                      : "bg-red-500/20 text-red-400"
                  }`}
                >
                  {tick.passed ? (
                    <Check className="h-4 w-4" strokeWidth={3} />
                  ) : (
                    <X className="h-4 w-4" strokeWidth={3} />
                  )}
                </span>
                <div>
                  <p className="text-sm font-medium text-white">{tick.label}</p>
                  <p
                    className={`mt-1 font-mono text-xs ${
                      tick.passed ? "text-zinc-400" : "text-red-400"
                    }`}
                  >
                    {tick.detail}
                  </p>
                </div>
              </div>
            ))}
          </section>

          {state.revealed && (
            <section className="card-ink border-emerald-500/40 p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-2xl font-semibold text-white">
                  Reveal Day Replay Audit
                </h2>
                <span
                  className={`font-mono text-xs uppercase tracking-widest ${
                    state.revealValid ? "text-emerald-400" : "text-red-400"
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
                    className="rounded-lg border border-white/10 bg-black px-4 py-3 font-mono text-xs"
                  >
                    <span className="text-amber-400">{p.giver}</span>{" "}
                    <span className="text-zinc-500">→</span>{" "}
                    <span className="text-white">{p.receiver}</span>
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
