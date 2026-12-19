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
    <div className="card-ink p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.22em] text-brass">
            Fairness Meter · The Nice List
          </p>
          <p className="mt-1 font-display text-2xl text-parchment">
            {pct}% Verified
          </p>
        </div>
        {certified && (
          <span className="flex items-center gap-2 rounded-full border border-pine bg-pine/15 px-4 py-1.5 font-mono text-xs uppercase tracking-widest text-pine">
            <Award className="h-4 w-4" /> Certified Fair
          </span>
        )}
      </div>
      <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-night">
        <div
          className={`h-full transition-all duration-500 ${
            certified ? "bg-pine" : "bg-brass"
          }`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
