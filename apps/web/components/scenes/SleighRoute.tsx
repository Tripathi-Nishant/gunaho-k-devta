"use client";

import { useEffect, useRef } from "react";

export function SleighRoute() {
  const pathRef = useRef<SVGPathElement | null>(null);
  const envRef = useRef<SVGGElement | null>(null);

  useEffect(() => {
    const path = pathRef.current;
    const env = envRef.current;
    if (!path || !env) return;

    const totalLen = path.getTotalLength();
    path.style.strokeDasharray = `8 10`;

    const update = () => {
      const doc = document.documentElement;
      const max = doc.scrollHeight - window.innerHeight;
      const progress = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      const dist = totalLen * progress;
      const pt = path.getPointAtLength(dist);
      const nextPt = path.getPointAtLength(Math.min(totalLen, dist + 2));
      const angle =
        (Math.atan2(nextPt.y - pt.y, nextPt.x - pt.x) * 180) / Math.PI;
      env.setAttribute(
        "transform",
        `translate(${pt.x}, ${pt.y}) rotate(${angle})`
      );
    };

    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-10 hidden h-full w-full opacity-40 lg:block"
      viewBox="0 0 1200 900"
      preserveAspectRatio="none"
    >
      <path
        ref={pathRef}
        d="M 1080 -20 C 980 180, 140 220, 180 420 C 220 620, 1020 560, 960 760 C 920 880, 620 860, 600 940"
        fill="none"
        stroke="#D5AE68"
        strokeWidth="1.5"
      />
      <g ref={envRef} transform="translate(1080, 0)">
        <rect
          x="-11"
          y="-7"
          width="22"
          height="14"
          rx="2"
          fill="#F6F0DE"
          stroke="#D5AE68"
          strokeWidth="1"
        />
        <path
          d="M -11 -7 L 0 1 L 11 -7"
          fill="none"
          stroke="#A9232D"
          strokeWidth="1.2"
        />
        <circle cx="0" cy="1" r="2.6" fill="#A9232D" />
      </g>
    </svg>
  );
}
