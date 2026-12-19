"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  computeBlindedTag,
  hashString,
  openEnvelope,
  randomHex,
  signConfirmation,
  signMessage,
  type EnvelopePayload,
} from "@santa/core";
import {
  loadElfIdentity,
  readRoomKeyFromHash,
  type ElfIdentity,
} from "@/lib/keystore";
import { ShieldCheck, Lock, EyeOff, Check, Clock } from "lucide-react";

interface PersonalChecks {
  notSelf: boolean;
  notForbidden: boolean;
  epochMatches: boolean;
}

export default function MyEnvelopePage() {
  const params = useParams<{ code: string }>();
  const code = (params?.code ?? "").toUpperCase();
  const [identity, setIdentity] = useState<ElfIdentity | null>(null);
  const [holdProgress, setHoldProgress] = useState(0);
  const [opened, setOpened] = useState(false);
  const [blurred, setBlurred] = useState(false);
  const [payload, setPayload] = useState<EnvelopePayload | null>(null);
  const [checks, setChecks] = useState<PersonalChecks | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [timeLockedUntil, setTimeLockedUntil] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    setIdentity(loadElfIdentity(code));
  }, [code]);

  // Privacy mode: blur when tab loses focus or after 10s
  useEffect(() => {
    if (!opened) return;
    const timeout = window.setTimeout(() => setBlurred(true), 10_000);
    const onVis = () => {
      if (document.hidden) setBlurred(true);
    };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      window.clearTimeout(timeout);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [opened]);

  const fetchAndDecrypt = useCallback(async () => {
    if (!identity) return;
    setError(null);
    setTimeLockedUntil(null);

    try {
      const path = `/api/workshops/${code}/envelope`;
      const timestamp = String(Date.now());
      const nonce = randomHex(12);
      const authPayload = `GET|${path}|${hashString("")}|${timestamp}|${nonce}`;
      const signature = signMessage(authPayload, identity.signSecretKey);

      const [envRes, wsRes] = await Promise.all([
        fetch(path, {
          headers: {
            "x-elf-id": identity.elfId,
            "x-auth-timestamp": timestamp,
            "x-auth-nonce": nonce,
            "x-auth-signature": signature,
          },
        }),
        fetch(`/api/workshops/${code}`),
      ]);

      if (envRes.status === 423) {
        const lockData = await envRes.json();
        setTimeLockedUntil(lockData.revealUnlockAt ?? null);
        return;
      }

      const envData = await envRes.json();
      if (!envRes.ok) {
        setError(envData.error || "Could not fetch your sealed envelope.");
        return;
      }

      const wsData = wsRes.ok ? await wsRes.json() : null;
      const decrypted = openEnvelope(envData.sealed, identity.boxSecretKey);

      const forbiddenSet = new Set<string>(
        (wsData?.forbiddenEdges ?? [])
          .filter((e: { from: string; to: string }) => e.from === identity.elfId)
          .map((e: { from: string; to: string }) => e.to)
      );

      setChecks({
        notSelf: decrypted.recipientId !== identity.elfId,
        notForbidden: !forbiddenSet.has(decrypted.recipientId),
        epochMatches: decrypted.epoch === envData.epoch,
      });
      setPayload(decrypted);
      setConfirmed(Boolean(envData.alreadyConfirmed));
      setOpened(true);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to decrypt envelope."
      );
    }
  }, [code, identity]);

  const startHold = () => {
    if (opened || !identity) return;
    const start = Date.now();
    timerRef.current = window.setInterval(() => {
      const pct = Math.min(100, ((Date.now() - start) / 1200) * 100);
      setHoldProgress(pct);
      if (pct >= 100) {
        if (timerRef.current) clearInterval(timerRef.current);
        void fetchAndDecrypt();
      }
    }, 30);
  };

  const stopHold = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    if (!opened) setHoldProgress(0);
  };

  const postConfirmation = async () => {
    if (!identity || !payload) return;
    setConfirming(true);
    setError(null);
    try {
      const roomKey = readRoomKeyFromHash() || identity.roomKeyHex;
      if (!roomKey) {
        setError("Missing room key (#k=...) in URL or local Key Card.");
        return;
      }
      const tag = computeBlindedTag(roomKey, payload.recipientId);
      const conf = signConfirmation(
        payload.epoch,
        identity.elfId,
        tag,
        identity.signSecretKey
      );
      const res = await fetch(`/api/workshops/${code}/confirm`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(conf),
      });
      const data = await res.json();
      if (!res.ok && data.error !== "ALREADY_CONFIRMED") {
        setError(data.error || "Confirmation failed.");
        return;
      }
      setConfirmed(true);
    } finally {
      setConfirming(false);
    }
  };

  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col items-center justify-center px-6 py-20 text-center">
      <Link
        href={`/w/${code}`}
        className="mb-8 font-mono text-xs uppercase tracking-[0.22em] text-frost hover:text-brass"
      >
        ← Back to Workshop {code}
      </Link>

      <p className="font-mono text-xs uppercase tracking-[0.25em] text-brass">
        Sealed Envelope
      </p>
      <h1 className="mt-3 font-display text-4xl text-parchment md:text-5xl">
        Hold to break the <span className="italic text-crimson">seal</span>
      </h1>

      {!identity ? (
        <div className="card-ink mt-8 p-8 text-sm text-frost">
          No Elf Key found in this browser for Workshop {code}. Join from the
          lobby or import your Key Card.
        </div>
      ) : timeLockedUntil ? (
        <div className="card-ink mt-8 space-y-3 border-brass/40 p-8">
          <Clock className="mx-auto h-8 w-8 text-brass" />
          <p className="font-display text-2xl text-parchment">
            Time-lock active
          </p>
          <p className="font-mono text-xs text-frost">
            Unlocks at {new Date(timeLockedUntil).toLocaleTimeString()} ·
            Simulated time-lock. Production uses a Pietrzak VDF.
          </p>
          <button
            type="button"
            onClick={() => void fetchAndDecrypt()}
            className="mt-2 rounded-full border border-brass/40 px-5 py-2 font-mono text-xs text-brass hover:bg-brass/10"
          >
            Check Lock Status
          </button>
        </div>
      ) : (
        <div className="card-ink mt-10 w-full p-10">
          {error && (
            <p className="mb-6 rounded-lg border border-crimson/40 bg-crimson/10 px-4 py-2.5 font-mono text-xs text-crimson">
              {error}
            </p>
          )}

          {!opened ? (
            <div className="flex flex-col items-center">
              <button
                type="button"
                onMouseDown={startHold}
                onMouseUp={stopHold}
                onMouseLeave={stopHold}
                onTouchStart={startHold}
                onTouchEnd={stopHold}
                className="wax-shadow relative flex h-28 w-28 items-center justify-center rounded-full border-2 border-parchment/30 bg-crimson font-display text-4xl italic text-parchment transition active:scale-95"
                aria-label="Press and hold for 1.2 seconds to break the wax seal"
              >
                S
              </button>
              <div className="mt-6 h-1.5 w-48 overflow-hidden rounded-full bg-night">
                <div
                  className="h-full bg-brass transition-all duration-75"
                  style={{ width: `${holdProgress}%` }}
                />
              </div>
              <p className="mt-4 font-mono text-xs text-frost">
                Press &amp; hold 1.2s · decrypted locally with your X25519 key
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              <div
                className={`rounded-xl border border-brass/30 bg-night/80 p-6 transition ${
                  blurred ? "blur-md select-none" : ""
                }`}
              >
                <p className="font-mono text-xs uppercase tracking-widest text-brass">
                  Season {payload?.epoch} · You are gifting to
                </p>
                <p className="mt-3 font-display text-4xl text-parchment">
                  {payload?.recipientName}
                </p>
                <p className="mt-2 font-mono text-xs text-frost">
                  Signed in as {identity.displayName} · auto-blurs in 10s
                </p>
              </div>

              {checks && (
                <div className="grid gap-2 text-left font-mono text-xs sm:grid-cols-3">
                  {[
                    { ok: checks.notSelf, label: "Not yourself" },
                    { ok: checks.notForbidden, label: "Not forbidden" },
                    { ok: checks.epochMatches, label: "Season matches" },
                  ].map((c) => (
                    <div
                      key={c.label}
                      className={`flex items-center gap-2 rounded-lg border px-3 py-2 ${
                        c.ok
                          ? "border-pine/35 bg-pine/10 text-pine"
                          : "border-crimson/40 bg-crimson/10 text-crimson"
                      }`}
                    >
                      <Check className="h-3.5 w-3.5" /> {c.label}
                    </div>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setBlurred((b) => !b)}
                  className="flex items-center gap-1.5 rounded-full border border-parchment/20 px-4 py-2 font-mono text-xs text-frost hover:border-brass"
                >
                  <EyeOff className="h-3.5 w-3.5" />
                  {blurred ? "Peek again" : "Blur for privacy"}
                </button>

                {!confirmed ? (
                  <button
                    type="button"
                    disabled={confirming}
                    onClick={() => void postConfirmation()}
                    className="wax-shadow flex items-center gap-1.5 rounded-full bg-crimson px-5 py-2 text-xs font-medium text-parchment hover:bg-crimson-hover disabled:opacity-50"
                  >
                    <ShieldCheck className="h-3.5 w-3.5" />
                    {confirming ? "Signing tag..." : "Sign & Confirm Seal (+50 XP)"}
                  </button>
                ) : (
                  <Link
                    href={`/w/${code}/ledger`}
                    className="flex items-center gap-1.5 rounded-full bg-pine px-5 py-2 text-xs font-medium text-night"
                  >
                    <ShieldCheck className="h-3.5 w-3.5" /> Confirmed on Ledger
                  </Link>
                )}
              </div>

              <p className="flex items-center justify-center gap-1.5 font-mono text-[11px] text-frost/70">
                <Lock className="h-3 w-3 text-brass" /> Secret key never leaves
                this device
              </p>
            </div>
          )}
        </div>
      )}
    </main>
  );
}
