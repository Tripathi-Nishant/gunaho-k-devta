"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, Copy, ArrowRight } from "lucide-react";
import { burstFestiveConfetti, playSleighChime } from "@/lib/festiveFx";

function generateRoomKeyHex(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

const BUDGET_PRESETS = ["$20", "$25", "$50", "$75"];

export default function CreatePage() {
  const [name, setName] = useState("Pinehaven Holiday Exchange");
  const [giftBudget, setGiftBudget] = useState("$25");
  const [giftDate, setGiftDate] = useState("2026-12-25");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<{
    code: string;
    saltCommitment: string;
    inviteUrl: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);
  const [copiedCommit, setCopiedCommit] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/workshops", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, giftBudget, giftDate }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not open Workshop");
        return;
      }
      soundEngine.play("stamp");
      const roomKey = generateRoomKeyHex();
      const inviteUrl = `${window.location.origin}/w/${data.code}#k=${roomKey}`;
      burstFestiveConfetti();
      playSleighChime();
      setCreated({
        code: data.code,
        saltCommitment: data.saltCommitment,
        inviteUrl,
      });
    } catch {
      setError("The telegraph line is down. Try again.");
    } finally {
      setLoading(false);
    }
  };

  const copyLink = async () => {
    if (!created) return;
    await navigator.clipboard.writeText(created.inviteUrl);
    soundEngine.play("click");
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const copyCommit = async () => {
    if (!created) return;
    await navigator.clipboard.writeText(created.saltCommitment);
    soundEngine.play("click");
    setCopiedCommit(true);
    setTimeout(() => setCopiedCommit(false), 1800);
  };

  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col justify-center px-6 pt-28 pb-20">
      <Link
        href="/"
        className="mb-6 font-mono text-xs uppercase tracking-[0.22em] text-champagne hover:text-cream"
      >
        ← Operation North Pole
      </Link>

      <p className="font-mono text-xs uppercase tracking-[0.25em] text-champagne">
        Telegram Dispatch · Head Elf Desk
      </p>
      <h1 className="mt-2 font-serif-editorial text-4xl font-semibold text-cream md:text-5xl">
        Open a{" "}
        <span className="font-script text-5xl font-normal text-champagne md:text-6xl">
          Workshop
        </span>
      </h1>
      <p className="mt-3 text-sm text-sage">
        Set your exchange budget and gift date. Your invite link carries a
        client-only room key in <code className="font-mono text-champagne">#k=</code> so
        the server never sees who drew whom.
      </p>

      {!created ? (
        <form
          onSubmit={onSubmit}
          className="cream-paper mt-8 space-y-6 rounded-3xl border-2 border-champagne p-7 text-pine-deep shadow-2xl sm:p-8"
        >
          <div className="flex items-center justify-between border-b border-champagne/45 pb-4">
            <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-burgundy">
              NORTH POLE TELEGRAPH · FORM 01
            </span>
            <Stamp className="h-5 w-5 text-xmas-red" />
          </div>

          <div>
            <label
              htmlFor="ws-name"
              className="block font-mono text-xs font-semibold uppercase tracking-widest text-pine-deep"
            >
              Workshop Name
            </label>
            <input
              id="ws-name"
              type="text"
              required
              minLength={2}
              maxLength={60}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-2 w-full rounded-xl border border-pine-deep/20 bg-white/80 px-4 py-3 text-sm font-medium text-pine-deep outline-none focus:border-xmas-red"
            />
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label
                htmlFor="ws-budget"
                className="block font-mono text-xs font-semibold uppercase tracking-widest text-pine-deep"
              >
                Gift Budget
              </label>
              <input
                id="ws-budget"
                type="text"
                required
                value={giftBudget}
                onChange={(e) => setGiftBudget(e.target.value)}
                className="mt-2 w-full rounded-xl border border-pine-deep/20 bg-white/80 px-4 py-3 text-sm font-medium text-pine-deep outline-none focus:border-xmas-red"
              />
              <div className="mt-2 flex flex-wrap gap-1.5">
                {BUDGET_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setGiftBudget(preset)}
                    className={`rounded-full px-2.5 py-0.5 font-mono text-[11px] transition ${
                      giftBudget === preset
                        ? "bg-forest text-cream"
                        : "border border-pine-deep/20 text-pine-deep/75 hover:border-forest"
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label
                htmlFor="ws-date"
                className="block font-mono text-xs font-semibold uppercase tracking-widest text-pine-deep"
              >
                Gift Exchange Date
              </label>
              <div className="relative mt-2">
                <input
                  id="ws-date"
                  type="date"
                  required
                  value={giftDate}
                  onChange={(e) => setGiftDate(e.target.value)}
                  className="w-full rounded-xl border border-pine-deep/20 bg-white/80 px-4 py-3 text-sm font-medium text-pine-deep outline-none focus:border-xmas-red"
                />
              </div>
              <p className="mt-2 flex items-center gap-1 text-[11px] text-pine-deep/70">
                <Calendar className="h-3 w-3 text-forest" /> Reveal Day opens
                after gifts are exchanged.
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-champagne/60 bg-forest/8 p-4 text-xs text-pine-deep/85">
            <p className="flex items-center gap-1.5 font-semibold text-forest">
              <ShieldCheck className="h-4 w-4" /> Protocol Rules Included
            </p>
            <p className="mt-1 leading-relaxed">
              Off-limits pairs can be configured in the Lobby before doors lock.
              Private wishlists, Santa Hotline, and leak-free Fresh Season /
              Rescue Auction dropout handling are enabled automatically.
            </p>
          </div>

          {error && (
            <p className="rounded-xl border border-xmas-red/40 bg-xmas-red/10 px-4 py-2.5 text-sm font-medium text-xmas-red">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="wax-shadow w-full rounded-full bg-xmas-red py-3.5 text-sm font-semibold text-cream transition hover:bg-burgundy disabled:opacity-50"
          >
            {loading
              ? "Stamping Workshop ticket..."
              : "Create Workshop & Stamp Ticket"}
          </button>
        </form>
      ) : (
        <div className="cream-paper mt-8 space-y-6 rounded-3xl border-2 border-champagne p-8 text-pine-deep shadow-2xl">
          <div className="flex items-center justify-between border-b border-champagne/45 pb-4">
            <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-widest text-forest">
              <Sparkles className="h-4 w-4 text-xmas-red" /> Workshop Ticket
              Issued
            </span>
            <span className="rounded-full bg-pine-deep px-3.5 py-1 font-mono text-base font-bold text-champagne">
              {created.code}
            </span>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-burgundy">
                Salt Commitment (published before draw)
              </p>
              <button
                type="button"
                onClick={copyCommit}
                className="font-mono text-[11px] text-forest underline"
              >
                {copiedCommit ? "Copied" : "Copy hash"}
              </button>
            </div>
            <p className="break-all rounded-xl border border-pine-deep/15 bg-white/70 px-3.5 py-2.5 font-mono text-xs text-pine-deep">
              {created.saltCommitment}
            </p>
          </div>

          <div className="space-y-2">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-burgundy">
              Invite Link (room key stays in #k= fragment — server never sees it)
            </p>
            <div className="flex gap-2">
              <input
                readOnly
                value={created.inviteUrl}
                aria-label="Workshop invite URL"
                className="w-full rounded-xl border border-pine-deep/20 bg-white/80 px-3 py-2.5 font-mono text-xs text-pine-deep"
              />
              <button
                type="button"
                onClick={copyLink}
                className="flex shrink-0 items-center gap-1.5 rounded-xl bg-forest px-4 py-2 text-xs font-semibold text-cream hover:bg-pine-deep"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-champagne" /> Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" /> Copy
                  </>
                )}
              </button>
            </div>
          </div>

          <a
            href={created.inviteUrl}
            className="wax-shadow flex w-full items-center justify-center gap-2 rounded-full bg-xmas-red py-3.5 text-sm font-semibold text-cream transition hover:bg-burgundy"
          >
            Enter Workshop Lobby <ArrowRight className="h-4 w-4" />
          </a>
        </div>
      )}
    </main>
  );
}
