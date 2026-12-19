"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Bell, Volume2, VolumeX, Sparkles } from "lucide-react";
import {
  burstFestiveConfetti,
  isSoundEnabled,
  playSleighChime,
  setSoundEnabled,
} from "@/lib/festiveFx";

const BULB_COLORS = [
  "#F5C451",
  "#D92638",
  "#10B981",
  "#93C5FD",
  "#F5C451",
  "#D92638",
  "#10B981",
  "#FAF3E0",
  "#F5C451",
  "#D92638",
  "#10B981",
  "#93C5FD",
  "#F5C451",
  "#D92638",
  "#10B981",
  "#FAF3E0",
];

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
    if (next) {
      playSleighChime(true);
    }
  };

  const ringBell = () => {
    playSleighChime(true);
    burstFestiveConfetti();
  };

  return (
    <>
      {/* Twinkling Winter Fairy Lights */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 z-40 flex justify-between px-3 sm:px-8"
      >
        <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-brass/35 to-transparent" />
        {BULB_COLORS.map((color, i) => (
          <span
            key={i}
            className={`animate-twinkle relative mt-0.5 h-2 w-2 rounded-full ${
              i > 9 ? "hidden sm:inline-block" : "inline-block"
            }`}
            style={{
              backgroundColor: color,
              boxShadow: `0 0 10px ${color}, 0 0 20px ${color}`,
              animationDelay: `${(i % 5) * 0.45}s`,
            }}
          />
        ))}
      </div>

      {/* Top Floating Festive Bar */}
      <header className="fixed inset-x-0 top-3 z-40 mx-auto flex max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link
          href="/"
          className="flex items-center gap-2 rounded-full border border-brass/25 bg-ink/80 px-3.5 py-1.5 font-mono text-[11px] uppercase tracking-[0.2em] text-parchment backdrop-blur-md transition hover:border-brass"
        >
          <Sparkles className="h-3.5 w-3.5 text-brass" />
          <span className="hidden sm:inline">North Pole</span>
          <span className="text-brass">2026</span>
        </Link>

        <div className="flex items-center gap-2">
          {daysLeft !== null && (
            <button
              type="button"
              onClick={ringBell}
              title="Ring the Sleigh Bell!"
              className="flex items-center gap-1.5 rounded-full border border-brass/30 bg-ink/80 px-3.5 py-1.5 font-mono text-[11px] text-brass backdrop-blur-md transition hover:border-brass hover:bg-brass/10"
            >
              <Bell className="h-3 w-3" />
              {daysLeft === 0
                ? "Christmas Day!"
                : `${daysLeft}d to Christmas`}
            </button>
          )}

          <button
            type="button"
            onClick={toggleSound}
            aria-label={soundOn ? "Mute sleigh chimes" : "Enable sleigh chimes"}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-parchment/15 bg-ink/80 text-frost backdrop-blur-md transition hover:border-brass hover:text-brass"
          >
            {soundOn ? (
              <Volume2 className="h-3.5 w-3.5 text-pine" />
            ) : (
              <VolumeX className="h-3.5 w-3.5" />
            )}
          </button>
        </div>
      </header>
    </>
  );
}
