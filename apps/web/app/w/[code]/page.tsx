"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  commitEntropy,
  generateBoxKeypair,
  generateSignKeypair,
  randomHex,
} from "@santa/core";
import {
  downloadKeyCard,
  loadElfIdentity,
  readRoomKeyFromHash,
  saveElfIdentity,
  type ElfIdentity,
} from "@/lib/keystore";
import { SleighRun } from "@/components/game/SleighRun";
import { SnowGlobeShake } from "@/components/game/SnowGlobeShake";
import {
  KeyRound,
  Lock,
  Shuffle,
  Download,
  Sparkles,
  BookOpen,
  Mail,
  Flame,
} from "lucide-react";

interface PublicWorkshop {
  code: string;
  name: string;
  status: string;
  giftBudget: string;
  giftDate: string;
  currentEpoch: number;
  saltCommitment: string;
  elves: Array<{
    id: string;
    displayName: string;
    entropyRevealed: boolean;
    xp: number;
    rank: string;
  }>;
}

export default function WorkshopLobbyPage() {
  const params = useParams<{ code: string }>();
  const code = (params?.code ?? "").toUpperCase();

  const [workshop, setWorkshop] = useState<PublicWorkshop | null>(null);
  const [identity, setIdentity] = useState<ElfIdentity | null>(null);
  const [displayName, setDisplayName] = useState("");
  const [roomKey, setRoomKey] = useState("");
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [shakenEntropy, setShakenEntropy] = useState<{
    entropyHex: string;
    commitHex: string;
  } | null>(null);

  const fetchWorkshop = useCallback(async () => {
    if (!code) return;
    const res = await fetch(`/api/workshops/${code}`);
    if (res.ok) {
      setWorkshop(await res.json());
    }
  }, [code]);

  useEffect(() => {
    const hashKey = readRoomKeyFromHash();
    const saved = loadElfIdentity(code);
    if (saved) {
      setIdentity(saved);
      setRoomKey(hashKey || saved.roomKeyHex);
    } else if (hashKey) {
      setRoomKey(hashKey);
    }
    fetchWorkshop();

    const es = new EventSource(`/api/workshops/${code}/stream`);
    es.onmessage = (evt) => {
      try {
        setWorkshop(JSON.parse(evt.data));
      } catch {
        // ignore parse errors
      }
    };
    return () => es.close();
  }, [code, fetchWorkshop]);

  const joinWorkshop = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setStatusMsg(null);
    try {
      const boxKp = generateBoxKeypair();
      const signKp = generateSignKeypair();
      const entropyHex = shakenEntropy?.entropyHex ?? randomHex(32);
      const entropyCommit =
        shakenEntropy?.commitHex ?? commitEntropy(entropyHex);

      const res = await fetch(`/api/workshops/${code}/join`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          displayName,
          boxPk: boxKp.publicKey,
          signPk: signKp.publicKey,
          entropyCommit,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatusMsg(data.error || "Could not join Workshop");
        return;
      }

      const id: ElfIdentity = {
        workshopCode: code,
        elfId: data.elfId,
        displayName,
        boxPublicKey: boxKp.publicKey,
        boxSecretKey: boxKp.secretKey,
        signPublicKey: signKp.publicKey,
        signSecretKey: signKp.secretKey,
        entropyHex,
        entropyCommit,
        roomKeyHex: roomKey,
      };
      saveElfIdentity(id);
      setIdentity(id);
      setWorkshop(data.workshop);
      setStatusMsg("Elf Key forged & Snow Globe committed locally (+45 XP).");
    } finally {
      setBusy(false);
    }
  };

  const lockDoors = async () => {
    setBusy(true);
    setStatusMsg(null);
    try {
      const res = await fetch(`/api/workshops/${code}/lock`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        setStatusMsg(data.error || "Could not lock doors");
        return;
      }
      setWorkshop(data);
      setStatusMsg("Doors locked. Participants & constraints committed.");
    } finally {
      setBusy(false);
    }
  };

  const revealEntropy = async () => {
    if (!identity) return;
    setBusy(true);
    setStatusMsg(null);
    try {
      const res = await fetch(`/api/workshops/${code}/entropy`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          elfId: identity.elfId,
          entropyHex: identity.entropyHex,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatusMsg(data.error || "Entropy reveal failed");
        return;
      }
      await fetchWorkshop();
      setStatusMsg(
        "Snow Globe entropy revealed and verified against commitment."
      );
    } finally {
      setBusy(false);
    }
  };

  const runDealer = async () => {
    setBusy(true);
    setStatusMsg(null);
    try {
      const res = await fetch(`/api/workshops/${code}/deal`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        setStatusMsg(data.error || "Dealer shuffle failed");
        return;
      }
      setWorkshop(data.workshop);
      setStatusMsg(
        `Shuffled in ${data.attempts} attempt(s). All envelopes sealed!`
      );
    } finally {
      setBusy(false);
    }
  };

  const triggerDropout = async () => {
    if (!identity) return;
    setBusy(true);
    setStatusMsg(null);
    try {
      const res = await fetch(`/api/workshops/${code}/dropout`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ elfId: identity.elfId }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatusMsg(data.error || "Could not request Chimney Collapse");
        return;
      }
      setWorkshop(data);
      setStatusMsg(
        "Chimney Collapse opened (30s Cancel Window). Choose Fresh Season or Cancel."
      );
    } finally {
      setBusy(false);
    }
  };

  const cancelDropout = async () => {
    setBusy(true);
    try {
      const res = await fetch(`/api/workshops/${code}/dropout/cancel`, {
        method: "POST",
      });
      if (res.ok) {
        setWorkshop(await res.json());
        setStatusMsg("Chimney Collapse cancelled.");
      }
    } finally {
      setBusy(false);
    }
  };

  const startFreshSeason = async () => {
    setBusy(true);
    try {
      const res = await fetch(`/api/workshops/${code}/season/fresh`, {
        method: "POST",
      });
      const data = await res.json();
      if (res.ok) {
        setWorkshop(data.workshop);
        setStatusMsg(
          `DEAD SEASON ${data.deadEpoch}. Season ${data.newEpoch} started (Simulated 30s time-lock).`
        );
      }
    } finally {
      setBusy(false);
    }
  };

  const triggerRevealDay = async () => {
    setBusy(true);
    try {
      const res = await fetch(`/api/workshops/${code}/reveal-day`, {
        method: "POST",
      });
      if (res.ok) {
        setWorkshop(await res.json());
        setStatusMsg(
          "Reveal Day is open! Check The Ledger for the full replay audit."
        );
      }
    } finally {
      setBusy(false);
    }
  };

  if (!workshop) {
    return (
      <main className="mx-auto flex min-h-screen max-w-3xl items-center justify-center px-6 text-frost">
        Loading Workshop {code}...
      </main>
    );
  }

  return (
    <main className="mx-auto min-h-screen max-w-5xl px-6 py-16">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-parchment/10 pb-6">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.25em] text-brass">
            Workshop {workshop.code} · Season {workshop.currentEpoch}
          </p>
          <h1 className="mt-2 font-display text-4xl text-parchment">
            {workshop.name}
          </h1>
          <p className="mt-1 font-mono text-xs text-frost">
            Budget {workshop.giftBudget} · Gift Day {workshop.giftDate} · Status{" "}
            <span className="text-pine">{workshop.status}</span>
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link
            href={`/w/${code}/me`}
            className="flex items-center gap-2 rounded-full border border-parchment/20 bg-ink px-4 py-2 text-xs text-parchment hover:border-brass"
          >
            <Mail className="h-3.5 w-3.5 text-brass" /> My Envelope
          </Link>
          <Link
            href={`/w/${code}/ledger`}
            className="flex items-center gap-2 rounded-full border border-parchment/20 bg-ink px-4 py-2 text-xs text-parchment hover:border-pine"
          >
            <BookOpen className="h-3.5 w-3.5 text-pine" /> The Ledger
          </Link>
        </div>
      </div>

      {statusMsg && (
        <div className="mt-6 rounded-xl border border-brass/35 bg-brass/10 px-4 py-3 font-mono text-xs text-brass">
          {statusMsg}
        </div>
      )}

      <div className="mt-8 grid gap-8 lg:grid-cols-2">
        {/* Left: Join or Identity */}
        <section className="card-ink p-7">
          {!identity ? (
            <form onSubmit={joinWorkshop} className="space-y-5">
              <div className="flex items-center gap-2 text-brass">
                <KeyRound className="h-5 w-5" />
                <h2 className="font-display text-2xl text-parchment">
                  Forge your Elf Key
                </h2>
              </div>
              <p className="text-sm text-frost">
                Your X25519 + Ed25519 secret keys and Snow Globe entropy are
                generated locally in your browser and never sent to the server.
              </p>
              <input
                type="text"
                required
                placeholder="Your Elf name"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full rounded-lg border border-parchment/15 bg-night px-4 py-3 text-parchment outline-none focus:border-brass"
              />
              <SnowGlobeShake
                onEntropyReady={(entropyHex, commitHex) =>
                  setShakenEntropy({ entropyHex, commitHex })
                }
              />
              <button
                type="submit"
                disabled={busy || workshop.status !== "LOBBY"}
                className="wax-shadow w-full rounded-full bg-crimson py-3 text-sm font-medium text-parchment transition hover:bg-crimson-hover disabled:opacity-50"
              >
                {busy ? "Forging key & shaking globe..." : "Join Workshop"}
              </button>
            </form>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-2xl text-parchment">
                  {identity.displayName}
                </h2>
                <button
                  type="button"
                  onClick={() => downloadKeyCard(identity)}
                  className="flex items-center gap-1.5 rounded-lg border border-parchment/20 px-3 py-1.5 font-mono text-[11px] text-brass hover:border-brass"
                >
                  <Download className="h-3.5 w-3.5" /> Export Key Card
                </button>
              </div>
              <p className="font-mono text-[11px] text-frost">
                box_pk: {identity.boxPublicKey.slice(0, 20)}...
              </p>
              <p className="font-mono text-[11px] text-frost">
                entropy_commit: {identity.entropyCommit.slice(0, 20)}...
              </p>
              {workshop.status === "SEEDING" && (
                <button
                  type="button"
                  onClick={revealEntropy}
                  disabled={busy}
                  className="flex w-full items-center justify-center gap-2 rounded-full border border-brass/50 bg-brass/10 py-2.5 text-sm text-brass hover:bg-brass/20"
                >
                  <Sparkles className="h-4 w-4" /> Reveal Snow Globe Entropy
                </button>
              )}
            </div>
          )}
        </section>

        {/* Right: Participants & Head Elf Controls */}
        <section className="card-ink p-7">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl text-parchment">
              Round Table ({workshop.elves.length})
            </h2>
            <span className="font-mono text-[11px] uppercase tracking-widest text-frost">
              {workshop.status}
            </span>
          </div>

          <ul className="mt-5 space-y-2.5">
            {workshop.elves.length === 0 && (
              <li className="text-sm text-frost/70">
                No Elves seated yet. Forge your key to take the first chair.
              </li>
            )}
            {workshop.elves.map((elf) => (
              <li
                key={elf.id}
                className="flex items-center justify-between rounded-lg border border-parchment/10 bg-night/70 px-4 py-2.5 text-sm"
              >
                <span className="text-parchment">{elf.displayName}</span>
                <span className="font-mono text-[11px] text-frost">
                  {elf.xp} XP ·{" "}
                  {elf.entropyRevealed ? (
                    <span className="text-pine">revealed</span>
                  ) : (
                    <span>committed</span>
                  )}
                </span>
              </li>
            ))}
          </ul>

          <div className="mt-6 flex flex-wrap gap-3 border-t border-parchment/10 pt-5">
            {workshop.status === "LOBBY" && (
              <button
                type="button"
                onClick={lockDoors}
                disabled={busy || workshop.elves.length < 2}
                className="flex items-center gap-2 rounded-full bg-brass px-5 py-2.5 text-xs font-semibold text-night disabled:opacity-40"
              >
                <Lock className="h-3.5 w-3.5" /> Lock the Doors
              </button>
            )}
            {workshop.status === "SEEDING" && (
              <button
                type="button"
                onClick={runDealer}
                disabled={busy}
                className="wax-shadow flex items-center gap-2 rounded-full bg-crimson px-5 py-2.5 text-xs font-medium text-parchment disabled:opacity-40"
              >
                <Shuffle className="h-3.5 w-3.5" /> Run Dealer Shuffle
              </button>
            )}
            {workshop.status === "SEALED" && (
              <>
                <button
                  type="button"
                  onClick={triggerRevealDay}
                  disabled={busy}
                  className="flex items-center gap-2 rounded-full bg-pine px-5 py-2.5 text-xs font-semibold text-night disabled:opacity-40"
                >
                  <Sparkles className="h-3.5 w-3.5" /> Reveal Day
                </button>
                {identity && (
                  <button
                    type="button"
                    onClick={triggerDropout}
                    disabled={busy}
                    className="flex items-center gap-2 rounded-full border border-crimson/50 bg-crimson/10 px-5 py-2.5 text-xs font-medium text-crimson hover:bg-crimson/20 disabled:opacity-40"
                  >
                    <Flame className="h-3.5 w-3.5" /> Chimney Collapse
                  </button>
                )}
              </>
            )}
            {workshop.status === "DROPOUT_PENDING" && (
              <>
                <button
                  type="button"
                  onClick={startFreshSeason}
                  disabled={busy}
                  className="wax-shadow flex items-center gap-2 rounded-full bg-crimson px-5 py-2.5 text-xs font-medium text-parchment"
                >
                  <Flame className="h-3.5 w-3.5" /> Start Fresh Season
                </button>
                <button
                  type="button"
                  onClick={cancelDropout}
                  disabled={busy}
                  className="rounded-full border border-parchment/20 px-5 py-2.5 text-xs text-parchment hover:border-brass"
                >
                  Cancel Collapse
                </button>
              </>
            )}
          </div>
        </section>
      </div>

      <div className="mt-8">
        <SleighRun />
      </div>
    </main>
  );
}
