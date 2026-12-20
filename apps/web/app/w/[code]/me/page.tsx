"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  computeBlindedTag,
  hashString,
  openEnvelope,
  openText,
  randomHex,
  sealText,
  signConfirmation,
  signMessage,
  type EnvelopePayload,
  type SealedEnvelope,
} from "@santa/core";
import {
  loadElfIdentity,
  parseKeyCardJson,
  readRoomKeyFromHash,
  saveElfIdentity,
  type ElfIdentity,
} from "@/lib/keystore";
import { soundEngine } from "@/lib/sound";
import {
  Check,
  Clock,
  ExternalLink,
  EyeOff,
  Gift,
  Lock,
  MessageSquareHeart,
  Send,
  ShieldCheck,
  Upload,
} from "lucide-react";

interface PersonalChecks {
  notSelf: boolean;
  notForbidden: boolean;
  epochMatches: boolean;
}

interface WishlistItem {
  title: string;
  price?: string;
  url?: string;
  note?: string;
}

interface HotlineMsgRaw {
  id: string;
  toElfId: string;
  ciphertext: string;
  mailboxId: string;
  replyPk: string;
  createdAt: string;
}

interface DecryptedHotlineMsg {
  id: string;
  text: string;
  createdAt: string;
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

  // Recipient wishlist & Santa Hotline
  const [recipientWishlist, setRecipientWishlist] = useState<WishlistItem[]>([]);
  const [recipientBoxPk, setRecipientBoxPk] = useState<string | null>(null);
  const [hotlineText, setHotlineText] = useState("");
  const [hotlineSending, setHotlineSending] = useState(false);
  const [hotlineNotice, setHotlineNotice] = useState<string | null>(null);
  const [inboxMsgs, setInboxMsgs] = useState<DecryptedHotlineMsg[]>([]);

