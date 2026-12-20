"use client";

export function FairyLightsGarland({ className = "" }: { className?: string }) {
  const bulbs = [
    { x: 60, y: 24, cls: "bulb-glow-a", fill: "#F6F0DE" },
    { x: 140, y: 39, cls: "bulb-glow-b", fill: "#D5AE68" },
    { x: 225, y: 42, cls: "bulb-glow-a", fill: "#A9232D" },
    { x: 310, y: 29, cls: "bulb-glow-b", fill: "#F6F0DE" },
    { x: 400, y: 20, cls: "bulb-glow-a", fill: "#D5AE68" },
    { x: 490, y: 34, cls: "bulb-glow-b", fill: "#F6F0DE" },
    { x: 580, y: 44, cls: "bulb-glow-a", fill: "#D5AE68" },
    { x: 670, y: 35, cls: "bulb-glow-b", fill: "#A9232D" },
    { x: 760, y: 21, cls: "bulb-glow-a", fill: "#F6F0DE" },
    { x: 850, y: 31, cls: "bulb-glow-b", fill: "#D5AE68" },
    { x: 940, y: 43, cls: "bulb-glow-a", fill: "#F6F0DE" },
    { x: 1030, y: 36, cls: "bulb-glow-b", fill: "#D5AE68" },
    { x: 1120, y: 22, cls: "bulb-glow-a", fill: "#F6F0DE" },
  ];

  return (
    <svg
      viewBox="0 0 1200 70"
      fill="none"
      aria-hidden="true"
      className={`pointer-events-none w-full select-none ${className}`}
      preserveAspectRatio="none"
    >
      <path
        d="M -20 8 Q 180 62 390 18 Q 580 64 770 18 Q 960 62 1220 12"
        stroke="#D5AE68"
        strokeOpacity="0.45"
        strokeWidth="1.5"
      />
      {bulbs.map((b, i) => (
        <g key={i}>
          <rect
            x={b.x - 2.5}
            y={b.y - 5}
            width="5"
            height="5"
            rx="1"
            fill="#1D3028"
            stroke="#D5AE68"
            strokeWidth="0.7"
          />
          <ellipse
            cx={b.x}
            cy={b.y + 4}
            rx="5"
            ry="7"
            fill={b.fill}
            className={b.cls}
          />
        </g>
      ))}
    </svg>
  );
}

