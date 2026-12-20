"use client";

import { useState } from "react";
import { commitEntropy, hashString, randomHex } from "@santa/core";
import { Sparkles } from "lucide-react";

interface SnowGlobeShakeProps {
  onEntropyReady: (entropyHex: string, commitHex: string) => void;
}

const GLOBE_FLAKES = [
  { x: "22%", y: "28%", s: 4 },
  { x: "45%", y: "20%", s: 3 },
  { x: "68%", y: "34%", s: 5 },
  { x: "32%", y: "55%", s: 3 },
  { x: "60%", y: "58%", s: 4 },
  { x: "75%", y: "48%", s: 3 },
];

export function SnowGlobeShake({ onEntropyReady }: SnowGlobeShakeProps) {
  const [samples, setSamples] = useState<string[]>([]);
  const [commitHex, setCommitHex] = useState<string | null>(null);
  const progress = Math.min(100, Math.round((samples.length / 18) * 100));

  const recordSample = (x: number, y: number) => {
    if (commitHex) return;
    setSamples((prev) => {
      const next = [
        ...prev,
        `${Math.round(x)}:${Math.round(y)}:${performance.now().toFixed(2)}`,
      ];
      if (next.length >= 18) {
        const mixed = hashString(`${next.join("|")}||${randomHex(32)}`);
        const commit = commitEntropy(mixed);
        setCommitHex(commit);
        onEntropyReady(mixed, commit);
      }
      return next;
    });
  };

  const quickMix = () => {
    if (commitHex) return;
    const mixed = hashString(`tap:${performance.now()}||${randomHex(32)}`);
    const commit = commitEntropy(mixed);
    setSamples(Array.from({ length: 18 }, (_, i) => String(i)));
    setCommitHex(commit);
    onEntropyReady(mixed, commit);
  };

  return (
    <div className="rounded-2xl border border-champagne/35 bg-pine-deep/75 p-4 text-center">
      <div className="mx-auto flex flex-col items-center">
        <div
          onMouseMove={(e) => recordSample(e.clientX, e.clientY)}
          onTouchMove={(e) => {
            const t = e.touches[0];
            if (t) recordSample(t.clientX, t.clientY);
          }}
          onClick={quickMix}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              quickMix();
            }
          }}
          aria-label="Swirl cursor or tap to shake Snow Globe entropy"
          className="relative flex h-32 w-32 cursor-grab flex-col items-center justify-center overflow-hidden rounded-full border-2 border-champagne/65 bg-gradient-to-b from-forest/80 via-pine-deep to-[#0D1A15] shadow-[inset_0_0_24px_rgba(213,174,104,0.22)] select-none"
        >
          {GLOBE_FLAKES.map((f, idx) => (
            <span
              key={idx}
              aria-hidden="true"
              style={{
                left: f.x,
                top: f.y,
                width: f.s,
                height: f.s,
                transform: `translateY(${((samples.length * (idx + 1)) % 14) - 7}px)`,
              }}
              className="pointer-events-none absolute rounded-full bg-cream/75 transition-transform duration-150"
            />
          ))}
          <Sparkles
            className={`relative z-10 h-6 w-6 ${
              commitHex ? "text-champagne" : "text-cream/85"
            }`}
          />
          <span className="relative z-10 mt-1 font-mono text-xs font-semibold text-cream">
            {commitHex ? "100%" : `${progress}%`}
          </span>
        </div>

        {/* Brass pedestal */}
        <div className="-mt-1 h-4 w-20 rounded-b-lg border border-champagne/60 bg-gradient-to-r from-[#9C7838] via-champagne to-[#9C7838]" />
      </div>

      <p className="mt-3 font-mono text-[11px] text-sage">
        {commitHex
          ? `Entropy committed: ${commitHex.slice(0, 18)}...`
          : "Swirl inside the Snow Globe (or tap) to mix 256-bit entropy"}
      </p>
    </div>
  );
}
