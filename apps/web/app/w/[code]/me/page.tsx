"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import nacl from "tweetnacl";
import {
  bytesToHex,
  bytesToUtf8,
  hexToBytes,
  utf8ToBytes,
} from "@noble/hashes/utils";
import {
  computeBlindedTag,
  openEnvelope,
  signConfirmation,
  type EnvelopePayload,
  type SealedEnvelope,
} from "@santa/core";
import {
  importKeyCard,
  loadElfIdentity,
  parseKeyCardJson,
  readRoomKeyFromHash,
  signedFetch,
  type ElfIdentity,
} from "@/lib/keystore";
import { burstFestiveConfetti, playSleighChime } from "@/lib/festiveFx";
import {
  ShieldCheck,
  Lock,
  EyeOff,
  Check,
  Clock,
  Upload,
  Gift,
  MapPin,
  Send,
  MessageSquare,
} from "lucide-react";

interface PersonalChecks {
  notSelf: boolean;
  notForbidden: boolean;
  epochMatches: boolean;
}

interface WishlistItem {
  title: string;
  note?: string;
  price?: string;
}

interface ShippingInfo {
  city?: string;
  address?: string;
  deliveryNote?: string;
}

interface HotlineMsg {
  id: string;
  ciphertext: string;
  replyPk: string;
  createdAt: string;
}

function sealText(text: string, recipientBoxPkHex: string): string {
  const eph = nacl.box.keyPair();
  const nonce = nacl.randomBytes(nacl.box.nonceLength);
  const boxed = nacl.box(
    utf8ToBytes(text),
    nonce,
    hexToBytes(recipientBoxPkHex),
    eph.secretKey
  );
  eph.secretKey.fill(0);
  return JSON.stringify({
    epk: bytesToHex(eph.publicKey),
    nonce: bytesToHex(nonce),
    ct: bytesToHex(boxed),
  });
}

function openText(packed: string, secretKeyHex: string): string | null {
  try {
    const { epk, nonce, ct } = JSON.parse(packed) as {
      epk: string;
      nonce: string;
      ct: string;
    };
    const opened = nacl.box.open(
      hexToBytes(ct),
      hexToBytes(nonce),
      hexToBytes(epk),
      hexToBytes(secretKeyHex)
    );
    return opened ? bytesToUtf8(opened) : null;
  } catch {
    return null;
  }
}

