"use client";

import { Award } from "lucide-react";

interface NiceListMeterProps {
  passedTicks: number;
  totalTicks: number;
}

export function NiceListMeter({ passedTicks, totalTicks }: NiceListMeterProps) {
  const pct = totalTicks > 0 ? Math.round((passedTicks / totalTicks) * 100) : 0;
  const certified = passedTicks === totalTicks && totalTicks > 0;

  return (
    <div className="cream-paper rounded-3xl border-2 border-champagne p-6 text-pine-deep shadow-xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.22em] text-burgundy">
            Fairness Meter · The Nice List
          </p>
          <p className="mt-1 font-serif-editorial text-3xl font-semibold text-pine-deep">
            {pct}% Verified
          </p>
        </div>
        {certified && (
          <span className="flex items-center gap-2 rounded-full border border-forest bg-forest px-4 py-1.5 font-mono text-xs font-semibold uppercase tracking-widest text-champagne">
            <Award className="h-4 w-4" /> Certified Fair
          </span>
        )}
      </div>
      <div className="mt-4 h-3 w-full overflow-hidden rounded-full bg-pine-deep/15">
        <div
          className={`h-full transition-all duration-500 ${
            certified
              ? "bg-gradient-to-r from-forest to-champagne"
              : "bg-xmas-red"
          }`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
