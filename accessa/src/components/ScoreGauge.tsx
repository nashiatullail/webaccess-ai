"use client";

import { useEffect, useState } from "react";

interface ScoreGaugeProps {
  score: number;
}

function getColor(score: number): { stroke: string; text: string; label: string } {
  if (score >= 80) return { stroke: "#16a34a", text: "text-emerald-600", label: "Good" };
  if (score >= 50) return { stroke: "#d97706", text: "text-amber-600", label: "Needs work" };
  return { stroke: "#dc2626", text: "text-red-600", label: "At risk" };
}

export default function ScoreGauge({ score }: ScoreGaugeProps) {
  const [animatedScore, setAnimatedScore] = useState(0);
  const size = 176;
  const strokeWidth = 12;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const { stroke, text, label } = getColor(score);

  useEffect(() => {
    let frame: number;
    const duration = 900;
    const start = performance.now();
    const tick = (now: number) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setAnimatedScore(Math.round(eased * score));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [score]);

  const offset = circumference - (animatedScore / 100) * circumference;
  const tickCount = 24;

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          {Array.from({ length: tickCount }).map((_, i) => {
            const angle = (i / tickCount) * 360;
            const isMajor = i % 6 === 0;
            const inner = radius - (isMajor ? 10 : 5);
            const outer = radius + strokeWidth / 2 + 3;
            const rad = (angle * Math.PI) / 180;
            const cx = size / 2;
            const cy = size / 2;
            return (
              <line
                key={i}
                x1={cx + inner * Math.cos(rad)}
                y1={cy + inner * Math.sin(rad)}
                x2={cx + outer * Math.cos(rad)}
                y2={cy + outer * Math.sin(rad)}
                stroke="#e2e8f0"
                strokeWidth={isMajor ? 1.5 : 1}
              />
            );
          })}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="#eef2ff"
            strokeWidth={strokeWidth}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={stroke}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            style={{ transition: "stroke 300ms ease" }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-4xl font-semibold tabular-nums text-slate-900">
            {animatedScore}
          </span>
          <span className="text-xs text-slate-400">/ 100</span>
        </div>
      </div>
      <span className={`text-sm font-medium ${text}`}>{label}</span>
    </div>
  );
}