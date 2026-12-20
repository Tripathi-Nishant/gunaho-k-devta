"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  Menu,
  Play,
  PlusCircle,
  ShieldCheck,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { soundEngine } from "@/lib/sound";

const LINKS = [
  { href: "/", label: "Story" },
  { href: "/create", label: "Open Workshop", icon: PlusCircle },
  { href: "/verify", label: "The Ledger", icon: ShieldCheck },
  { href: "/how-it-works", label: "Elf Academy", icon: BookOpen },
  { href: "/demo", label: "2-Min Demo", icon: Play },
];

export function AppNavbar() {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [soundOn, setSoundOn] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 28);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const toggleSound = () => {
    setSoundOn(soundEngine.toggle());
  };

  return (
    <header
      className={`fixed inset-x-0 top-0 z-40 transition-all duration-300 ${
        scrolled
          ? "border-b border-champagne/25 bg-pine-deep/92 py-3 shadow-lg backdrop-blur-md"
          : "bg-gradient-to-b from-pine-deep/85 to-transparent py-4"
      }`}
    >
      <nav
        aria-label="Operation North Pole navigation"
        className="mx-auto flex max-w-6xl items-center justify-between px-6"
      >
        <Link
          href="/"
          className="group flex items-center gap-2.5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-champagne"
        >
          <span className="wax-shadow flex h-8 w-8 items-center justify-center rounded-full border border-champagne/60 bg-xmas-red font-serif-editorial text-sm italic font-bold text-cream transition-transform group-hover:scale-105">
            S
          </span>
          <span className="font-serif-editorial text-lg font-semibold tracking-tight text-cream">
            Secret Santa,{" "}
            <span className="font-script text-2xl font-normal text-champagne">
              Sorted
            </span>
          </span>
        </Link>

        <div className="hidden items-center gap-1 md:flex">
          {LINKS.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-full px-3.5 py-2 text-xs font-medium tracking-wide transition ${
                  active
                    ? "border border-champagne/40 bg-forest text-champagne"
                    : "text-cream/85 hover:bg-cream/10 hover:text-cream"
                }`}
              >
                {item.label}
              </Link>
            );
          })}

          <button
            type="button"
            onClick={toggleSound}
            aria-label={soundOn ? "Mute workshop sounds" : "Enable workshop sounds"}
            title={soundOn ? "Sound On" : "Sound Off"}
            className="ml-2 flex h-8 w-8 items-center justify-center rounded-full border border-champagne/30 bg-pine-deep/70 text-champagne transition hover:border-champagne"
          >
            {soundOn ? (
              <Volume2 className="h-3.5 w-3.5" />
            ) : (
              <VolumeX className="h-3.5 w-3.5 opacity-70" />
            )}
          </button>
        </div>

        <div className="flex items-center gap-2 md:hidden">
          <button
            type="button"
            onClick={toggleSound}
            aria-label={soundOn ? "Mute workshop sounds" : "Enable workshop sounds"}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-champagne/30 bg-pine-deep/80 text-champagne"
          >
            {soundOn ? (
              <Volume2 className="h-4 w-4" />
            ) : (
              <VolumeX className="h-4 w-4" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            aria-expanded={mobileOpen}
            aria-label="Toggle menu"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-champagne/35 bg-pine-deep/80 text-cream"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </nav>

      {mobileOpen && (
        <div className="border-t border-champagne/20 bg-pine-deep/98 px-6 py-4 backdrop-blur-md md:hidden">
          <div className="space-y-1.5">
            {LINKS.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium ${
                    active
                      ? "border border-champagne/35 bg-forest text-champagne"
                      : "text-cream/90 hover:bg-forest/70"
                  }`}
                >
                  <Sparkles className="h-3.5 w-3.5 text-champagne" />
                  {item.label}
                </Link>
              );
            })}
          </div>
        </div>
      )}
    </header>
  );
}
