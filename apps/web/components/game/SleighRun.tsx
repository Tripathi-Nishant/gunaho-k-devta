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
      ctx.fillStyle = "#0B0D12";
      ctx.fillRect(0, 0, 480, 140);

      // Ground
      ctx.strokeStyle = "rgba(217, 164, 65, 0.35)";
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

        // Collision
        if (chimneyX < 74 && chimneyX + 22 > 50 && y + 18 > 122 - chimneyH) {
          isDead = true;
          setGameOver(true);
        }
      }

      // Sleigh
      ctx.fillStyle = "#D9A441";
      ctx.fillRect(50, y, 24, 14);
      ctx.fillStyle = "#C8283B";
      ctx.fillRect(54, y - 5, 14, 6);

      // Chimney
      ctx.fillStyle = "#C8283B";
      ctx.fillRect(chimneyX, 122 - chimneyH, 22, chimneyH);
      ctx.fillStyle = "#F3E9D2";
      ctx.fillRect(chimneyX - 2, 122 - chimneyH, 26, 4);

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <div className="card-ink p-5">
      <div className="mb-3 flex items-center justify-between font-mono text-xs">
        <span className="uppercase tracking-widest text-brass">
          Sleigh Run · Lobby Mini-Game
        </span>
        <span className="text-frost">
          Score <strong className="text-parchment">{score}</strong> · Best{" "}
          <strong className="text-pine">{best}</strong>
        </span>
      </div>
      <canvas
        ref={canvasRef}
        width={480}
        height={140}
        onClick={() => jumpRef.current?.()}
        className="w-full cursor-pointer rounded-lg border border-parchment/10"
      />
      <div className="mt-2 flex items-center justify-between font-mono text-[11px] text-frost/80">
        <span>Click canvas or tap Jump to leap chimneys</span>
        <button
          type="button"
          onClick={() => jumpRef.current?.()}
          className="rounded border border-brass/40 px-3 py-1 text-brass hover:bg-brass/10"
        >
          {gameOver ? "Play Again" : "Jump"}
        </button>
      </div>
    </div>
  );
}
