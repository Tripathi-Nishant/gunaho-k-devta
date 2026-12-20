"use client";

import { useEffect, useRef } from "react";

interface SnowParticle {
  x: number;
  y: number;
  size: number;
  speedY: number;
  driftPhase: number;
  driftSpeed: number;
  driftAmp: number;
  rotation: number;
  rotSpeed: number;
  alpha: number;
  glowing: boolean;
  crystalline: boolean;
}

export function WinterSnowCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (media.matches) return;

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
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const count = width < 640 ? 45 : width < 1024 ? 75 : 110;
    const particles: SnowParticle[] = Array.from({ length: count }, (_, idx) => {
      const glowing = idx % 7 === 0;
      const crystalline = idx % 5 === 0 && !glowing;
      const size = glowing
        ? 2.4 + Math.random() * 1.6
        : crystalline
          ? 3.2 + Math.random() * 2.0
          : 1.3 + Math.random() * 2.4;

      return {
        x: Math.random() * width,
        y: Math.random() * height,
        size,
        speedY: 0.45 + Math.random() * 0.95 + (size > 2.6 ? 0.2 : 0),
        driftPhase: Math.random() * Math.PI * 2,
        driftSpeed: 0.008 + Math.random() * 0.012,
        driftAmp: 0.35 + Math.random() * 0.55,
        rotation: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.018,
        alpha: glowing ? 0.65 + Math.random() * 0.25 : 0.4 + Math.random() * 0.45,
        glowing,
        crystalline,
      };
    });

    let lastScrollY = window.scrollY;
    let scrollVelocity = 0;
    const onScroll = () => {
      const next = window.scrollY;
      scrollVelocity = Math.max(-14, Math.min(14, (next - lastScrollY) * 0.14));
      lastScrollY = next;
    };

    let rafId = 0;
    let running = !document.hidden;

    const drawCrystal = (p: SnowParticle) => {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);
      ctx.strokeStyle = `rgba(255, 255, 255, ${p.alpha})`;
      ctx.lineWidth = 0.95;
      const r = p.size * 1.45;
      for (let i = 0; i < 3; i++) {
        ctx.rotate(Math.PI / 3);
        ctx.beginPath();
        ctx.moveTo(-r, 0);
        ctx.lineTo(r, 0);
        ctx.stroke();
      }
      ctx.restore();
    };

    const tick = () => {
      if (!running) return;
      ctx.clearRect(0, 0, width, height);
      scrollVelocity *= 0.92;

      for (const p of particles) {
        p.driftPhase += p.driftSpeed;
        p.rotation += p.rotSpeed;
        p.y += p.speedY + Math.abs(scrollVelocity) * 0.28;
        p.x += Math.sin(p.driftPhase) * p.driftAmp + scrollVelocity * 0.08;

        if (p.y > height + 10) {
          p.y = -10;
          p.x = Math.random() * width;
        }
        if (p.x > width + 10) p.x = -10;
        if (p.x < -10) p.x = width + 10;

        if (p.glowing) {
          const grad = ctx.createRadialGradient(
            p.x,
            p.y,
            0,
            p.x,
            p.y,
            p.size * 4
          );
          grad.addColorStop(0, `rgba(255, 255, 255, ${p.alpha})`);
          grad.addColorStop(0.45, `rgba(213, 174, 104, ${p.alpha * 0.45})`);
          grad.addColorStop(1, "rgba(213, 174, 104, 0)");
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * 4, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.crystalline) {
          drawCrystal(p);
        } else {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(255, 255, 255, ${p.alpha})`;
          ctx.fill();
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    const onVisibility = () => {
      running = !document.hidden;
      if (running) {
        cancelAnimationFrame(rafId);
        rafId = requestAnimationFrame(tick);
      }
    };

    const onMotionChange = () => {
      if (media.matches) {
        running = false;
        cancelAnimationFrame(rafId);
        ctx.clearRect(0, 0, width, height);
      }
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", onVisibility);
    media.addEventListener("change", onMotionChange);

    if (running) rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVisibility);
      media.removeEventListener("change", onMotionChange);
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
