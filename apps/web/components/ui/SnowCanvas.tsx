"use client";

import { useEffect, useRef } from "react";

interface Flake {
  x: number;
  y: number;
  r: number;
  speedY: number;
  driftX: number;
  alpha: number;
  layer: 0 | 1 | 2;
  gold: boolean;
}

export function SnowCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (prefersReduced) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const flakeCount = width < 640 ? 48 : width < 1280 ? 85 : 120;
    const flakes: Flake[] = Array.from({ length: flakeCount }, () => {
      const layer = (Math.floor(Math.random() * 3) as 0 | 1 | 2);
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        r: layer === 0 ? 0.9 : layer === 1 ? 1.4 : 2.1,
        speedY: (layer + 1) * 0.35 + Math.random() * 0.3,
        driftX: (Math.random() - 0.5) * 0.3,
        alpha: layer === 0 ? 0.16 : layer === 1 ? 0.28 : 0.45,
        layer,
        gold: false,
      };
    });

    let lastScrollY = window.scrollY;
    let scrollVelocity = 0;
    const onScroll = () => {
      const next = window.scrollY;
      scrollVelocity = Math.max(-18, Math.min(18, (next - lastScrollY) * 0.15));
      lastScrollY = next;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", resize);

    let rafId = 0;
    let running = !document.hidden;

    const onVisibility = () => {
      running = !document.hidden;
      if (running) rafId = requestAnimationFrame(tick);
    };
    document.addEventListener("visibilitychange", onVisibility);

    const tick = () => {
      if (!running) return;
      ctx.clearRect(0, 0, width, height);
      scrollVelocity *= 0.92;

      for (const f of flakes) {
        const layerFactor = (f.layer + 1) * 0.5;
        f.y += f.speedY + Math.abs(scrollVelocity) * layerFactor * 0.6;
        f.x += f.driftX + scrollVelocity * layerFactor * 0.12;

        if (f.y > height + 6) {
          f.y = -6;
          f.x = Math.random() * width;
        }
        if (f.x > width + 6) f.x = -6;
        if (f.x < -6) f.x = width + 6;

        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = f.gold
          ? `rgba(245, 196, 81, ${f.alpha})`
          : `rgba(250, 243, 224, ${f.alpha})`;
        ctx.fill();
      }

      rafId = requestAnimationFrame(tick);
    };

    if (running) rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-10"
    />
  );
}
