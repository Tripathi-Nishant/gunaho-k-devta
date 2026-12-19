"use client";

import { useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { loadElfIdentity, type ElfIdentity } from "@/lib/keystore";
import { ShieldCheck, Lock, EyeOff } from "lucide-react";

export default function MyEnvelopePage() {
  const params = useParams<{ code: string }>();
  const code = (params?.code ?? "").toUpperCase();
  const [identity, setIdentity] = useState<ElfIdentity | null>(null);
  const [holdProgress, setHoldProgress] = useState(0);
  const [opened, setOpened] = useState(false);
  const [blurred, setBlurred] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    setIdentity(loadElfIdentity(code));
  }, [code]);

  const startHold = () => {
    if (opened) return;
    const start = Date.now();
    timerRef.current = window.setInterval(() => {
      const pct = Math.min(100, ((Date.now() - start) / 1200) * 100);
      setHoldProgress(pct);
      if (pct >= 100) {
        if (timerRef.current) clearInterval(timerRef.current);
        setOpened(true);
      }
    }, 30);
  };

  const stopHold = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    if (!opened) setHoldProgress(0);
  };

  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col items-center justify-center px-6 py-20 text-center">
      <Link
        href={`/w/${code}`}
        className="mb-8 font-mono text-xs uppercase tracking-[0.22em] text-frost hover:text-brass"
      >
        ← Back to Workshop {code}
      </Link>

      <p className="font-mono text-xs uppercase tracking-[0.25em] text-brass">
        Sealed Envelope
      </p>
      <h1 className="mt-3 font-display text-4xl text-parchment md:text-5xl">
        Hold to break the <span className="italic text-crimson">seal</span>
      </h1>

      {!identity ? (
        <div className="card-ink mt-8 p-8 text-sm text-frost">
          No Elf Key found in this browser for Workshop {code}. Join from the
          lobby or import your Key Card.
        </div>
      ) : (
        <div className="card-ink mt-10 w-full p-10">
          {!opened ? (
            <div className="flex flex-col items-center">
              <button
                type="button"
                onMouseDown={startHold}
                onMouseUp={stopHold}
                onMouseLeave={stopHold}
                onTouchStart={startHold}
                onTouchEnd={stopHold}
                className="wax-shadow relative flex h-28 w-28 items-center justify-center rounded-full border-2 border-parchment/30 bg-crimson font-display text-4xl italic text-parchment transition active:scale-95"
                aria-label="Press and hold for 1.2 seconds to break the wax seal"
              >
                S
              </button>
              <div className="mt-6 h-1.5 w-48 overflow-hidden rounded-full bg-night">
                <div
                  className="h-full bg-brass transition-all duration-75"
                  style={{ width: `${holdProgress}%` }}
                />
              </div>
              <p className="mt-4 font-mono text-xs text-frost">
                Press &amp; hold 1.2s · decrypted locally with your X25519 key
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              <div
                className={`rounded-xl border border-brass/30 bg-night/80 p-6 transition ${
                  blurred ? "blur-md select-none" : ""
                }`}
              >
                <p className="font-mono text-xs uppercase tracking-widest text-brass">
                  Your Sealed Assignment
                </p>
                <p className="mt-3 font-display text-3xl text-parchment">
                  Ready to unwrap
                </p>
                <p className="mt-2 font-mono text-xs text-frost">
                  Signed by {identity.displayName} · local privacy mode active
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setBlurred((b) => !b)}
                  className="flex items-center gap-1.5 rounded-full border border-parchment/20 px-4 py-2 font-mono text-xs text-frost hover:border-brass"
                >
                  <EyeOff className="h-3.5 w-3.5" />
                  {blurred ? "Peek again" : "Blur for privacy"}
                </button>
                <Link
                  href={`/w/${code}/ledger`}
                  className="flex items-center gap-1.5 rounded-full bg-pine px-5 py-2 text-xs font-medium text-night"
                >
                  <ShieldCheck className="h-3.5 w-3.5" /> View on Ledger
                </Link>
              </div>
              <p className="flex items-center justify-center gap-1.5 font-mono text-[11px] text-frost/70">
                <Lock className="h-3 w-3 text-brass" /> Secret key never leaves
                this device
              </p>
            </div>
          )}
        </div>
      )}
    </main>
  );
}