  const timerRef = useRef<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setIdentity(loadElfIdentity(code));
  }, [code]);

  // Fetch & decrypt incoming Santa Hotline messages addressed to me
  const fetchInbox = useCallback(
    async (id: ElfIdentity) => {
      try {
        const res = await fetch(
          `/api/workshops/${code}/hotline?toElfId=${id.elfId}`
        );
        if (!res.ok) return;
        const data = (await res.json()) as { messages: HotlineMsgRaw[] };
        const decoded: DecryptedHotlineMsg[] = [];
        for (const m of data.messages) {
          try {
            const sealed = JSON.parse(m.ciphertext) as SealedEnvelope;
            const text = openText(sealed, id.boxSecretKey);
            decoded.push({ id: m.id, text, createdAt: m.createdAt });
          } catch {
            // Skip messages that can't be decrypted with current key
          }
        }
        setInboxMsgs(decoded);
      } catch {
        // ignore
      }
    },
    [code]
  );

  useEffect(() => {
    if (identity) {
      void fetchInbox(identity);
    }
  }, [identity, fetchInbox]);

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

      const targetElf = (wsData?.elves ?? []).find(
        (e: { id: string; boxPk: string }) => e.id === decrypted.recipientId
      );
      if (targetElf?.boxPk) {
        setRecipientBoxPk(targetElf.boxPk);
      }

      setChecks({
        notSelf: decrypted.recipientId !== identity.elfId,
        notForbidden: !forbiddenSet.has(decrypted.recipientId),
        epochMatches: decrypted.epoch === envData.epoch,
      });
      setPayload(decrypted);
      setConfirmed(Boolean(envData.alreadyConfirmed));
      setOpened(true);
      soundEngine.play("reveal");

      // Load recipient's private wishlist
      const wishRes = await fetch(
        `/api/workshops/${code}/wishlist?elfId=${decrypted.recipientId}`
      );
      if (wishRes.ok) {
        const wishData = await wishRes.json();
        setRecipientWishlist(wishData.items ?? []);
      }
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
      soundEngine.play("chime");
      setConfirmed(true);
    } finally {
      setConfirming(false);
    }
  };

  const sendHotlineMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!identity || !payload || !recipientBoxPk || !hotlineText.trim()) return;
    setHotlineSending(true);
    setHotlineNotice(null);
    try {
      const sealed = sealText(hotlineText.trim(), recipientBoxPk);
      const res = await fetch(`/api/workshops/${code}/hotline`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fromElfId: identity.elfId,
          toElfId: payload.recipientId,
          ciphertext: JSON.stringify(sealed),
          mailboxId: `santa-to-${payload.recipientId.slice(0, 8)}`,
          replyPk: identity.boxPublicKey,
        }),
      });
      if (res.ok) {
        setHotlineText("");
        soundEngine.play("chime");
        setHotlineNotice(
          "Encrypted telegram dispatched to your Gift-ee (+10 XP)."
        );
      } else {
        setHotlineNotice("Could not dispatch Hotline message.");
      }
    } finally {
      setHotlineSending(false);
    }
  };

  const handleImportKeyCard = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const recovered = parseKeyCardJson(await file.text(), code);
      saveElfIdentity(recovered);
      setIdentity(recovered);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invalid Key Card file.");
    }
  };

  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col items-center justify-center px-6 pt-28 pb-20 text-center">
      <Link
        href={`/w/${code}`}
        className="mb-6 font-mono text-xs uppercase tracking-[0.22em] text-champagne hover:text-cream"
      >
        ← Back to Workshop {code}
      </Link>

      <p className="font-mono text-xs uppercase tracking-[0.25em] text-champagne">
        Sealed Envelope
      </p>
      <h1 className="mt-2 font-serif-editorial text-4xl font-semibold text-cream md:text-5xl">
        Hold to break the{" "}
        <span className="font-script text-5xl font-normal text-xmas-red md:text-6xl">
          seal
        </span>
      </h1>

      {!identity ? (
        <div className="cream-paper mt-8 max-w-md space-y-4 rounded-3xl border-2 border-champagne p-8 text-sm text-pine-deep shadow-2xl">
          <p>
            No Elf Key found in this browser for Workshop{" "}
            <strong className="font-mono">{code}</strong>. Join from the lobby
            or import your Key Card JSON file.
          </p>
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
            className="inline-flex items-center gap-2 rounded-full bg-forest px-5 py-2.5 text-xs font-semibold text-cream hover:bg-pine-deep"
          >
            <Upload className="h-3.5 w-3.5 text-champagne" /> Import Key Card
            (.json)
          </button>
        </div>
      ) : timeLockedUntil ? (
        <div className="cream-paper mt-8 space-y-3 rounded-3xl border-2 border-champagne p-8 text-pine-deep shadow-2xl">
          <Clock className="mx-auto h-8 w-8 text-xmas-red" />
          <p className="font-serif-editorial text-2xl font-semibold">
            Time-lock active
          </p>
          <p className="font-mono text-xs text-pine-deep/80">
            Unlocks at {new Date(timeLockedUntil).toLocaleTimeString()} ·
            Simulated time-lock. Production uses a Pietrzak VDF.
          </p>
          <button
            type="button"
            onClick={() => void fetchAndDecrypt()}
            className="mt-2 rounded-full bg-forest px-5 py-2 font-mono text-xs text-cream hover:bg-pine-deep"
          >
            Check Lock Status
          </button>
        </div>
      ) : (
        <div className="mt-8 w-full space-y-6">
          <div className="cream-paper w-full rounded-3xl border-2 border-champagne p-8 text-pine-deep shadow-2xl sm:p-10">
            {error && (
              <p className="mb-6 rounded-xl border border-xmas-red/40 bg-xmas-red/10 px-4 py-2.5 font-mono text-xs text-xmas-red">
                {error}
              </p>
            )}

            {!opened ? (
              <div className="flex flex-col items-center py-4">
                <button
                  type="button"
                  onMouseDown={startHold}
                  onMouseUp={stopHold}
                  onMouseLeave={stopHold}
                  onTouchStart={startHold}
                  onTouchEnd={stopHold}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      void fetchAndDecrypt();
                    }
                  }}
                  className="wax-shadow relative flex h-28 w-28 cursor-pointer items-center justify-center rounded-full border-2 border-champagne/75 bg-xmas-red font-serif-editorial text-4xl italic text-cream transition active:scale-95"
                  aria-label="Press and hold for 1.2 seconds to break the wax seal"
                >
                  S
                </button>
                <div className="mt-6 h-2 w-52 overflow-hidden rounded-full bg-pine-deep/15">
                  <div
                    className="h-full bg-gradient-to-r from-xmas-red to-champagne transition-all duration-75"
                    style={{ width: `${holdProgress}%` }}
                  />
                </div>
                <p className="mt-4 font-mono text-xs text-pine-deep/80">
                  Press &amp; hold 1.2s (or press Enter) · decrypted locally with
                  your X25519 key
                </p>
              </div>
            ) : (
              <div className="space-y-6">
                <div
                  className={`rounded-2xl border-2 border-champagne bg-pine-deep p-6 text-cream shadow-inner transition ${
                    blurred ? "blur-md select-none" : ""
                  }`}
                >
                  <p className="font-mono text-xs uppercase tracking-widest text-champagne">
                    Season {payload?.epoch} · You are Secret Santa for
                  </p>
                  <p className="mt-3 font-serif-editorial text-4xl font-semibold text-cream">
                    {payload?.recipientName}
                  </p>
                  <p className="mt-2 font-mono text-xs text-sage">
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
                        className={`flex items-center gap-2 rounded-xl border px-3 py-2 ${
                          c.ok
                            ? "border-forest/35 bg-forest/10 text-forest"
                            : "border-xmas-red/40 bg-xmas-red/10 text-xmas-red"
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
                    className="flex items-center gap-1.5 rounded-full border border-pine-deep/25 bg-white/60 px-4 py-2 font-mono text-xs font-semibold text-pine-deep hover:border-forest"
                  >
                    <EyeOff className="h-3.5 w-3.5" />
                    {blurred ? "Peek again" : "Blur for privacy"}
                  </button>

                  {!confirmed ? (
                    <button
                      type="button"
                      disabled={confirming}
                      onClick={() => void postConfirmation()}
                      className="wax-shadow flex items-center gap-1.5 rounded-full bg-xmas-red px-5 py-2.5 text-xs font-semibold text-cream hover:bg-burgundy disabled:opacity-50"
                    >
                      <ShieldCheck className="h-3.5 w-3.5 text-champagne" />
                      {confirming
                        ? "Signing tag..."
                        : "Sign & Confirm Seal (+50 XP)"}
                    </button>
                  ) : (
                    <Link
                      href={`/w/${code}/ledger`}
                      className="flex items-center gap-1.5 rounded-full bg-forest px-5 py-2.5 text-xs font-semibold text-cream"
                    >
                      <ShieldCheck className="h-3.5 w-3.5 text-champagne" />{" "}
                      Confirmed on Ledger →
                    </Link>
                  )}
                </div>

                <p className="flex items-center justify-center gap-1.5 font-mono text-[11px] text-pine-deep/75">
                  <Lock className="h-3 w-3 text-forest" /> Secret key never
                  leaves this device
                </p>
              </div>
            )}
          </div>

          {/* Recipient Wishlist + Encrypted Santa Hotline */}
          {opened && payload && (
            <div className="grid gap-6 text-left md:grid-cols-2">
              {/* Recipient Wishlist */}
              <section className="rounded-3xl border border-champagne/35 bg-pine-deep/85 p-6 shadow-xl">
                <h2 className="flex items-center gap-2 font-serif-editorial text-xl font-semibold text-cream">
                  <Gift className="h-4 w-4 text-champagne" />{" "}
                  {payload.recipientName}&apos;s Wishlist
                </h2>
                {recipientWishlist.length === 0 ? (
                  <p className="mt-3 text-xs text-sage">
                    {payload.recipientName} hasn&apos;t added wishlist items
                    yet—send them an anonymous message on the Santa Hotline!
                  </p>
                ) : (
                  <ul className="mt-4 space-y-2.5">
                    {recipientWishlist.map((item, idx) => (
                      <li
                        key={`${item.title}-${idx}`}
                        className="rounded-xl border border-champagne/20 bg-forest/50 p-3 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-cream">
                            {item.title}
                          </span>
                          {item.price && (
                            <span className="font-mono text-champagne">
                              {item.price}
                            </span>
                          )}
                        </div>
                        {item.note && (
                          <p className="mt-1 text-[11px] text-sage">
                            {item.note}
                          </p>
                        )}
                        {item.url && (
                          <a
                            href={item.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mt-1.5 inline-flex items-center gap-1 font-mono text-[11px] text-champagne underline"
                          >
                            View link <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              {/* Encrypted Santa Hotline */}
              <section className="rounded-3xl border border-champagne/35 bg-pine-deep/85 p-6 shadow-xl">
                <h2 className="flex items-center gap-2 font-serif-editorial text-xl font-semibold text-cream">
                  <MessageSquareHeart className="h-4 w-4 text-champagne" />{" "}
                  Santa Hotline (Encrypted)
                </h2>
                <p className="mt-1 text-xs text-sage">
                  Ask {payload.recipientName} for sizing or shipping info
                  anonymously (X25519 sealed).
                </p>

                <form
                  onSubmit={sendHotlineMessage}
                  className="mt-3 flex gap-2"
                >
                  <input
                    type="text"
                    placeholder={`Message ${payload.recipientName} anonymously...`}
                    value={hotlineText}
                    onChange={(e) => setHotlineText(e.target.value)}
                    className="w-full rounded-xl border border-champagne/25 bg-forest/60 px-3 py-2 text-xs text-cream outline-none focus:border-champagne"
                  />
                  <button
                    type="submit"
                    disabled={hotlineSending || !recipientBoxPk}
                    aria-label="Send encrypted Hotline message"
                    className="flex shrink-0 items-center gap-1 rounded-xl bg-xmas-red px-3.5 py-2 text-xs font-semibold text-cream hover:bg-burgundy disabled:opacity-40"
                  >
                    <Send className="h-3.5 w-3.5" />
                  </button>
                </form>

                {hotlineNotice && (
                  <p className="mt-2 font-mono text-[11px] text-champagne">
                    {hotlineNotice}
                  </p>
                )}

                {inboxMsgs.length > 0 && (
                  <div className="mt-4 space-y-2 border-t border-champagne/20 pt-3">
                    <p className="font-mono text-[10px] uppercase tracking-widest text-champagne">
                      Messages from Your Secret Santa
                    </p>
                    {inboxMsgs.map((m) => (
                      <div
                        key={m.id}
                        className="rounded-xl border border-champagne/25 bg-forest/45 px-3 py-2 text-xs text-cream"
                      >
                        {m.text}
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          )}
        </div>
      )}
    </main>
  );
}
