"use client";

import { useMemo, useState } from "react";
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
  sealEnvelope,
  shuffleAssignments,
  signConfirmation,
  verifyLedgerTicks,
} from "@santa/core";
import { hexToBytes } from "@noble/hashes/utils";
import { AlertTriangle, Check, RotateCcw, X } from "lucide-react";

type TamperMode = "none" | "duplicate-tag" | "bad-signature" | "broken-chain";

export default function HowItWorksPage() {
  const [tamper, setTamper] = useState<TamperMode>("none");

  const audit = useMemo(() => {
    const roomKey = "11".repeat(32);
    const saltHex = "22".repeat(32);
    const saltCommit = commitSalt(saltHex);

    const elves = ["Alice", "Bob", "Clara", "Devon"].map((name, i) => {
      const box = generateBoxKeypair();
      const sign = generateSignKeypair();
      const entropyHex = `${(i + 1).toString(16).padStart(2, "0")}`.repeat(32);
      return {
        id: name.toLowerCase(),
        box,
        sign,
        entropyHex,
        entropyCommit: commitEntropy(entropyHex),
      };
    });

    const participantsCommit = commitParticipants(
      elves.map((e) => `${e.box.publicKey}:${e.sign.publicKey}`)
    );
    const constraintsCommit = commitConstraints([]);
    const seedHex = deriveSeed(
      hexToBytes(saltHex),
      participantsCommit,
      constraintsCommit,
      elves.map((e) => ({ elfId: e.id, entropyHex: e.entropyHex }))
    );
    const shuffled = shuffleAssignments(
      elves.map((e) => e.id),
      [],
      seedHex
    );
    const permCommit = commitPermutation(shuffled.mapping, saltHex);

    const confirmations = elves.map((giver) => {
      const rec = shuffled.mapping[giver.id]!;
      const sealed = sealEnvelope(
        { recipientId: rec, recipientName: rec, epoch: 1, nonce: randomHex(8) },
        giver.box.publicKey
      );
      const opened = openEnvelope(sealed, giver.box.secretKey);
      const tag = computeBlindedTag(roomKey, opened.recipientId);
      return signConfirmation(1, giver.id, tag, giver.sign.secretKey);
    });

    const e1 = appendEvent(null, "WORKSHOP_CREATED", { saltCommit });
    const e2 = appendEvent(e1, "DOORS_LOCKED", { participantsCommit });
    const e3 = appendEvent(e2, "DEALER_SHUFFLED", { permCommit });
    const events = [e1, e2, e3];

    if (tamper === "duplicate-tag") {
      confirmations[1] = signConfirmation(
        1,
        elves[1]!.id,
        confirmations[0]!.tag,
        elves[1]!.sign.secretKey
      );
    } else if (tamper === "bad-signature") {
      confirmations[1] = {
        ...confirmations[1]!,
        signature: "00".repeat(64),
      };
    } else if (tamper === "broken-chain") {
      events[2] = {
        ...events[2]!,
        payloadJson: JSON.stringify({ permCommit: "ff".repeat(32) }),
      };
    }

    const signKeys: Record<string, string> = {};
    for (const e of elves) signKeys[e.id] = e.sign.publicKey;

    return verifyLedgerTicks({
      epoch: 1,
      participantSignKeys: signKeys,
      envelopeCount: elves.length,
      confirmations,
      events,
      participantsCommit,
      constraintsCommit,
      permutationCommit: permCommit,
    });
  }, [tamper]);

  return (
    <main className="mx-auto min-h-screen max-w-4xl px-6 pt-28 pb-20">
      <Link
        href="/"
        className="font-mono text-xs uppercase tracking-[0.22em] text-champagne hover:text-cream"
      >
        ← Operation North Pole
      </Link>

      <p className="mt-6 font-mono text-xs uppercase tracking-[0.25em] text-champagne">
        Elf Academy · Live @santa/core Tamper Lab
      </p>
      <h1 className="mt-2 font-serif-editorial text-4xl font-semibold text-cream md:text-5xl">
        Break the draw. Watch the{" "}
        <span className="font-script text-5xl font-normal text-xmas-red md:text-6xl">
          Ledger
        </span>{" "}
        catch it.
      </h1>
      <p className="mt-4 max-w-2xl text-sage">
        Every button below executes real cryptographic tampering against a live
        4-Elf draw and runs <code className="font-mono text-champagne">verifyLedgerTicks()</code>{" "}
        to show how blinded tags, Ed25519 signatures, and the hash chain catch
        cheating without exposing pairings.
      </p>

      <div className="mt-8 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => setTamper("duplicate-tag")}
          className={`flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold transition ${
            tamper === "duplicate-tag"
              ? "border-xmas-red bg-xmas-red text-cream"
              : "border-champagne/35 bg-pine-deep text-cream hover:border-xmas-red"
          }`}
        >
          <AlertTriangle className="h-3.5 w-3.5 text-champagne" /> Duplicate a
          Tag
        </button>
        <button
          type="button"
          onClick={() => setTamper("bad-signature")}
          className={`flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold transition ${
            tamper === "bad-signature"
              ? "border-xmas-red bg-xmas-red text-cream"
              : "border-champagne/35 bg-pine-deep text-cream hover:border-xmas-red"
          }`}
        >
          <AlertTriangle className="h-3.5 w-3.5 text-champagne" /> Forge a
          Signature
        </button>
        <button
          type="button"
          onClick={() => setTamper("broken-chain")}
          className={`flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold transition ${
            tamper === "broken-chain"
              ? "border-xmas-red bg-xmas-red text-cream"
              : "border-champagne/35 bg-pine-deep text-cream hover:border-xmas-red"
          }`}
        >
          <AlertTriangle className="h-3.5 w-3.5 text-champagne" /> Alter an
          Event Payload
        </button>
        <button
          type="button"
          onClick={() => setTamper("none")}
          className="flex items-center gap-2 rounded-full border border-champagne/60 bg-forest px-4 py-2 text-xs font-semibold text-champagne hover:bg-champagne hover:text-pine-deep"
        >
          <RotateCcw className="h-3.5 w-3.5" /> Reset Honest Draw
        </button>
      </div>

      <section className="mt-8 grid gap-4 md:grid-cols-2">
        {audit.ticks.map((t) => (
          <div
            key={t.id}
            className={`flex items-start gap-4 rounded-2xl border p-5 shadow-lg ${
              t.passed
                ? "border-champagne/40 bg-pine-deep/85"
                : "border-xmas-red/70 bg-burgundy/45"
            }`}
          >
            <span
              className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
                t.passed
                  ? "bg-forest text-champagne"
                  : "bg-xmas-red text-cream"
              }`}
            >
              {t.passed ? (
                <Check className="h-4 w-4" strokeWidth={3} />
              ) : (
                <X className="h-4 w-4" strokeWidth={3} />
              )}
            </span>
            <div>
              <p className="text-sm font-semibold text-cream">{t.label}</p>
              <p
                className={`mt-1 font-mono text-xs ${
                  t.passed ? "text-sage" : "text-cream"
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