export default function MyEnvelopePage() {
  const params = useParams<{ code: string }>();
  const code = (params?.code ?? "").toUpperCase();
  const [identity, setIdentity] = useState<ElfIdentity | null>(null);
  const [roomKey, setRoomKey] = useState("");
  const [holdProgress, setHoldProgress] = useState(0);
  const [opened, setOpened] = useState(false);
  const [blurred, setBlurred] = useState(false);
  const [payload, setPayload] = useState<EnvelopePayload | null>(null);
  const [checks, setChecks] = useState<PersonalChecks | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [timeLockedUntil, setTimeLockedUntil] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Recipient wishlist & Santa Hotline
  const [recipientWishlist, setRecipientWishlist] = useState<WishlistItem[]>([]);
  const [recipientBoxPk, setRecipientBoxPk] = useState<string | null>(null);
  const [hotlineText, setHotlineText] = useState("");
  const [hotlineSending, setHotlineSending] = useState(false);
  const [hotlineNotice, setHotlineNotice] = useState<string | null>(null);
  const [inboxMsgs, setInboxMsgs] = useState<DecryptedHotlineMsg[]>([]);

  const timerRef = useRef<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // My private wishlist + shipping address
  const [myWishText, setMyWishText] = useState("");
  const [myCity, setMyCity] = useState("");
  const [myAddress, setMyAddress] = useState("");
  const [myNote, setMyNote] = useState("");
  const [wishSavedMsg, setWishSavedMsg] = useState<string | null>(null);

  // Recipient wishlist + shipping + Hotline
  const [recItems, setRecItems] = useState<WishlistItem[]>([]);
  const [recShipping, setRecShipping] = useState<ShippingInfo>({});
  const [recBoxPk, setRecBoxPk] = useState<string | null>(null);
  const [hotlineDraft, setHotlineDraft] = useState("");
  const [hotlineSentMsg, setHotlineSentMsg] = useState<string | null>(null);
  const [inboxMessages, setInboxMessages] = useState<
    Array<{ id: string; text: string; createdAt: string }>
  >([]);
  const [otherElves, setOtherElves] = useState<
    Array<{ id: string; displayName: string }>
  >([]);
  const [guessedSantaId, setGuessedSantaId] = useState("");
  const [guessSavedMsg, setGuessSavedMsg] = useState<string | null>(null);

  useEffect(() => {
    const hashKey = readRoomKeyFromHash();
    const saved = loadElfIdentity(code);
    if (saved) {
      setIdentity(saved);
      setRoomKey(hashKey || saved.roomKeyHex);
    } else if (hashKey) {
      setRoomKey(hashKey);
    }
  }, [code]);

  // Load my own wishlist & incoming Hotline messages & participant list
  const loadMyExtras = useCallback(async () => {
    if (!identity) return;
    const [wlRes, hlRes, wsRes] = await Promise.all([
      signedFetch(
        `/api/workshops/${code}/wishlist?elfId=${identity.elfId}`,
        identity
      ),
      signedFetch(
        `/api/workshops/${code}/hotline?toElfId=${identity.elfId}`,
        identity
      ),
      fetch(`/api/workshops/${code}`),
    ]);
    if (wsRes.ok) {
      const ws = (await wsRes.json()) as {
        elves: Array<{ id: string; displayName: string; status: string }>;
      };
      setOtherElves(
        ws.elves.filter((e) => e.id !== identity.elfId && e.status === "ACTIVE")
      );
    }
    if (wlRes.ok) {
      const wl = (await wlRes.json()) as {
        items: WishlistItem[];
        shipping: ShippingInfo;
      };
      setMyWishText(wl.items.map((i) => i.title).join("\n"));
      setMyCity(wl.shipping.city ?? "");
      setMyAddress(wl.shipping.address ?? "");
      setMyNote(wl.shipping.deliveryNote ?? "");
    }
    if (hlRes.ok) {
      const hl = (await hlRes.json()) as { messages: HotlineMsg[] };
      const decrypted = hl.messages
        .map((m) => ({
          id: m.id,
          text: openText(m.ciphertext, identity.boxSecretKey) ?? "(encrypted)",
          createdAt: m.createdAt,
        }));
      setInboxMessages(decrypted);
    }
  }, [code, identity]);

  useEffect(() => {
    void loadMyExtras();
  }, [loadMyExtras]);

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
      const [envRes, wsRes] = await Promise.all([
        signedFetch(`/api/workshops/${code}/envelope`, identity),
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

      const recElf = (wsData?.elves ?? []).find(
        (e: { id: string; boxPk: string }) => e.id === decrypted.recipientId
      );
      if (recElf?.boxPk) setRecBoxPk(recElf.boxPk);

      // Fetch recipient's private wishlist + shipping info
      const recWlRes = await signedFetch(
        `/api/workshops/${code}/wishlist?elfId=${decrypted.recipientId}`,
        identity
      );
      if (recWlRes.ok) {
        const recWl = (await recWlRes.json()) as {
          items: WishlistItem[];
          shipping: ShippingInfo;
        };
        setRecItems(recWl.items ?? []);
        setRecShipping(recWl.shipping ?? {});
      }

      setChecks({
        notSelf: decrypted.recipientId !== identity.elfId,
        notForbidden: !forbiddenSet.has(decrypted.recipientId),
        epochMatches: decrypted.epoch === envData.epoch,
      });
      setPayload(decrypted);
      setConfirmed(Boolean(envData.alreadyConfirmed));
      setOpened(true);
      burstFestiveConfetti();
      playSleighChime();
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
        soundEngine.play("stamp");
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
      const k = roomKey || identity.roomKeyHex;
      if (!k) {
        setError("Missing room key (#k=...) in URL or local Key Card.");
        return;
      }
      const tag = computeBlindedTag(k, payload.recipientId);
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
      soundEngine.play("chime");
      setConfirmed(true);
    } finally {
      setConfirming(false);
    }
  };

  const saveMyWishlist = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!identity) return;
    setWishSavedMsg(null);
    const items = myWishText
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean)
      .slice(0, 15)
      .map((title) => ({ title }));

    const res = await signedFetch(
      `/api/workshops/${code}/wishlist`,
      identity,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          elfId: identity.elfId,
          items,
          shipping: {
            city: myCity,
            address: myAddress,
            deliveryNote: myNote,
          },
        }),
      }
    );
    if (res.ok) {
      setWishSavedMsg("Wishlist & shipping details saved privately.");
    } else {
      setWishSavedMsg("Could not save wishlist.");
    }
  };

  const sendHotlineMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!identity || !payload || !recBoxPk || !hotlineDraft.trim()) return;
    setHotlineSentMsg(null);
    const ciphertext = sealText(hotlineDraft.trim(), recBoxPk);
    const res = await signedFetch(`/api/workshops/${code}/hotline`, identity, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        fromElfId: identity.elfId,
        toElfId: payload.recipientId,
        ciphertext,
        mailboxId: `mb-${payload.epoch}-${payload.recipientId.slice(0, 8)}`,
        replyPk: identity.boxPublicKey,
      }),
    });
    if (res.ok) {
      setHotlineDraft("");
      setHotlineSentMsg("Sealed message sent anonymously via Santa Hotline (+10 XP).");
    }
  };

  const submitSantaGuess = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!identity || !guessedSantaId) return;
    setGuessSavedMsg(null);
    const res = await signedFetch(`/api/workshops/${code}/guess`, identity, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ elfId: identity.elfId, guessedSantaId }),
    });
    if (res.ok) {
      setGuessSavedMsg("Guess locked for Reveal Day (+100 XP if right).");
    } else {
      const err = await res.json();
      setGuessSavedMsg(err.error || "Could not lock guess.");
    }
  };

  const handleImportKeyCard = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const imported = importKeyCard(await file.text(), code);
      setIdentity(imported);
      if (imported.roomKeyHex && !roomKey) setRoomKey(imported.roomKeyHex);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invalid Key Card.");
    }
  };

  const hashSuffix = roomKey ? `#k=${roomKey}` : "";

  return (
    <main className="mx-auto min-h-screen max-w-3xl px-6 py-16">
      <div className="text-center">
        <Link
          href={`/w/${code}${hashSuffix}`}
          className="mb-8 inline-block font-mono text-xs uppercase tracking-[0.22em] text-frost hover:text-brass"
        >
          ← Back to Workshop {code}
        </Link>

        <p className="font-mono text-xs uppercase tracking-[0.25em] text-brass">
          Sealed Envelope
        </p>
        <h1 className="mt-3 font-display text-4xl text-parchment md:text-5xl">
          Hold to break the <span className="italic text-crimson">seal</span>
        </h1>
      </div>

      {!identity ? (
        <div className="card-ink mt-8 space-y-4 p-8 text-center text-sm text-frost">
          <p>
            No Elf Key found in this browser for Workshop {code}. Join from the
            lobby or import your Key Card below.
          </p>
          <label className="mx-auto inline-flex cursor-pointer items-center gap-2 rounded-full border border-brass/40 px-5 py-2.5 font-mono text-xs text-brass hover:bg-brass/10">
            <Upload className="h-3.5 w-3.5" /> Import Key Card (.json)
            <input
              type="file"
              accept=".json,application/json"
              onChange={handleImportKeyCard}
              className="hidden"
            />
          </label>
        </div>
      ) : (
        <div className="mt-10 space-y-8">
          {timeLockedUntil ? (
            <div className="card-ink space-y-3 border-brass/40 p-8 text-center">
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
            <div className="card-ink w-full p-8 text-center">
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
                    Press &amp; hold 1.2s · decrypted locally with your X25519
                    key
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
                        {confirming
                          ? "Signing tag..."
                          : "Sign & Confirm Seal (+50 XP)"}
                      </button>
                    ) : (
                      <Link
                        href={`/w/${code}/ledger${hashSuffix}`}
                        className="flex items-center gap-1.5 rounded-full bg-pine px-5 py-2 text-xs font-medium text-night"
                      >
                        <ShieldCheck className="h-3.5 w-3.5" /> Confirmed on
                        Ledger
                      </Link>
                    )}
                  </div>

                  {/* Recipient's Private Wishlist & Shipping */}
                  <div className="rounded-xl border border-parchment/10 bg-night/60 p-5 text-left">
                    <p className="flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-brass">
                      <Gift className="h-4 w-4" /> {payload?.recipientName}
                      &apos;s Wishlist &amp; Delivery
                    </p>
                    {recItems.length > 0 ? (
                      <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-parchment/90">
                        {recItems.map((it, idx) => (
                          <li key={idx}>{it.title}</li>
                        ))}
                      </ul>
                    ) : (
                      <p className="mt-2 text-xs text-frost">
                        No wishlist items added yet.
                      </p>
                    )}
                    {(recShipping.city ||
                      recShipping.address ||
                      recShipping.deliveryNote) && (
                      <div className="mt-3 flex items-start gap-2 rounded border border-parchment/10 bg-ink/80 p-3 font-mono text-xs text-frost">
                        <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brass" />
                        <div>
                          {recShipping.city && <p>City: {recShipping.city}</p>}
                          {recShipping.address && (
                            <p>Address: {recShipping.address}</p>
                          )}
                          {recShipping.deliveryNote && (
                            <p>Note: {recShipping.deliveryNote}</p>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Send Anonymous Santa Hotline Message */}
                  {recBoxPk && (
                    <form
                      onSubmit={sendHotlineMessage}
                      className="rounded-xl border border-parchment/10 bg-night/60 p-5 text-left"
                    >
                      <p className="flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-pine">
                        <Send className="h-3.5 w-3.5" /> Santa Hotline (E2E
                        Encrypted to {payload?.recipientName})
                      </p>
                      <div className="mt-3 flex gap-2">
                        <input
                          type="text"
                          value={hotlineDraft}
                          onChange={(e) => setHotlineDraft(e.target.value)}
                          placeholder="Ask anonymously (e.g. shirt size or apt #)..."
                          className="w-full rounded-lg border border-parchment/15 bg-night px-3 py-2 text-xs text-parchment outline-none focus:border-pine"
                        />
                        <button
                          type="submit"
                          className="shrink-0 rounded-lg bg-pine px-4 py-2 text-xs font-medium text-night"
                        >
                          Send
                        </button>
                      </div>
                      {hotlineSentMsg && (
                        <p className="mt-2 font-mono text-[11px] text-pine">
                          {hotlineSentMsg}
                        </p>
                      )}
                    </form>
                  )}

                  <p className="flex items-center justify-center gap-1.5 font-mono text-[11px] text-frost/70">
                    <Lock className="h-3 w-3 text-brass" /> Secret key never
                    leaves this device
                  </p>
                </div>
              )}
            </div>
          )}

          {/* My Private Wishlist & Shipping Details */}
          <form onSubmit={saveMyWishlist} className="card-ink space-y-4 p-7">
            <h2 className="flex items-center gap-2 font-display text-2xl text-parchment">
              <Gift className="h-5 w-5 text-brass" /> My Private Wishlist &amp;
              Shipping
            </h2>
            <p className="text-xs text-frost">
              Authenticated with your Ed25519 key. Add 3+ items for +30 XP.
            </p>
            <textarea
              rows={3}
              value={myWishText}
              onChange={(e) => setMyWishText(e.target.value)}
              placeholder="One gift idea per line..."
              className="w-full rounded-lg border border-parchment/15 bg-night px-3 py-2 text-sm text-parchment outline-none focus:border-brass"
            />
            <div className="grid gap-3 sm:grid-cols-2">
              <input
                type="text"
                value={myCity}
                onChange={(e) => setMyCity(e.target.value)}
                placeholder="City"
                className="rounded-lg border border-parchment/15 bg-night px-3 py-2 text-xs text-parchment outline-none focus:border-brass"
              />
              <input
                type="text"
                value={myAddress}
                onChange={(e) => setMyAddress(e.target.value)}
                placeholder="Shipping address (for cross-city delivery)"
                className="rounded-lg border border-parchment/15 bg-night px-3 py-2 text-xs text-parchment outline-none focus:border-brass"
              />
            </div>
            <input
              type="text"
              value={myNote}
              onChange={(e) => setMyNote(e.target.value)}
              placeholder="Delivery note (e.g. leave with concierge)"
              className="w-full rounded-lg border border-parchment/15 bg-night px-3 py-2 text-xs text-parchment outline-none focus:border-brass"
            />
            <div className="flex items-center justify-between">
              <button
                type="submit"
                className="rounded-full bg-brass px-5 py-2 text-xs font-semibold text-night"
              >
                Save Wishlist &amp; Address
              </button>
              {wishSavedMsg && (
                <span className="font-mono text-xs text-pine">
                  {wishSavedMsg}
                </span>
              )}
            </div>
          </form>

          {/* Messages From Your Santa */}
          <div className="card-ink space-y-3 p-7">
            <h2 className="flex items-center gap-2 font-display text-2xl text-parchment">
              <MessageSquare className="h-5 w-5 text-pine" /> Messages from Your
              Santa
            </h2>
            {inboxMessages.length === 0 ? (
              <p className="text-xs text-frost">
                No encrypted Hotline messages yet.
              </p>
            ) : (
              <ul className="space-y-2">
                {inboxMessages.map((m) => (
                  <li
                    key={m.id}
                    className="rounded-lg border border-pine/25 bg-night/70 px-4 py-2.5 text-sm text-parchment"
                  >
                    {m.text}
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Guess Your Santa */}
          {otherElves.length > 0 && (
            <form onSubmit={submitSantaGuess} className="card-ink space-y-4 p-7">
              <h2 className="font-display text-2xl text-parchment">
                Guess Your Santa
              </h2>
              <p className="text-xs text-frost">
                Lock in who you think drew your name before Reveal Day (+100 XP
                if correct).
              </p>
              <div className="flex flex-wrap gap-3">
                <select
                  value={guessedSantaId}
                  onChange={(e) => setGuessedSantaId(e.target.value)}
                  className="flex-1 rounded-lg border border-parchment/15 bg-night px-3 py-2 text-xs text-parchment outline-none focus:border-brass"
                >
                  <option value="">Select an Elf...</option>
                  {otherElves.map((elf) => (
                    <option key={elf.id} value={elf.id}>
                      {elf.displayName}
                    </option>
                  ))}
                </select>
                <button
                  type="submit"
                  disabled={!guessedSantaId}
                  className="rounded-full bg-brass px-5 py-2 text-xs font-semibold text-night disabled:opacity-40"
                >
                  Lock Guess
                </button>
              </div>
              {guessSavedMsg && (
                <p className="font-mono text-xs text-pine">{guessSavedMsg}</p>
              )}
            </form>
          )}
        </div>
      )}
    </main>
  );
}
