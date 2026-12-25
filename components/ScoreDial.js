"use client";

import { useEffect, useRef, useState } from "react";
import { animate, motion, useReducedMotion } from "framer-motion";
import { getBand } from "@/lib/calculateCBR";

const RADIUS = 104;
const COLOR = { high: "var(--color-high)", mid: "var(--color-mid)", low: "var(--color-low)" };

function useCountUp(target) {
  const reduced = useReducedMotion();
  const [shown, setShown] = useState(0);
  const current = useRef(0);
  useEffect(() => {
    const controls = animate(current.current, target, {
      duration: reduced ? 0 : 1.1,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (x) => {
        current.current = x;
        setShown(x);
      },
    });
    return () => controls.stop();
  }, [target, reduced]);
  return shown;
}

export default function ScoreDial({ score }) {
  const shown = useCountUp(score);
  const band = getBand(score);
  const color = COLOR[band.key];

  return (
    <div
      role="img"
      aria-label={`CBR score ${score.toFixed(1)} out of 100, ${band.label}`}
      className="relative mx-auto aspect-square w-full max-w-72 sm:max-w-80"
    >
      <svg viewBox="0 0 240 240" className="size-full -rotate-90 overflow-visible">
        <circle cx="120" cy="120" r={RADIUS} fill="none" stroke="var(--color-line)" strokeWidth="12" />
        <motion.circle
          cx="120"
          cy="120"
          r={RADIUS}
          fill="none"
          strokeWidth="12"
          strokeLinecap="round"
          pathLength="100"
          strokeDasharray={`${Math.max(shown, 0.01)} 100`}
          animate={{ stroke: color }}
          initial={false}
          style={{ filter: `drop-shadow(0 0 7px ${color})` }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-7xl font-bold tracking-tight sm:text-8xl">{shown.toFixed(1)}</span>
        <span className="mt-1 flex items-center gap-2 text-soft">
          <span aria-hidden className="size-2.5 rounded-full" style={{ background: color }} />
          {band.label}
        </span>
      </div>
    </div>
  );
}
