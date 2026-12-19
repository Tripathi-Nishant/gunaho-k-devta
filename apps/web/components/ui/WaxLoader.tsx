"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

export function WaxLoader() {
  const [progress, setProgress] = useState(0);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (prefersReduced) {
      setDone(true);
      return;
    }

    let current = 0;
    const interval = setInterval(() => {
      current = Math.min(100, current + Math.floor(Math.random() * 18) + 12);
      setProgress(current);
      if (current >= 100) {
        clearInterval(interval);
        if (document.fonts && document.fonts.ready) {
          document.fonts.ready.then(() => {
            setTimeout(() => setDone(true), 220);
          });
        } else {
          setTimeout(() => setDone(true), 220);
        }
      }
    }, 65);

    return () => clearInterval(interval);
  }, []);

  const scale = 0.65 + (progress / 100) * 0.35;

  return (
    <AnimatePresence>
      {!done && (
        <motion.div
          initial={{ y: 0 }}
          exit={{ y: "-100%" }}
          transition={{ duration: 0.7, ease: [0.76, 0, 0.24, 1] }}
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-night"
          aria-live="polite"
          aria-label="Sealing envelopes"
        >
          <div className="relative mb-6 flex h-24 w-24 items-center justify-center">
            <motion.div
              animate={{ scale }}
              transition={{ duration: 0.15 }}
              className="wax-shadow flex h-20 w-20 items-center justify-center rounded-full border-2 border-parchment/25 bg-crimson"
            >
              <span className="font-display text-2xl italic text-parchment">
                S
              </span>
            </motion.div>
            <svg
              className="absolute inset-0 h-24 w-24 -rotate-90"
              viewBox="0 0 100 100"
            >
              <circle
                cx="50"
                cy="50"
                r="46"
                fill="none"
                stroke="rgba(217, 164, 65, 0.18)"
                strokeWidth="2"
              />
              <circle
                cx="50"
                cy="50"
                r="46"
                fill="none"
                stroke="#D9A441"
                strokeWidth="2"
                strokeDasharray={289}
                strokeDashoffset={289 - (289 * progress) / 100}
                strokeLinecap="round"
              />
            </svg>
          </div>
          <p className="font-mono text-xs uppercase tracking-[0.25em] text-frost">
            Sealing envelopes
          </p>
          <p className="mt-2 font-mono text-lg tabular-nums text-brass">
            {progress}%
          </p>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
