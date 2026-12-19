"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  commitBid,
  commitEntropy,
  generateBoxKeypair,
  generateSignKeypair,
  randomHex,
} from "@santa/core";
import {
  downloadKeyCard,
  importKeyCard,
  loadElfIdentity,
  readRoomKeyFromHash,
  saveElfIdentity,
  signedFetch,
  type ElfIdentity,
} from "@/lib/keystore";
import { SleighRun } from "@/components/game/SleighRun";
import { SnowGlobeShake } from "@/components/game/SnowGlobeShake";
import { BadgeShowcase } from "@/components/game/BadgeShowcase";
import { burstFestiveConfetti, playSleighChime } from "@/lib/festiveFx";
import {
  KeyRound,
  Lock,
  Shuffle,
  Download,
  Upload,
  Sparkles,
  BookOpen,
  Mail,
  Flame,
  Ban,
  Gavel,
  Calendar,
} from "lucide-react";

interface PublicWorkshop {
  code: string;
  name: string;
  status: string;
  giftBudget: string;
  giftDate: string;
  currentEpoch: number;
  headElfId: string | null;
  dropoutCancelUntil: string | null;
  saltCommitment: string;
  forbiddenEdges: Array<{ from: string; to: string }>;
  auction: {
    id: string;
    status: string;
    winnerElfId: string | null;
    bidCount: number;
    revealedBids: Array<{ elfId: string; amount: number | null }>;
  } | null;
  elves: Array<{
    id: string;
    displayName: string;
    entropyRevealed: boolean;
    status: string;
    xp: number;
    heroPoints: number;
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
  const [bidAmount, setBidAmount] = useState(25);
  const [bidNonce, setBidNonce] = useState<string | null>(null);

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
    void fetchWorkshop();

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

  const hashSuffix = roomKey ? `#k=${roomKey}` : "";
  const isHeadElf = Boolean(identity && workshop?.headElfId === identity.elfId);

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

  const handleImportKeyCard = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const imported = importKeyCard(text, code);
      setIdentity(imported);
      if (imported.roomKeyHex && !roomKey) setRoomKey(imported.roomKeyHex);
      setStatusMsg(`Key Card imported for ${imported.displayName}.`);
    } catch (err) {
      setStatusMsg(
        err instanceof Error ? err.message : "Could not import Key Card."
      );
    }
  };

  const toggleForbiddenPair = async (fromId: string, toId: string) => {
    if (!identity || !workshop || !isHeadElf) return;
    const exists = workshop.forbiddenEdges.some(
      (e) => e.from === fromId && e.to === toId
    );
    const nextEdges = exists
      ? workshop.forbiddenEdges.filter(
          (e) => !(e.from === fromId && e.to === toId)
        )
      : [...workshop.forbiddenEdges, { from: fromId, to: toId }];

    const res = await signedFetch(
      `/api/workshops/${code}/constraints`,
      identity,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ edges: nextEdges }),
      }
    );
    const data = await res.json();
    if (res.ok) {
      setWorkshop(data.workshop);
      if (!data.feasibility.feasible) {
        setStatusMsg(
          "Warning: current forbidden pairs make the draw impossible. Remove a constraint before locking."
        );
      } else {
        setStatusMsg("Forbidden pairs updated.");
      }
    } else {
      setStatusMsg(data.error || "Could not update constraints.");
    }
  };

  const lockDoors = async () => {
    if (!identity) return;
    setBusy(true);
    setStatusMsg(null);
    try {
      const res = await signedFetch(`/api/workshops/${code}/lock`, identity, {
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
    if (!identity) return;
    setBusy(true);
    setStatusMsg(null);
    try {
      const res = await signedFetch(`/api/workshops/${code}/deal`, identity, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        setStatusMsg(data.error || "Dealer shuffle failed");
        return;
      }
      setWorkshop(data.workshop);
      burstFestiveConfetti();
      playSleighChime();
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
      const res = await signedFetch(`/api/workshops/${code}/dropout`, identity, {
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
        "Chimney Collapse opened (30s Cancel Window). Choose Fresh Season, Rescue Auction, or Cancel."
      );
    } finally {
      setBusy(false);
    }
  };

  const cancelDropout = async () => {
    if (!identity) return;
    setBusy(true);
    try {
      const res = await signedFetch(
        `/api/workshops/${code}/dropout/cancel`,
        identity,
        { method: "POST" }
      );
      if (res.ok) {
        setWorkshop(await res.json());
        setStatusMsg("Chimney Collapse cancelled.");
      }
    } finally {
      setBusy(false);
    }
  };

  const startFreshSeason = async () => {
    if (!identity) return;
    setBusy(true);
    try {
      const res = await signedFetch(
        `/api/workshops/${code}/season/fresh`,
        identity,
        { method: "POST" }
      );
      const data = await res.json();
      if (res.ok) {
        setWorkshop(data.workshop);
        setStatusMsg(
          `DEAD SEASON ${data.deadEpoch}. Season ${data.newEpoch} started (Simulated 30s time-lock).`
        );
      } else {
        setStatusMsg(data.error || "Cancel window still active.");
      }
    } finally {
      setBusy(false);
    }
  };

  const placeSealedBid = async () => {
    if (!identity) return;
    setBusy(true);
    try {
      const nonce = randomHex(12);
      const bidCommit = commitBid(bidAmount, nonce);
      const res = await signedFetch(
        `/api/workshops/${code}/auction/bid`,
        identity,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ elfId: identity.elfId, bidCommit }),
        }
      );
      if (res.ok) {
        setBidNonce(nonce);
        setWorkshop(await res.json());
        setStatusMsg(`Sealed bid committed (${bidAmount} Hero Points).`);
      } else {
        const err = await res.json();
        setStatusMsg(err.error || "Bid failed.");
      }
    } finally {
      setBusy(false);
    }
  };

  const revealSealedBid = async () => {
    if (!identity || !bidNonce) return;
    setBusy(true);
    try {
      const res = await signedFetch(
        `/api/workshops/${code}/auction/reveal`,
        identity,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            elfId: identity.elfId,
            amount: bidAmount,
            nonce: bidNonce,
          }),
        }
      );
      if (res.ok) {
        setWorkshop(await res.json());
        setStatusMsg(`Bid revealed: ${bidAmount} Hero Points.`);
      }
    } finally {
      setBusy(false);
    }
  };

  const closeRescueAuction = async () => {
    if (!identity) return;
    setBusy(true);
    try {
      const res = await signedFetch(
        `/api/workshops/${code}/auction/close`,
        identity,
        { method: "POST" }
      );
      const data = await res.json();
      if (res.ok) {
        setWorkshop(data.workshop);
        setStatusMsg(
          `Rescue Auction settled! Winner receives the reassigned envelope (+150 XP) and must confirm on My Envelope.`
        );
      } else {
        setStatusMsg(data.error || "Could not close auction.");
      }
    } finally {
      setBusy(false);
    }
  };

  const triggerRevealDay = async () => {
    if (!identity) return;
    setBusy(true);
    try {
      const res = await signedFetch(
        `/api/workshops/${code}/reveal-day`,
        identity,
        { method: "POST" }
      );
      if (res.ok) {
        setWorkshop(await res.json());
        burstFestiveConfetti();
        playSleighChime();
        setStatusMsg(
          "Reveal Day is open! Check The Ledger for the full replay audit."
        );
      } else {
        const err = await res.json();
        setStatusMsg(err.error || "Only the Head Elf can trigger Reveal Day.");
      }
    } finally {
      setBusy(false);
    }
  };

  const downloadIcs = () => {
    if (!workshop) return;
    const d = workshop.giftDate.replace(/-/g, "");
    const ics = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "BEGIN:VEVENT",
      `SUMMARY:${workshop.name} — Secret Santa Gift Day`,
      `DTSTART;VALUE=DATE:${d}`,
      `DTEND;VALUE=DATE:${d}`,
      `DESCRIPTION:Workshop ${workshop.code} · Budget ${workshop.giftBudget}`,
      "END:VEVENT",
      "END:VCALENDAR",
    ].join("\r\n");
    const blob = new Blob([ics], { type: "text/calendar" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `gift-day-${workshop.code}.ics`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!workshop) {
    return (
      <main className="mx-auto flex min-h-screen max-w-3xl items-center justify-center px-6 text-frost">
        Loading Workshop {code}...
      </main>
    );
  }

  const activeElves = workshop.elves.filter((e) => e.status === "ACTIVE");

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
          <button
            type="button"
            onClick={downloadIcs}
            className="flex items-center gap-1.5 rounded-full border border-parchment/20 bg-ink px-4 py-2 text-xs text-frost hover:border-brass"
          >
            <Calendar className="h-3.5 w-3.5 text-brass" /> .ics
          </button>
          <Link
            href={`/w/${code}/me${hashSuffix}`}
            className="flex items-center gap-2 rounded-full border border-parchment/20 bg-ink px-4 py-2 text-xs text-parchment hover:border-brass"
          >
            <Mail className="h-3.5 w-3.5 text-brass" /> My Envelope
          </Link>
          <Link
            href={`/w/${code}/ledger${hashSuffix}`}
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
            <div className="space-y-6">
              <form onSubmit={joinWorkshop} className="space-y-5">
                <div className="flex items-center gap-2 text-brass">
                  <KeyRound className="h-5 w-5" />
                  <h2 className="font-display text-2xl text-parchment">
                    Forge your Elf Key
                  </h2>
                </div>
                <p className="text-sm text-frost">
                  Your X25519 + Ed25519 secret keys and Snow Globe entropy are
                  generated locally in your browser and never sent to the
                  server.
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

              <div className="border-t border-parchment/10 pt-4">
                <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-parchment/20 px-4 py-2.5 font-mono text-xs text-frost hover:border-brass hover:text-brass">
                  <Upload className="h-3.5 w-3.5" /> Import Key Card (.json)
                  <input
                    type="file"
                    accept=".json,application/json"
                    onChange={handleImportKeyCard}
                    className="hidden"
                  />
                </label>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-2xl text-parchment">
                  {identity.displayName}{" "}
                  {isHeadElf && (
                    <span className="ml-1 rounded border border-brass/40 px-2 py-0.5 font-mono text-[10px] uppercase text-brass">
                      Head Elf
                    </span>
                  )}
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
              Round Table ({activeElves.length})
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
                <span className="text-parchment">
                  {elf.displayName}{" "}
                  {elf.status === "DROPPED" && (
                    <span className="font-mono text-[10px] text-crimson">
                      (DROPPED)
                    </span>
                  )}
                </span>
                <span className="font-mono text-[11px] text-frost">
                  {elf.xp} XP · {elf.heroPoints} HP ·{" "}
                  {elf.entropyRevealed ? (
                    <span className="text-pine">revealed</span>
                  ) : (
                    <span>committed</span>
                  )}
                </span>
              </li>
            ))}
          </ul>

          {/* Pre-lock Forbidden Pairs Editor */}
          {workshop.status === "LOBBY" && activeElves.length >= 2 && (
            <div className="mt-6 border-t border-parchment/10 pt-5">
              <p className="flex items-center gap-1.5 font-mono text-xs uppercase tracking-widest text-brass">
                <Ban className="h-3.5 w-3.5" /> Forbidden Pairs (Off-Limits)
              </p>
              <p className="mt-1 text-xs text-frost">
                {isHeadElf
                  ? "Click any pair to forbid A from gifting to B before locking doors."
                  : "Head Elf configures off-limits pairs before locking doors."}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {activeElves.flatMap((from) =>
                  activeElves
                    .filter((to) => to.id !== from.id)
                    .map((to) => {
                      const active = workshop.forbiddenEdges.some(
                        (e) => e.from === from.id && e.to === to.id
                      );
                      return (
                        <button
                          key={`${from.id}-${to.id}`}
                          type="button"
                          disabled={!isHeadElf}
                          onClick={() => void toggleForbiddenPair(from.id, to.id)}
                          className={`rounded-full border px-3 py-1 font-mono text-[11px] transition ${
                            active
                              ? "border-crimson bg-crimson/20 text-crimson"
                              : "border-parchment/15 bg-night text-frost hover:border-brass/40"
                          }`}
                        >
                          {from.displayName} ↛ {to.displayName}
                        </button>
                      );
                    })
                )}
              </div>
            </div>
          )}

          <div className="mt-6 flex flex-wrap gap-3 border-t border-parchment/10 pt-5">
            {workshop.status === "LOBBY" && isHeadElf && (
              <button
                type="button"
                onClick={lockDoors}
                disabled={busy || activeElves.length < 2}
                className="flex items-center gap-2 rounded-full bg-brass px-5 py-2.5 text-xs font-semibold text-night disabled:opacity-40"
              >
                <Lock className="h-3.5 w-3.5" /> Lock the Doors
              </button>
            )}
            {workshop.status === "SEEDING" && isHeadElf && (
              <button
                type="button"
                onClick={runDealer}
                disabled={busy}
                className="wax-shadow flex items-center gap-2 rounded-full bg-crimson px-5 py-2.5 text-xs font-medium text-parchment disabled:opacity-40"
              >
                <Shuffle className="h-3.5 w-3.5" /> Run Dealer Shuffle
              </button>
            )}
            {(workshop.status === "SEALED" ||
              workshop.status === "CONFIRMING") && (
              <>
                {workshop.status === "SEALED" && isHeadElf && (
                  <button
                    type="button"
                    onClick={triggerRevealDay}
                    disabled={busy}
                    className="flex items-center gap-2 rounded-full bg-pine px-5 py-2.5 text-xs font-semibold text-night disabled:opacity-40"
                  >
                    <Sparkles className="h-3.5 w-3.5" /> Reveal Day
                  </button>
                )}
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
              <div className="w-full space-y-3">
                <p className="font-mono text-[11px] text-frost">
                  Cancel window ends:{" "}
                  {workshop.dropoutCancelUntil
                    ? new Date(workshop.dropoutCancelUntil).toLocaleTimeString()
                    : "now"}
                </p>
                <div className="flex flex-wrap gap-2">
                  {isHeadElf && (
                    <button
                      type="button"
                      onClick={startFreshSeason}
                      disabled={busy}
                      className="wax-shadow flex items-center gap-2 rounded-full bg-crimson px-5 py-2.5 text-xs font-medium text-parchment"
                    >
                      <Flame className="h-3.5 w-3.5" /> Fresh Season
                    </button>
                  )}
                  {identity && (
                    <button
                      type="button"
                      onClick={placeSealedBid}
                      disabled={busy}
                      className="flex items-center gap-2 rounded-full border border-brass/50 bg-brass/10 px-4 py-2.5 text-xs text-brass hover:bg-brass/20"
                    >
                      <Gavel className="h-3.5 w-3.5" /> Open Rescue Auction
                    </button>
                  )}
                  {identity && (
                    <button
                      type="button"
                      onClick={cancelDropout}
                      disabled={busy}
                      className="rounded-full border border-parchment/20 px-4 py-2.5 text-xs text-parchment hover:border-brass"
                    >
                      Cancel Collapse
                    </button>
                  )}
                </div>
              </div>
            )}

            {workshop.status === "AUCTION_OPEN" && identity && (
              <div className="w-full space-y-3">
                <p className="font-mono text-xs text-brass">
                  Rescue Auction Open · Quick Patch trade-off: faster, but
                  freed Santa learns their old recipient left.
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={bidAmount}
                    onChange={(e) => setBidAmount(Number(e.target.value))}
                    className="w-20 rounded border border-parchment/20 bg-night px-2.5 py-1.5 font-mono text-xs text-parchment"
                  />
                  <button
                    type="button"
                    onClick={placeSealedBid}
                    disabled={busy}
                    className="rounded-full border border-brass/50 bg-brass/10 px-4 py-2 text-xs text-brass"
                  >
                    Commit Bid
                  </button>
                  {bidNonce && (
                    <button
                      type="button"
                      onClick={revealSealedBid}
                      disabled={busy}
                      className="rounded-full border border-pine/50 bg-pine/10 px-4 py-2 text-xs text-pine"
                    >
                      Reveal Bid
                    </button>
                  )}
                  {isHeadElf && (
                    <button
                      type="button"
                      onClick={closeRescueAuction}
                      disabled={busy}
                      className="wax-shadow rounded-full bg-crimson px-4 py-2 text-xs font-medium text-parchment"
                    >
                      Settle Auction
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </section>
      </div>

      <div className="mt-8 space-y-6">
        {identity && (() => {
          const me = workshop.elves.find((e) => e.id === identity.elfId);
          if (!me) return null;
          return (
            <BadgeShowcase
              xp={me.xp}
              heroPoints={me.heroPoints}
              entropyRevealed={me.entropyRevealed}
              workshopStatus={workshop.status}
              epoch={workshop.currentEpoch}
              isAuctionWinner={workshop.auction?.winnerElfId === identity.elfId}
            />
          );
        })()}
        <SleighRun />
      </div>
    </main>
  );
}
