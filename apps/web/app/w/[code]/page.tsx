"use client";

import { useCallback, useEffect, useRef, useState } from "react";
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
  computeElfRank,
  downloadKeyCard,
  loadElfIdentity,
  parseKeyCardJson,
  readRoomKeyFromHash,
  saveElfIdentity,
  type ElfIdentity,
} from "@/lib/keystore";
import { soundEngine } from "@/lib/sound";
import { SleighRun } from "@/components/game/SleighRun";
import { SnowGlobeShake } from "@/components/game/SnowGlobeShake";
import {
  Ban,
  BookOpen,
  CalendarPlus,
  Check,
  Clock,
  Download,
  Flame,
  Gavel,
  Gift,
  KeyRound,
  Lock,
  Mail,
  Plus,
  Shuffle,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";

interface PublicWorkshop {
  code: string;
  name: string;
  status: string;
  giftBudget: string;
  giftDate: string;
  currentEpoch: number;
  saltCommitment: string;
  headElfId: string | null;
  pendingDropoutElfId: string | null;
  dropoutCancelUntil: string | null;
  forbiddenEdges: Array<{ from: string; to: string }>;
  currentSeason: {
    number: number;
    status: string;
    permutationCommitment: string | null;
    attempts: number | null;
    revealUnlockAt: string | null;
    envelopeCount: number;
    confirmationCount: number;
  } | null;
  auction: {
    id: string;
    seasonNumber: number;
    status: string;
    winnerElfId: string | null;
    bidCount: number;
    revealedBids: Array<{ elfId: string; amount: number | null }>;
  } | null;
  elves: Array<{
    id: string;
    displayName: string;
    avatar: string;
    entropyRevealed: boolean;
    status: "ACTIVE" | "ABSENT" | "DROPPED";
    xp: number;
    heroPoints: number;
    rank: string;
  }>;
}

interface WishlistEntry {
  title: string;
  price?: string;
  url?: string;
  note?: string;
}

const AVATARS = [
  { id: "elf-brass", label: "Brass" },
  { id: "elf-pine", label: "Pine" },
  { id: "elf-crimson", label: "Crimson" },
  { id: "elf-frost", label: "Frost" },
];

export default function WorkshopLobbyPage() {
  const params = useParams<{ code: string }>();
  const code = (params?.code ?? "").toUpperCase();

  const [workshop, setWorkshop] = useState<PublicWorkshop | null>(null);
  const [identity, setIdentity] = useState<ElfIdentity | null>(null);
  const [displayName, setDisplayName] = useState("");
  const [avatar, setAvatar] = useState("elf-brass");
  const [roomKey, setRoomKey] = useState("");
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [shakenEntropy, setShakenEntropy] = useState<{
    entropyHex: string;
    commitHex: string;
  } | null>(null);

  // Off-limits constraint picker
  const [excludeFrom, setExcludeFrom] = useState("");
  const [excludeTo, setExcludeTo] = useState("");

  // Wishlist state
  const [wishlist, setWishlist] = useState<WishlistEntry[]>([]);
  const [wishTitle, setWishTitle] = useState("");
  const [wishPrice, setWishPrice] = useState("");
  const [wishUrl, setWishUrl] = useState("");
  const [wishNote, setWishNote] = useState("");

  // Rescue Auction sealed bid state
  const [bidAmount, setBidAmount] = useState("25");
  const [savedBid, setSavedBid] = useState<{
    amount: number;
    nonce: string;
  } | null>(null);

  // Countdown tick
  const [nowMs, setNowMs] = useState(() => Date.now());
  const fileInputRef = useRef<HTMLInputElement | null>(null);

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
        // ignore
      }
    };
    return () => es.close();
  }, [code, fetchWorkshop]);

  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!identity || !code) return;
    fetch(`/api/workshops/${code}/wishlist?elfId=${identity.elfId}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.items) setWishlist(data.items);
      })
      .catch(() => {});
  }, [code, identity]);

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
          avatar,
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
      soundEngine.play("chime");
      setStatusMsg(
        "Elf Key forged & Snow Globe committed locally (+45 XP). Export your Key Card as backup!"
      );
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
      const recovered = parseKeyCardJson(text, code);
      if (!recovered.roomKeyHex && roomKey) {
        recovered.roomKeyHex = roomKey;
      }
      saveElfIdentity(recovered);
      setIdentity(recovered);
      if (recovered.roomKeyHex) setRoomKey(recovered.roomKeyHex);
      soundEngine.play("chime");
      setStatusMsg(`Key Card imported for ${recovered.displayName}.`);
    } catch (err) {
      setStatusMsg(
        err instanceof Error ? err.message : "Could not read Key Card JSON."
      );
    }
  };

  const toggleConstraint = async (
    fromElfId: string,
    toElfId: string,
    action: "add" | "remove"
  ) => {
    setBusy(true);
    setStatusMsg(null);
    try {
      const res = await fetch(`/api/workshops/${code}/constraints`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fromElfId, toElfId, action, mutual: true }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatusMsg(data.error || "Could not update off-limits pair.");
        return;
      }
      setWorkshop(data);
      soundEngine.play("click");
      setStatusMsg(
        action === "add"
          ? "Off-limits pair added (both directions blocked)."
          : "Off-limits pair removed."
      );
    } finally {
      setBusy(false);
    }
  };

  const saveWishlistItems = async (nextItems: WishlistEntry[]) => {
    if (!identity) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/workshops/${code}/wishlist`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ elfId: identity.elfId, items: nextItems }),
      });
      const data = await res.json();
      if (res.ok) {
        setWishlist(data.items);
        await fetchWorkshop();
        soundEngine.play("chime");
        setStatusMsg(
          nextItems.length >= 3
            ? "Private wishlist saved (+30 XP bonus unlocked!)."
            : "Private wishlist updated for your Secret Santa."
        );
      } else {
        setStatusMsg(data.error || "Could not save wishlist.");
      }
    } finally {
      setBusy(false);
    }
  };

  const addWishlistItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!wishTitle.trim()) return;
    const next = [
      ...wishlist,
      {
        title: wishTitle.trim(),
        price: wishPrice.trim() || undefined,
        url: wishUrl.trim() || undefined,
        note: wishNote.trim() || undefined,
      },
    ];
    setWishTitle("");
    setWishPrice("");
    setWishUrl("");
    setWishNote("");
    await saveWishlistItems(next);
  };

  const lockDoors = async () => {
    setBusy(true);
    setStatusMsg(null);
    try {
      const res = await fetch(`/api/workshops/${code}/lock`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setStatusMsg(data.error || "Could not lock doors");
        return;
      }
      setWorkshop(data);
      soundEngine.play("stamp");
      setStatusMsg(
        "Doors locked! Participants & off-limits constraints committed."
      );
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
      soundEngine.play("chime");
      setStatusMsg("Snow Globe entropy revealed and verified against commitment.");
    } finally {
      setBusy(false);
    }
  };

  const runDealer = async () => {
    setBusy(true);
    setStatusMsg(null);
    try {
      const res = await fetch(`/api/workshops/${code}/deal`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setStatusMsg(data.error || "Dealer shuffle failed");
        return;
      }
      setWorkshop(data.workshop);
      soundEngine.play("reveal");
      setStatusMsg(
        `Dealer shuffled in ${data.attempts} attempt(s). All envelopes sealed with X25519!`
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
      soundEngine.play("stamp");
      setStatusMsg(
        "Chimney Collapse opened (30s Cancel Window). Choose Fresh Season, Rescue Auction, or Cancel."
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
        soundEngine.play("chime");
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
        soundEngine.play("stamp");
        setStatusMsg(
          `DEAD SEASON ${data.deadEpoch}. Season ${data.newEpoch} started (Simulated 30s time-lock).`
        );
      } else {
        setStatusMsg(data.error || "Could not start Fresh Season");
      }
    } finally {
      setBusy(false);
    }
  };

  const placeSealedBid = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!identity) return;
    const amount = Number.parseInt(bidAmount, 10);
    if (!Number.isFinite(amount) || amount < 0) return;
    setBusy(true);
    try {
      const nonce = randomHex(12);
      const bidCommit = commitBid(amount, nonce);
      const res = await fetch(`/api/workshops/${code}/auction/bid`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ elfId: identity.elfId, bidCommit }),
      });
      const data = await res.json();
      if (res.ok) {
        setSavedBid({ amount, nonce });
        setWorkshop(data);
        soundEngine.play("stamp");
        setStatusMsg(`Sealed bid committed (${amount} Hero Points). Reveal it to settle.`);
      } else {
        setStatusMsg(data.error || "Could not submit bid");
      }
    } finally {
      setBusy(false);
    }
  };

  const revealSealedBid = async () => {
    if (!identity || !savedBid) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/workshops/${code}/auction/reveal`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          elfId: identity.elfId,
          amount: savedBid.amount,
          nonce: savedBid.nonce,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setWorkshop(data);
        soundEngine.play("chime");
        setStatusMsg("Bid revealed on the Auction Ledger.");
      } else {
        setStatusMsg(data.error || "Could not reveal bid");
      }
    } finally {
      setBusy(false);
    }
  };

  const settleAuction = async () => {
    setBusy(true);
    try {
      const res = await fetch(`/api/workshops/${code}/auction/close`, {
        method: "POST",
      });
      const data = await res.json();
      if (res.ok) {
        setWorkshop(data.workshop);
        soundEngine.play("reveal");
        setStatusMsg(
          `Rescue Auction settled! Winner re-sealed for the orphan (+150 XP).`
        );
      } else {
        setStatusMsg(data.error || "Could not settle auction");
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
        soundEngine.play("reveal");
        setStatusMsg(
          "Reveal Day is open! Check The Ledger for the full replay audit."
        );
      }
    } finally {
      setBusy(false);
    }
  };

  const downloadIcs = () => {
    if (!workshop) return;
    const dt = workshop.giftDate.replace(/-/g, "");
    const ics = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Secret Santa Sorted//Operation North Pole//EN",
      "BEGIN:VEVENT",
      `UID:${workshop.code}@secretsantasorted`,
      `DTSTART;VALUE=DATE:${dt}`,
      `SUMMARY:${workshop.name} — Gift Exchange (${workshop.giftBudget})`,
      `DESCRIPTION:Workshop ${workshop.code} Gift Day!`,
      "END:VEVENT",
      "END:VCALENDAR",
    ].join("\r\n");
    const blob = new Blob([ics], { type: "text/calendar" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${workshop.code}-gift-day.ics`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!workshop) {
    return (
      <main className="mx-auto flex min-h-screen max-w-3xl items-center justify-center px-6 pt-24 text-sage">
        Loading Workshop {code}...
      </main>
    );
  }

  const activeElves = workshop.elves.filter((e) => e.status === "ACTIVE");
  const meElf = identity
    ? workshop.elves.find((e) => e.id === identity.elfId) ?? null
    : null;
  const nameById = new Map(workshop.elves.map((e) => [e.id, e.displayName]));

  // Deduplicate mutual forbidden pairs for clean display
  const uniqueForbiddenPairs: Array<{ a: string; b: string }> = [];
  const seenPairs = new Set<string>();
  for (const edge of workshop.forbiddenEdges) {
    const key = [edge.from, edge.to].sort().join("|");
    if (!seenPairs.has(key)) {
      seenPairs.add(key);
      uniqueForbiddenPairs.push({ a: edge.from, b: edge.to });
    }
  }

  const giftDaysLeft = Math.max(
    0,
    Math.ceil(
      (new Date(`${workshop.giftDate}T23:59:59`).getTime() - nowMs) /
        86_400_000
    )
  );
  const cancelSecsLeft = workshop.dropoutCancelUntil
    ? Math.max(
        0,
        Math.ceil(
          (new Date(workshop.dropoutCancelUntil).getTime() - nowMs) / 1000
        )
      )
    : 0;
  const timelockSecsLeft = workshop.currentSeason?.revealUnlockAt
    ? Math.max(
        0,
        Math.ceil(
          (new Date(workshop.currentSeason.revealUnlockAt).getTime() - nowMs) /
            1000
        )
      )
    : 0;

  // Quests progress
  const confirmedCount = workshop.currentSeason?.confirmationCount ?? 0;
  const allConfirmed =
    activeElves.length >= 2 && confirmedCount >= activeElves.length;

  return (
    <main className="mx-auto min-h-screen max-w-6xl px-6 pt-28 pb-20">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-champagne/25 pb-6">
        <div>
          <div className="flex flex-wrap items-center gap-2 font-mono text-xs uppercase tracking-[0.22em] text-champagne">
            <span>Workshop {workshop.code}</span>
            <span>·</span>
            <span>Season {workshop.currentEpoch}</span>
            <span className="rounded-full border border-champagne/40 bg-pine-deep px-2.5 py-0.5 text-[10px] text-cream">
              {workshop.status}
            </span>
          </div>
          <h1 className="mt-2 font-serif-editorial text-4xl font-semibold text-cream">
            {workshop.name}
          </h1>
          <p className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-xs text-sage">
            <span>Budget {workshop.giftBudget}</span>
            <span>·</span>
            <span>
              Gift Day {workshop.giftDate} ({giftDaysLeft}d left)
            </span>
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={downloadIcs}
            className="flex items-center gap-1.5 rounded-full border border-champagne/35 bg-pine-deep/80 px-4 py-2 text-xs font-medium text-cream hover:border-champagne"
          >
            <CalendarPlus className="h-3.5 w-3.5 text-champagne" /> .ics
          </button>
          <Link
            href={`/w/${code}/me`}
            className="wax-shadow flex items-center gap-2 rounded-full bg-xmas-red px-4 py-2 text-xs font-semibold text-cream hover:bg-burgundy"
          >
            <Mail className="h-3.5 w-3.5 text-champagne" /> My Envelope
          </Link>
          <Link
            href={`/w/${code}/ledger`}
            className="flex items-center gap-2 rounded-full border border-champagne/45 bg-pine-deep/85 px-4 py-2 text-xs font-semibold text-champagne hover:bg-forest"
          >
            <BookOpen className="h-3.5 w-3.5" /> The Ledger
          </Link>
        </div>
      </div>

      {statusMsg && (
        <div
          role="status"
          className="mt-6 rounded-2xl border border-champagne/45 bg-pine-deep/90 px-4 py-3 font-mono text-xs text-champagne shadow-lg"
        >
          {statusMsg}
        </div>
      )}

      {timelockSecsLeft > 0 && (
        <div className="mt-4 flex items-center gap-2 rounded-2xl border border-xmas-red/45 bg-burgundy/40 px-4 py-3 font-mono text-xs text-cream">
          <Clock className="h-4 w-4 text-champagne" />
          Simulated time-lock active: {timelockSecsLeft}s remaining (Production
          uses a Pietrzak VDF).
        </div>
      )}

      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        {/* LEFT COLUMN: Join / Identity / Wishlist */}
        <div className="space-y-6 lg:col-span-5">
          <section className="cream-paper rounded-3xl border-2 border-champagne p-6 text-pine-deep shadow-2xl sm:p-7">
            {!identity ? (
              <form onSubmit={joinWorkshop} className="space-y-5">
                <div className="flex items-center gap-2 text-xmas-red">
                  <KeyRound className="h-5 w-5" />
                  <h2 className="font-serif-editorial text-2xl font-semibold text-pine-deep">
                    Forge Your Elf Key
                  </h2>
                </div>
                <p className="text-xs leading-relaxed text-pine-deep/80">
                  Your X25519 + Ed25519 secret keys stay in this browser. Losing
                  your key means losing access to your envelope—export a Key
                  Card after joining.
                </p>

                <div>
                  <label
                    htmlFor="elf-name"
                    className="block font-mono text-[11px] font-semibold uppercase tracking-wider text-pine-deep"
                  >
                    Display Name
                  </label>
                  <input
                    id="elf-name"
                    type="text"
                    required
                    placeholder="e.g. Clara (Seattle)"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-pine-deep/20 bg-white/80 px-4 py-2.5 text-sm text-pine-deep outline-none focus:border-xmas-red"
                  />
                </div>

                <div>
                  <span className="block font-mono text-[11px] font-semibold uppercase tracking-wider text-pine-deep">
                    Badge Style
                  </span>
                  <div className="mt-1.5 grid grid-cols-4 gap-2">
                    {AVATARS.map((av) => (
                      <button
                        key={av.id}
                        type="button"
                        onClick={() => setAvatar(av.id)}
                        className={`rounded-lg border py-1.5 font-mono text-[11px] font-semibold transition ${
                          avatar === av.id
                            ? "border-xmas-red bg-xmas-red text-cream"
                            : "border-pine-deep/20 bg-white/60 text-pine-deep"
                        }`}
                      >
                        {av.label}
                      </button>
                    ))}
                  </div>
                </div>

                <SnowGlobeShake
                  onEntropyReady={(entropyHex, commitHex) =>
                    setShakenEntropy({ entropyHex, commitHex })
                  }
                />

                <button
                  type="submit"
                  disabled={busy || workshop.status !== "LOBBY"}
                  className="wax-shadow w-full rounded-full bg-xmas-red py-3 text-sm font-semibold text-cream transition hover:bg-burgundy disabled:opacity-50"
                >
                  {busy
                    ? "Forging key & shaking globe..."
                    : "Forge Elf Key & Join (+45 XP)"}
                </button>

                <div className="border-t border-champagne/40 pt-4 text-center">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="application/json"
                    onChange={(e) => void handleImportKeyCard(e)}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-forest underline"
                  >
                    <Upload className="h-3.5 w-3.5" /> Already joined on
                    another device? Import Key Card
                  </button>
                </div>
              </form>
            ) : (
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-burgundy">
                      {computeElfRank(meElf?.xp ?? 45)} ·{" "}
                      {meElf?.heroPoints ?? 100} Hero Pts
                    </p>
                    <h2 className="mt-1 font-serif-editorial text-2xl font-semibold text-pine-deep">
                      {identity.displayName}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => downloadKeyCard(identity)}
                    className="flex items-center gap-1.5 rounded-full border border-pine-deep/20 bg-white/75 px-3 py-1.5 font-mono text-[11px] font-semibold text-forest hover:border-forest"
                  >
                    <Download className="h-3.5 w-3.5" /> Key Card
                  </button>
                </div>

                <div className="space-y-1 rounded-xl border border-champagne/50 bg-white/60 p-3 font-mono text-[11px] text-pine-deep/80">
                  <p className="truncate">
                    box_pk: {identity.boxPublicKey.slice(0, 22)}...
                  </p>
                  <p className="truncate">
                    entropy: {identity.entropyCommit.slice(0, 22)}...
                  </p>
                </div>

                {workshop.status === "SEEDING" && (
                  <button
                    type="button"
                    onClick={revealEntropy}
                    disabled={busy}
                    className="wax-shadow flex w-full items-center justify-center gap-2 rounded-full bg-xmas-red py-3 text-sm font-semibold text-cream hover:bg-burgundy"
                  >
                    <Sparkles className="h-4 w-4 text-champagne" /> Reveal Snow
                    Globe Entropy
                  </button>
                )}
              </div>
            )}
          </section>

          {/* Private Wishlist Editor (visible once joined) */}
          {identity && (
            <section className="rounded-3xl border border-champagne/30 bg-pine-deep/85 p-6 shadow-xl">
              <div className="flex items-center justify-between">
                <h3 className="flex items-center gap-2 font-serif-editorial text-xl font-semibold text-cream">
                  <Gift className="h-4 w-4 text-champagne" /> My Private Wishlist
                </h3>
                <span className="font-mono text-[11px] text-champagne">
                  {wishlist.length} item(s)
                </span>
              </div>
              <p className="mt-1 text-xs text-sage">
                Visible only to the Santa who draws your envelope (add 3+ items
                for +30 XP).
              </p>

              <form onSubmit={addWishlistItem} className="mt-4 space-y-2.5">
                <div className="grid gap-2 sm:grid-cols-3">
                  <input
                    type="text"
                    required
                    placeholder="Gift idea (e.g. Pour-over kettle)"
                    value={wishTitle}
                    onChange={(e) => setWishTitle(e.target.value)}
                    className="rounded-xl border border-champagne/25 bg-forest/60 px-3 py-2 text-xs text-cream outline-none focus:border-champagne sm:col-span-2"
                  />
                  <input
                    type="text"
                    placeholder="Est. price ($25)"
                    value={wishPrice}
                    onChange={(e) => setWishPrice(e.target.value)}
                    className="rounded-xl border border-champagne/25 bg-forest/60 px-3 py-2 text-xs text-cream outline-none focus:border-champagne"
                  />
                </div>
                <input
                  type="url"
                  placeholder="Optional link (https://...)"
                  value={wishUrl}
                  onChange={(e) => setWishUrl(e.target.value)}
                  className="w-full rounded-xl border border-champagne/25 bg-forest/60 px-3 py-2 text-xs text-cream outline-none focus:border-champagne"
                />
                <input
                  type="text"
                  placeholder="Shipping city / size / color note"
                  value={wishNote}
                  onChange={(e) => setWishNote(e.target.value)}
                  className="w-full rounded-xl border border-champagne/25 bg-forest/60 px-3 py-2 text-xs text-cream outline-none focus:border-champagne"
                />
                <button
                  type="submit"
                  disabled={busy}
                  className="inline-flex items-center gap-1.5 rounded-full border border-champagne/50 bg-forest px-4 py-1.5 text-xs font-semibold text-cream hover:bg-champagne hover:text-pine-deep"
                >
                  <Plus className="h-3.5 w-3.5" /> Add to Wishlist
                </button>
              </form>

              {wishlist.length > 0 && (
                <ul className="mt-4 space-y-2">
                  {wishlist.map((item, idx) => (
                    <li
                      key={`${item.title}-${idx}`}
                      className="flex items-start justify-between gap-2 rounded-xl border border-champagne/20 bg-forest/45 px-3 py-2 text-xs"
                    >
                      <div>
                        <p className="font-medium text-cream">
                          {item.title}{" "}
                          {item.price && (
                            <span className="font-mono text-champagne">
                              ({item.price})
                            </span>
                          )}
                        </p>
                        {item.note && (
                          <p className="mt-0.5 text-[11px] text-sage">
                            {item.note}
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        aria-label={`Remove ${item.title}`}
                        onClick={() =>
                          void saveWishlistItems(
                            wishlist.filter((_, i) => i !== idx)
                          )
                        }
                        className="text-sage hover:text-xmas-red"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}
        </div>

        {/* RIGHT COLUMN: Round Table, Off-Limits Constraints, Controls */}
        <div className="space-y-6 lg:col-span-7">
          <section className="rounded-3xl border border-champagne/30 bg-pine-deep/85 p-6 shadow-2xl sm:p-7">
            <div className="flex items-center justify-between">
              <h2 className="font-serif-editorial text-2xl font-semibold text-cream">
                Round Table ({activeElves.length} Active)
              </h2>
              <span className="font-mono text-[11px] uppercase tracking-widest text-champagne">
                {confirmedCount}/{activeElves.length} Confirmed
              </span>
            </div>

            <ul className="mt-5 grid gap-2.5 sm:grid-cols-2">
              {workshop.elves.length === 0 && (
                <li className="text-sm text-sage sm:col-span-2">
                  No Elves seated yet. Forge your key to take the first chair.
                </li>
              )}
              {workshop.elves.map((elf) => (
                <li
                  key={elf.id}
                  className={`flex items-center justify-between rounded-xl border px-4 py-3 text-sm ${
                    elf.status === "DROPPED"
                      ? "border-xmas-red/40 bg-burgundy/25 opacity-60"
                      : "border-champagne/20 bg-forest/55"
                  }`}
                >
                  <div>
                    <p className="font-medium text-cream">{elf.displayName}</p>
                    <p className="font-mono text-[10px] text-sage">
                      {computeElfRank(elf.xp)} · {elf.xp} XP
                    </p>
                  </div>
                  <span className="font-mono text-[11px]">
                    {elf.status === "DROPPED" ? (
                      <span className="text-xmas-red">DROPPED</span>
                    ) : elf.entropyRevealed ? (
                      <span className="text-champagne">revealed</span>
                    ) : (
                      <span className="text-sage">committed</span>
                    )}
                  </span>
                </li>
              ))}
            </ul>

            {/* Off-Limits Pairs Editor (LOBBY only, 2+ Elves) */}
            {workshop.status === "LOBBY" && activeElves.length >= 2 && (
              <div className="mt-6 rounded-2xl border border-champagne/25 bg-forest/45 p-4">
                <p className="flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider text-champagne">
                  <Ban className="h-3.5 w-3.5 text-xmas-red" /> Off-Limits
                  Pairs (Optional)
                </p>
                <p className="mt-1 text-xs text-sage">
                  Block partners or household members from drawing each other
                  before locking doors.
                </p>

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <select
                    aria-label="First Elf in off-limits pair"
                    value={excludeFrom}
                    onChange={(e) => setExcludeFrom(e.target.value)}
                    className="rounded-lg border border-champagne/30 bg-pine-deep px-3 py-1.5 text-xs text-cream"
                  >
                    <option value="">Select Elf A...</option>
                    {activeElves.map((e) => (
                      <option key={e.id} value={e.id}>
                        {e.displayName}
                      </option>
                    ))}
                  </select>
                  <span className="font-mono text-xs text-champagne">↔</span>
                  <select
                    aria-label="Second Elf in off-limits pair"
                    value={excludeTo}
                    onChange={(e) => setExcludeTo(e.target.value)}
                    className="rounded-lg border border-champagne/30 bg-pine-deep px-3 py-1.5 text-xs text-cream"
                  >
                    <option value="">Select Elf B...</option>
                    {activeElves.map((e) => (
                      <option key={e.id} value={e.id}>
                        {e.displayName}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    disabled={
                      busy || !excludeFrom || !excludeTo || excludeFrom === excludeTo
                    }
                    onClick={() => {
                      void toggleConstraint(excludeFrom, excludeTo, "add");
                      setExcludeFrom("");
                      setExcludeTo("");
                    }}
                    className="rounded-full bg-xmas-red px-4 py-1.5 text-xs font-semibold text-cream disabled:opacity-40"
                  >
                    Block Pair
                  </button>
                </div>

                {uniqueForbiddenPairs.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {uniqueForbiddenPairs.map((pair) => (
                      <span
                        key={`${pair.a}-${pair.b}`}
                        className="inline-flex items-center gap-2 rounded-full border border-xmas-red/50 bg-burgundy/40 px-3 py-1 font-mono text-[11px] text-cream"
                      >
                        {nameById.get(pair.a) ?? pair.a} ↔{" "}
                        {nameById.get(pair.b) ?? pair.b}
                        <button
                          type="button"
                          aria-label="Remove blocked pair"
                          onClick={() =>
                            void toggleConstraint(pair.a, pair.b, "remove")
                          }
                          className="text-champagne hover:text-white"
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Draw & Season Controls */}
            <div className="mt-6 flex flex-wrap gap-3 border-t border-champagne/20 pt-5">
              {workshop.status === "LOBBY" && (
                <button
                  type="button"
                  onClick={lockDoors}
                  disabled={busy || activeElves.length < 2}
                  className="flex items-center gap-2 rounded-full bg-champagne px-5 py-2.5 text-xs font-semibold text-pine-deep transition hover:brightness-110 disabled:opacity-40"
                >
                  <Lock className="h-3.5 w-3.5" /> Lock the Doors
                </button>
              )}

              {workshop.status === "SEEDING" && (
                <button
                  type="button"
                  onClick={runDealer}
                  disabled={busy}
                  className="wax-shadow flex items-center gap-2 rounded-full bg-xmas-red px-5 py-2.5 text-xs font-semibold text-cream transition hover:bg-burgundy disabled:opacity-40"
                >
                  <Shuffle className="h-3.5 w-3.5" /> Run Dealer Shuffle
                </button>
              )}

              {(workshop.status === "CONFIRMING" ||
                workshop.status === "SEALED") && (
                <>
                  {workshop.status === "SEALED" && (
                    <button
                      type="button"
                      onClick={triggerRevealDay}
                      disabled={busy}
                      className="flex items-center gap-2 rounded-full bg-forest px-5 py-2.5 text-xs font-semibold text-champagne border border-champagne/50 hover:bg-champagne hover:text-pine-deep disabled:opacity-40"
                    >
                      <Sparkles className="h-3.5 w-3.5" /> Reveal Day
                    </button>
                  )}
                  {identity && (
                    <button
                      type="button"
                      onClick={triggerDropout}
                      disabled={busy}
                      className="flex items-center gap-2 rounded-full border border-xmas-red/60 bg-burgundy/40 px-5 py-2.5 text-xs font-semibold text-cream hover:bg-xmas-red disabled:opacity-40"
                    >
                      <Flame className="h-3.5 w-3.5 text-champagne" /> Chimney
                      Collapse (Dropout)
                    </button>
                  )}
                </>
              )}

              {workshop.status === "DROPOUT_PENDING" && (
                <div className="w-full space-y-3">
                  <p className="font-mono text-xs text-champagne">
                    Cancel Window: {cancelSecsLeft}s remaining · Choose recovery
                    mode:
                  </p>
                  <div className="flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={startFreshSeason}
                      disabled={busy}
                      className="wax-shadow flex items-center gap-2 rounded-full bg-xmas-red px-5 py-2.5 text-xs font-semibold text-cream hover:bg-burgundy"
                    >
                      <Flame className="h-3.5 w-3.5" /> Start Fresh Season
                      (Leak-Free)
                    </button>
                    {identity && (
                      <button
                        type="button"
                        onClick={() => void placeSealedBid({ preventDefault: () => {} } as React.FormEvent)}
                        disabled={busy}
                        className="flex items-center gap-2 rounded-full border border-champagne/60 bg-forest px-5 py-2.5 text-xs font-semibold text-champagne hover:bg-champagne hover:text-pine-deep"
                      >
                        <Gavel className="h-3.5 w-3.5" /> Open Rescue Auction
                        (Quick Patch)
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={cancelDropout}
                      disabled={busy}
                      className="rounded-full border border-cream/25 px-5 py-2.5 text-xs text-cream hover:border-champagne"
                    >
                      Cancel Collapse
                    </button>
                  </div>
                </div>
              )}

              {workshop.status === "AUCTION_OPEN" && (
                <div className="w-full space-y-3 rounded-2xl border border-champagne/40 bg-forest/55 p-4">
                  <div className="flex items-center justify-between">
                    <p className="flex items-center gap-2 font-mono text-xs font-semibold text-champagne">
                      <Gavel className="h-4 w-4" /> Rescue Auction Open
                    </p>
                    <span className="font-mono text-[11px] text-sage">
                      {workshop.auction?.bidCount ?? 0} bid(s) committed
                    </span>
                  </div>
                  <p className="text-xs text-sage">
                    Trade-off: Faster and preserves existing assignments, but
                    the freed Santa learns their old recipient left.
                  </p>
                  {identity && (
                    <form
                      onSubmit={placeSealedBid}
                      className="flex flex-wrap items-center gap-2"
                    >
                      <input
                        type="number"
                        min={0}
                        max={meElf?.heroPoints ?? 100}
                        value={bidAmount}
                        onChange={(e) => setBidAmount(e.target.value)}
                        className="w-28 rounded-lg border border-champagne/30 bg-pine-deep px-3 py-1.5 font-mono text-xs text-cream"
                      />
                      <button
                        type="submit"
                        disabled={busy}
                        className="rounded-full bg-champagne px-4 py-1.5 text-xs font-semibold text-pine-deep"
                      >
                        Commit Sealed Bid
                      </button>
                      {savedBid && (
                        <button
                          type="button"
                          onClick={revealSealedBid}
                          disabled={busy}
                          className="rounded-full border border-champagne/60 px-4 py-1.5 text-xs font-semibold text-champagne"
                        >
                          Reveal Bid ({savedBid.amount} HP)
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={settleAuction}
                        disabled={busy}
                        className="rounded-full bg-xmas-red px-4 py-1.5 text-xs font-semibold text-cream"
                      >
                        Settle Gavel
                      </button>
                    </form>
                  )}
                </div>
              )}
            </div>
          </section>

          {/* Room Quest Log */}
          <section className="rounded-3xl border border-champagne/25 bg-pine-deep/80 p-6">
            <p className="font-mono text-xs uppercase tracking-[0.22em] text-champagne">
              Workshop Quest Log
            </p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {[
                {
                  label: "Gather the Table",
                  done: activeElves.length >= 2,
                  detail: `${activeElves.length}/2+ Elves joined`,
                },
                {
                  label: "Seal the Deal",
                  done: allConfirmed,
                  detail: `${confirmedCount}/${activeElves.length || 0} confirmed`,
                },
              ].map((q) => (
                <div
                  key={q.label}
                  className={`flex items-center justify-between rounded-xl border px-4 py-3 text-xs ${
                    q.done
                      ? "border-champagne/60 bg-forest/70 text-cream"
                      : "border-champagne/20 bg-pine-deep/60 text-sage"
                  }`}
                >
                  <div>
                    <p className="font-semibold text-cream">{q.label}</p>
                    <p className="mt-0.5 font-mono text-[11px]">{q.detail}</p>
                  </div>
                  {q.done && <Check className="h-4 w-4 text-champagne" />}
                </div>
              ))}
            </div>
          </section>

          <SleighRun />
        </div>
      </div>
    </main>
  );
}
