"use client";

import { KeyRound, Sparkles, ShieldCheck, Award, Gavel, Flame } from "lucide-react";

const RANKS = [
  { name: "Apprentice Elf", minXp: 0 },
  { name: "Toy Maker", minXp: 100 },
  { name: "Gift Wrangler", minXp: 250 },
  { name: "Head Elf", minXp: 500 },
  { name: "Santa's Right Hand", minXp: 900 },
];

interface BadgeShowcaseProps {
  xp: number;
  heroPoints: number;
  entropyRevealed: boolean;
  workshopStatus: string;
  epoch: number;
  isAuctionWinner: boolean;
}

export function BadgeShowcase({
  xp,
  heroPoints,
  entropyRevealed,
  workshopStatus,
  epoch,
  isAuctionWinner,
}: BadgeShowcaseProps) {
  let currentRank = RANKS[0]!;
  let nextRank: (typeof RANKS)[number] | null = RANKS[1]!;

  for (let i = 0; i < RANKS.length; i++) {
    if (xp >= RANKS[i]!.minXp) {
      currentRank = RANKS[i]!;
      nextRank = RANKS[i + 1] ?? null;
    }
  }

  const pct = nextRank
    ? Math.min(
        100,
        Math.round(
          ((xp - currentRank.minXp) / (nextRank.minXp - currentRank.minXp)) *
            100
        )
      )
    : 100;

  const badges = [
    { label: "First Key", unlocked: true, icon: KeyRound },
    { label: "Snow Globe Shaker", unlocked: entropyRevealed, icon: Sparkles },
    {
      label: "Sealed & Delivered",
      unlocked: workshopStatus === "SEALED" || workshopStatus === "REVEAL_DAY",
      icon: ShieldCheck,
    },
    { label: "Season Survivor", unlocked: epoch > 1, icon: Flame },
    { label: "Hero of the Hour", unlocked: isAuctionWinner, icon: Gavel },
    {
      label: "Certified Fair",
      unlocked: workshopStatus === "SEALED" || workshopStatus === "REVEAL_DAY",
      icon: Award,
    },
  ];

  return (
    <div className="card-ink p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-widest text-zinc-500">
            Elf Rank &amp; Progression
          </p>
          <p className="mt-0.5 text-lg font-semibold text-white">
            {currentRank.name}
          </p>
        </div>
        <div className="font-mono text-xs text-zinc-400">
          <strong className="text-amber-400">{xp} XP</strong> ·{" "}
          <strong className="text-emerald-400">{heroPoints} HP</strong>
        </div>
      </div>

      <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-black">
        <div
          className="h-full bg-amber-400 transition-all duration-500"
          style={{ width: `${pct}%` }}
        />
      </div>
      {nextRank && (
        <p className="mt-1.5 font-mono text-[10px] text-zinc-500">
          {nextRank.minXp - xp} XP to {nextRank.name}
        </p>
      )}

      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
        {badges.map((b) => {
          const Icon = b.icon;
          return (
            <div
              key={b.label}
              className={`flex items-center gap-2 rounded-lg border px-2.5 py-2 font-mono text-[11px] ${
                b.unlocked
                  ? "border-emerald-500/30 bg-emerald-500/5 text-emerald-300"
                  : "border-white/5 bg-black/50 text-zinc-600"
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{b.label}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
