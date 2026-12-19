"use client";

import { useState } from "react";
import { commitEntropy, hashString, randomHex } from "@santa/core";
import { Sparkles } from "lucide-react";

interface SnowGlobeShakeProps {
  onEntropyReady: (entropyHex: string, commitHex: string) => void;
}

export function SnowGlobeShake({ onEntropyReady }: SnowGlobeShakeProps) {
  const [samples, setSamples] = useState<string[]>([]);
  const [commitHex, setCommitHex] = useState<string | null>(null);
  const progress = Math.min(100, Math.round((samples.length / 18) * 100));

  const recordSample = (x: number, y: number) => {
    if (commitHex) return;
    setSamples((prev) => {
      const next = [...prev, `${Math.round(x)}:${Math.round(y)}:${performance.now()}`];
      if (next.length >= 18) {
        const mixed = hashString(`${next.join("|")}||${randomHex(32)}`);
        const commit = commitEntropy(mixed);
        setCommitHex(commit);
        onEntropyReady(mixed, commit);
      }
      return next;
    });
  };

  return (
    <div className="rounded-xl border border-brass/25 bg-night/70 p-4 text-center">
      <div
        onMouseMove={(e) => recordSample(e.clientX, e.clientY)}
        onTouchMove={(e) => {
          const t = e.touches[0];
          if (t) recordSample(t.clientX, t.clientY);
        }}
        className="mx-auto flex h-28 w-28 cursor-grab flex-col items-center justify-center rounded-full border-2 border-brass/40 bg-gradient-to-b from-ink to-night shadow-inner select-none"
      >
        <Sparkles
          className={`h-6 w-6 ${commitHex ? "text-pine" : "text-brass"}`}
        />
        <span className="mt-1 font-mono text-[11px] text-parchment">
          {commitHex ? "100%" : `${progress}%`}
        </span>
      </div>
      <p className="mt-3 font-mono text-[11px] text-frost">
        {commitHex
          ? `Committed: ${commitHex.slice(0, 16)}...`
          : "Swirl cursor inside the Snow Globe to mix entropy"}
      </p>
    </div>
  );
}
