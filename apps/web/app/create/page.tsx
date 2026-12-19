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

export default function CreatePage() {
  const [name, setName] = useState("North Pole Design Team");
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
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col justify-center px-6 py-20">
      <Link
        href="/"
        className="mb-8 font-mono text-xs uppercase tracking-[0.22em] text-frost hover:text-brass"
      >
        ← Operation North Pole
      </Link>

      <p className="font-mono text-xs uppercase tracking-[0.25em] text-brass">
        Telegram Dispatch
      </p>
      <h1 className="mt-3 font-display text-4xl text-parchment md:text-5xl">
        Open a <span className="italic text-brass">Workshop</span>
      </h1>

      {!created ? (
        <form onSubmit={onSubmit} className="card-ink mt-8 space-y-6 p-8">
          <div>
            <label
              htmlFor="ws-name"
              className="block font-mono text-xs uppercase tracking-widest text-frost"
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
              className="mt-2 w-full rounded-lg border border-parchment/15 bg-night px-4 py-3 text-parchment outline-none focus:border-brass"
            />
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label
                htmlFor="ws-budget"
                className="block font-mono text-xs uppercase tracking-widest text-frost"
              >
                Gift Budget
              </label>
              <input
                id="ws-budget"
                type="text"
                required
                value={giftBudget}
                onChange={(e) => setGiftBudget(e.target.value)}
                className="mt-2 w-full rounded-lg border border-parchment/15 bg-night px-4 py-3 text-parchment outline-none focus:border-brass"
              />
            </div>
            <div>
              <label
                htmlFor="ws-date"
                className="block font-mono text-xs uppercase tracking-widest text-frost"
              >
                Gift Date
              </label>
              <input
                id="ws-date"
                type="date"
                required
                value={giftDate}
                onChange={(e) => setGiftDate(e.target.value)}
                className="mt-2 w-full rounded-lg border border-parchment/15 bg-night px-4 py-3 text-parchment outline-none focus:border-brass"
              />
            </div>
          </div>

          {error && (
            <p className="rounded-lg border border-crimson/40 bg-crimson/10 px-4 py-2.5 text-sm text-crimson">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="wax-shadow w-full rounded-full bg-crimson py-3.5 text-sm font-medium text-parchment transition hover:bg-crimson-hover disabled:opacity-50"
          >
            {loading ? "Stamping ticket..." : "Create Workshop & Stamp Ticket"}
          </button>
        </form>
      ) : (
        <div className="card-ink mt-8 space-y-6 border-brass/35 p-8">
          <div className="flex items-center justify-between border-b border-parchment/10 pb-4">
            <span className="font-mono text-xs uppercase tracking-widest text-pine">
              Workshop Ticket Issued
            </span>
            <span className="font-mono text-xl font-bold text-brass">
              {created.code}
            </span>
          </div>

          <div className="space-y-2">
            <p className="font-mono text-[11px] uppercase tracking-widest text-frost">
              Salt Commitment (published before draw)
            </p>
            <p className="break-all rounded bg-night px-3 py-2 font-mono text-xs text-parchment/80">
              {created.saltCommitment}
            </p>
          </div>

          <div className="space-y-2">
            <p className="font-mono text-[11px] uppercase tracking-widest text-frost">
              Invite Link (room key stays in #k= fragment — server never sees
              it)
            </p>
            <div className="flex gap-2">
              <input
                readOnly
                value={created.inviteUrl}
                aria-label="Workshop invite URL"
                className="w-full rounded-lg border border-parchment/15 bg-night px-3 py-2 font-mono text-xs text-brass"
              />
              <button
                type="button"
                onClick={copyLink}
                className="flex shrink-0 items-center gap-1.5 rounded-lg border border-parchment/20 bg-night px-4 py-2 text-xs text-parchment hover:border-brass"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-pine" /> Copied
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
            className="wax-shadow flex w-full items-center justify-center gap-2 rounded-full bg-crimson py-3.5 text-sm font-medium text-parchment transition hover:bg-crimson-hover"
          >
            Enter Workshop Lobby <ArrowRight className="h-4 w-4" />
          </a>
        </div>
      )}
    </main>
  );
}
