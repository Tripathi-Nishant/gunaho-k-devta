"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Volume2, VolumeX } from "lucide-react";
import {
  isSoundEnabled,
  playSleighChime,
  setSoundEnabled,
} from "@/lib/festiveFx";

function getDaysUntilChristmas(): number {
  const now = new Date();
  const year =
    now.getMonth() === 11 && now.getDate() > 25
      ? now.getFullYear() + 1
      : now.getFullYear();
  const xmas = new Date(year, 11, 25);
  const diff = xmas.getTime() - now.getTime();
  return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
}

export function FestiveHeader() {
  const [soundOn, setSoundOn] = useState(false);
  const [daysLeft, setDaysLeft] = useState<number | null>(null);

  useEffect(() => {
    setSoundOn(isSoundEnabled());
    setDaysLeft(getDaysUntilChristmas());
  }, []);

  const toggleSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    setSoundEnabled(next);
    if (next) playSleighChime(true);
  };

  return (
    <header className="fixed inset-x-0 top-0 z-40 border-b border-parchment/10 bg-night/80 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-6">
        <Link
          href="/"
          className="flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.24em] text-parchment transition hover:text-brass"
        >
          <span className="h-2 w-2 rounded-full bg-crimson" />
          <span>North Pole</span>
          <span className="hidden text-frost/40 sm:inline">·</span>
          <span className="hidden text-frost/70 sm:inline">
            Postal Protocol
          </span>
        </Link>

        <nav
          aria-label="Primary navigation"
          className="flex items-center gap-6 font-mono text-[11px] uppercase tracking-[0.18em] text-frost"
        >
          <Link href="/how-it-works" className="hidden transition hover:text-parchment sm:inline">
            Academy
          </Link>
          <Link href="/verify" className="hidden transition hover:text-parchment sm:inline">
            Ledger
          </Link>
          <Link href="/demo" className="transition hover:text-brass">
            Demo
          </Link>
          <Link
            href="/create"
            className="border border-brass/40 px-3 py-1 text-brass transition hover:border-brass hover:bg-brass/10"
          >
            Open Workshop
          </Link>
          {daysLeft !== null && (
            <span className="hidden border-l border-parchment/10 pl-4 text-frost/60 md:inline">
              {daysLeft === 0 ? "DEC 25" : `T-${daysLeft}D`}
            </span>
          )}
          <button
            type="button"
            onClick={toggleSound}
            aria-label={soundOn ? "Mute chimes" : "Enable chimes"}
            className="text-frost/70 transition hover:text-brass"
          >
            {soundOn ? (
              <Volume2 className="h-3.5 w-3.5 text-pine" />
            ) : (
              <VolumeX className="h-3.5 w-3.5" />
            )}
          </button>
        </nav>
      </div>
    </header>
  );
}
