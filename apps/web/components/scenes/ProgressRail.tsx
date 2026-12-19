"use client";

import { useEffect, useState } from "react";

const SCENES = [
  { id: "scene-01", label: "01 / 06 · THE HAT" },
  { id: "scene-02", label: "02 / 06 · SEAL" },
  { id: "scene-03", label: "03 / 06 · SHUFFLE" },
  { id: "scene-04", label: "04 / 06 · PROVE" },
  { id: "scene-05", label: "05 / 06 · COLLAPSE" },
  { id: "scene-06", label: "06 / 06 · PLAY" },
];

export function ProgressRail() {
  const [progress, setProgress] = useState(0);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    const onScroll = () => {
      const doc = document.documentElement;
      const max = doc.scrollHeight - window.innerHeight;
      const ratio = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      setProgress(ratio);

      let found = 0;
      for (let i = 0; i < SCENES.length; i++) {
        const el = document.getElementById(SCENES[i]!.id);
        if (el) {
          const rect = el.getBoundingClientRect();
          if (rect.top <= window.innerHeight * 0.45) {
            found = i;
          }
        }
      }
      setActiveIndex(found);
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <>
      <div
        aria-hidden="true"
        className="pointer-events-none fixed left-4 top-1/2 z-40 hidden -translate-y-1/2 flex-col items-center gap-3 md:flex"
      >
        <div className="relative h-48 w-px bg-parchment/15">
          <div
            className="w-px bg-brass transition-all duration-150"
            style={{ height: `${progress * 100}%` }}
          />
          {SCENES.map((scene, i) => {
            const filled = i <= activeIndex;
            return (
              <span
                key={scene.id}
                className={`absolute left-1/2 h-2 w-2 -translate-x-1/2 rounded-full border transition-colors ${
                  filled
                    ? "border-brass bg-brass"
                    : "border-parchment/25 bg-night"
                }`}
                style={{ top: `${(i / (SCENES.length - 1)) * 100}%` }}
              />
            );
          })}
        </div>
      </div>

      <div
        aria-live="polite"
        className="pointer-events-none fixed bottom-6 right-6 z-40 hidden rounded-full border border-parchment/15 bg-ink/85 px-4 py-1.5 font-mono text-[11px] uppercase tracking-[0.2em] text-brass backdrop-blur md:block"
      >
        {SCENES[activeIndex]?.label}
      </div>
    </>
  );
}