export function ChristmasTreeIllustration() {
  const ornaments = [
    { cx: 195, cy: 130, r: 7, color: "#A9232D" },
    { cx: 222, cy: 158, r: 6, color: "#D5AE68" },
    { cx: 170, cy: 184, r: 8, color: "#F6F0DE" },
    { cx: 235, cy: 205, r: 7, color: "#A9232D" },
    { cx: 154, cy: 242, r: 8, color: "#D5AE68" },
    { cx: 205, cy: 256, r: 9, color: "#781E28" },
    { cx: 256, cy: 248, r: 7, color: "#F6F0DE" },
    { cx: 135, cy: 304, r: 8, color: "#A9232D" },
    { cx: 186, cy: 316, r: 7, color: "#D5AE68" },
    { cx: 244, cy: 310, r: 9, color: "#A9232D" },
    { cx: 278, cy: 325, r: 7, color: "#F6F0DE" },
  ];

  const lights = [
    { cx: 188, cy: 112, cls: "bulb-glow-a" },
    { cx: 214, cy: 140, cls: "bulb-glow-b" },
    { cx: 162, cy: 168, cls: "bulb-glow-a" },
    { cx: 240, cy: 185, cls: "bulb-glow-b" },
    { cx: 184, cy: 214, cls: "bulb-glow-a" },
    { cx: 226, cy: 232, cls: "bulb-glow-b" },
    { cx: 142, cy: 274, cls: "bulb-glow-a" },
    { cx: 196, cy: 288, cls: "bulb-glow-b" },
    { cx: 262, cy: 282, cls: "bulb-glow-a" },
    { cx: 120, cy: 335, cls: "bulb-glow-b" },
    { cx: 218, cy: 342, cls: "bulb-glow-a" },
    { cx: 286, cy: 346, cls: "bulb-glow-b" },
  ];

  return (
    <svg
      viewBox="0 0 400 440"
      fill="none"
      role="img"
      aria-label="Illustrated festive evergreen Christmas tree topped with a golden star and glowing lights"
      className="mx-auto w-full max-w-[340px] drop-shadow-[0_24px_45px_rgba(0,0,0,0.45)]"
    >
      <defs>
        <radialGradient id="treeHalo" cx="50%" cy="45%" r="50%">
          <stop offset="0%" stopColor="#D5AE68" stopOpacity="0.26" />
          <stop offset="65%" stopColor="#124B3A" stopOpacity="0.06" />
          <stop offset="100%" stopColor="#124B3A" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="pineLayerDark" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1D3028" />
          <stop offset="100%" stopColor="#124B3A" />
        </linearGradient>
        <linearGradient id="pineLayerMid" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#185E49" />
          <stop offset="100%" stopColor="#124B3A" />
        </linearGradient>
        <linearGradient id="goldStar" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#F6F0DE" />
          <stop offset="50%" stopColor="#D5AE68" />
          <stop offset="100%" stopColor="#B8893A" />
        </linearGradient>
      </defs>

      <circle cx="200" cy="210" r="185" fill="url(#treeHalo)" />
      <ellipse cx="200" cy="398" rx="125" ry="18" fill="#0B1914" fillOpacity="0.45" />
      <ellipse cx="200" cy="395" rx="95" ry="10" fill="#F6F0DE" fillOpacity="0.12" />

      <rect x="184" y="346" width="32" height="32" rx="4" fill="#5A3324" />
      <path d="M 164 366 L 236 366 L 228 396 L 172 396 Z" fill="#781E28" stroke="#D5AE68" strokeWidth="1.5" />
      <rect x="161" y="362" width="78" height="7" rx="3" fill="#D5AE68" />

      <path
        d="M 200 226 L 314 352 Q 260 364 200 358 Q 140 364 86 352 Z"
        fill="url(#pineLayerDark)"
        stroke="#A6B9A3"
        strokeOpacity="0.22"
        strokeWidth="1.2"
      />
      <path
        d="M 200 172 L 292 292 Q 245 304 200 298 Q 155 304 108 292 Z"
        fill="url(#pineLayerMid)"
        stroke="#A6B9A3"
        strokeOpacity="0.25"
        strokeWidth="1.2"
      />
      <path
        d="M 200 116 L 270 224 Q 235 236 200 230 Q 165 236 130 224 Z"
        fill="url(#pineLayerDark)"
        stroke="#A6B9A3"
        strokeOpacity="0.28"
        strokeWidth="1.2"
      />
      <path
        d="M 200 66 L 248 158 Q 222 167 200 163 Q 178 167 152 158 Z"
        fill="url(#pineLayerMid)"
        stroke="#F6F0DE"
        strokeOpacity="0.3"
        strokeWidth="1.2"
      />

      <path
        d="M 156 156 Q 176 164 200 160 Q 224 164 244 156"
        stroke="#F6F0DE"
        strokeOpacity="0.4"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path
        d="M 134 222 Q 166 232 200 227 Q 234 232 266 222"
        stroke="#F6F0DE"
        strokeOpacity="0.34"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path
        d="M 112 290 Q 154 301 200 295 Q 246 301 288 290"
        stroke="#F6F0DE"
        strokeOpacity="0.28"
        strokeWidth="2.2"
        strokeLinecap="round"
      />

      <path d="M 168 134 Q 200 156 236 138" stroke="#D5AE68" strokeWidth="2" strokeDasharray="4 4" strokeOpacity="0.8" />
      <path d="M 146 196 Q 200 224 256 198" stroke="#D5AE68" strokeWidth="2.2" strokeDasharray="5 4" strokeOpacity="0.85" />
      <path d="M 124 264 Q 200 296 276 266" stroke="#D5AE68" strokeWidth="2.4" strokeDasharray="5 4" strokeOpacity="0.85" />
      <path d="M 100 330 Q 200 364 300 330" stroke="#D5AE68" strokeWidth="2.6" strokeDasharray="6 5" strokeOpacity="0.8" />

      {lights.map((l, idx) => (
        <g key={`l-${idx}`} className={l.cls}>
          <circle cx={l.cx} cy={l.cy} r="6.5" fill="#F6F0DE" fillOpacity="0.22" />
          <circle cx={l.cx} cy={l.cy} r="3" fill="#F6F0DE" />
        </g>
      ))}

      {ornaments.map((o, idx) => (
        <g key={`o-${idx}`}>
          <circle cx={o.cx} cy={o.cy} r={o.r} fill={o.color} stroke="#D5AE68" strokeWidth="1" />
          <circle cx={o.cx - o.r * 0.3} cy={o.cy - o.r * 0.3} r={o.r * 0.25} fill="#FFFFFF" fillOpacity="0.55" />
        </g>
      ))}

      <g className="star-float" style={{ transformOrigin: "200px 52px" }}>
        <circle cx="200" cy="52" r="26" fill="#D5AE68" fillOpacity="0.18" />
        <path
          d="M 200 22 L 206 43 L 226 42 L 210 54 L 220 74 L 200 62 L 180 74 L 190 54 L 174 42 L 194 43 Z"
          fill="url(#goldStar)"
          stroke="#F6F0DE"
          strokeWidth="1"
        />
      </g>
    </svg>
  );
}
