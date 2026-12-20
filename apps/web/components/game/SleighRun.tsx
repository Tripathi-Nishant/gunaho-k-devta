"use client";

import { useEffect, useRef, useState } from "react";

export function SleighRun() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const jumpRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let y = 100;
    let vy = 0;
    let chimneyX = 480;
    let chimneyH = 34;
    let currentScore = 0;
    let isDead = false;
    let rafId = 0;

    const reset = () => {
      y = 100;
      vy = 0;
      chimneyX = 480;
      chimneyH = 28 + Math.random() * 24;
      currentScore = 0;
      isDead = false;
      setScore(0);
      setGameOver(false);
    };

    jumpRef.current = () => {
      if (isDead) {
        reset();
        return;
      }
      if (y >= 98) vy = -8.5;
    };

    const tick = () => {
      ctx.clearRect(0, 0, 480, 140);
      ctx.fillStyle = "#1D3028";
      ctx.fillRect(0, 0, 480, 140);

      // Snow ground line
      ctx.strokeStyle = "rgba(213, 174, 104, 0.45)";
      ctx.beginPath();
      ctx.moveTo(0, 122);
      ctx.lineTo(480, 122);
      ctx.stroke();

      if (!isDead) {
        vy += 0.48;
        y = Math.min(100, y + vy);
        chimneyX -= 4.2;
        if (chimneyX < -24) {
          chimneyX = 480 + Math.random() * 90;
          chimneyH = 26 + Math.random() * 26;
          currentScore += 1;
          setScore(currentScore);
          setBest((prev) => Math.max(prev, currentScore));
        }

        if (chimneyX < 74 && chimneyX + 22 > 50 && y + 18 > 122 - chimneyH) {
          isDead = true;
          setGameOver(true);
        }
      }

      // Sleigh
      ctx.fillStyle = "#D5AE68";
      ctx.fillRect(50, y, 24, 14);
      ctx.fillStyle = "#A9232D";
      ctx.fillRect(54, y - 5, 14, 6);

      // Chimney
      ctx.fillStyle = "#A9232D";
      ctx.fillRect(chimneyX, 122 - chimneyH, 22, chimneyH);
      ctx.fillStyle = "#F6F0DE";
      ctx.fillRect(chimneyX - 2, 122 - chimneyH, 26, 4);

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <div className="rounded-2xl border border-champagne/30 bg-pine-deep/85 p-5 shadow-xl">
      <div className="mb-3 flex items-center justify-between font-mono text-xs">
        <span className="uppercase tracking-widest text-champagne">
          Sleigh Run · Lobby Mini-Game
        </span>
        <span className="text-sage">
          Score <strong className="text-cream">{score}</strong> · Best{" "}
          <strong className="text-champagne">{best}</strong>
        </span>
      </div>
      <canvas
        ref={canvasRef}
        width={480}
        height={140}
        onClick={() => jumpRef.current?.()}
        className="w-full cursor-pointer rounded-xl border border-champagne/25"
      />
      <div className="mt-2.5 flex items-center justify-between font-mono text-[11px] text-sage">
        <span>Click canvas or tap Jump while waiting for Elves</span>
        <button
          type="button"
          onClick={() => jumpRef.current?.()}
          className="rounded-full border border-champagne/50 px-3.5 py-1 text-champagne hover:bg-champagne/15"
        >
          {gameOver ? "Play Again" : "Jump"}
        </button>
      </div>
    </div>
  );
}
