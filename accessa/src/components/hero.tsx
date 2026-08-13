"use client";

import { useState, useRef, FormEvent, MouseEvent } from "react";

interface HeroProps {
  onScan: (url: string) => void;
  isLoading: boolean;
}

export default function Hero({ onScan, isLoading }: HeroProps) {
  const [input, setInput] = useState("");
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const cardRef = useRef<HTMLDivElement>(null);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!input.trim() || isLoading) return;
    onScan(input.trim());
  }

  function handleMouseMove(e: MouseEvent<HTMLDivElement>) {
    const card = cardRef.current;
    if (!card) return;
    const rect = card.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ x: y * -6, y: x * 6 });
  }

  function handleMouseLeave() {
    setTilt({ x: 0, y: 0 });
  }

  return (
    <section className="relative overflow-hidden px-6 pb-24 pt-24 sm:pt-32">
      {/* 3D gradient-mesh background */}
      <div aria-hidden="true" className="absolute inset-0 -z-10 overflow-hidden">
        <div className="absolute inset-0 bg-grid-pattern [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,black_40%,transparent_100%)]" />
        <div className="animate-blob-1 absolute -top-24 left-1/4 h-96 w-96 rounded-full bg-indigo-300/40 blur-3xl" />
        <div className="animate-blob-2 absolute -top-10 right-1/4 h-80 w-80 rounded-full bg-violet-300/30 blur-3xl" />
        <div className="animate-blob-3 absolute top-40 left-1/2 h-72 w-72 -translate-x-1/2 rounded-full bg-blue-200/40 blur-3xl" />
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-white/40 to-white" />
      </div>

      <div className="mx-auto max-w-3xl text-center">
        <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-indigo-100 bg-white/80 px-3 py-1 text-xs font-medium text-indigo-700 shadow-sm backdrop-blur-sm">
          <span className="relative flex h-1.5 w-1.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-indigo-400 opacity-75" />
            <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-indigo-500" />
          </span>
          Free WCAG 2.1 audit — no signup required
        </div>

        <h1 className="text-4xl font-semibold tracking-tight text-slate-900 sm:text-6xl">
          Is your website an{" "}
          <span className="bg-gradient-to-r from-indigo-600 via-violet-600 to-indigo-500 bg-clip-text text-transparent">
            ADA lawsuit
          </span>{" "}
          waiting to happen?
        </h1>
        <p className="mx-auto mt-6 max-w-xl text-lg leading-relaxed text-slate-500">
          Paste any URL and get a plain-English accessibility report in seconds —
          scored, prioritized, and paired with fix-ready code. No consultant, no wait.
        </p>

        {/* Tilting glass card around the input */}
        <div
          ref={cardRef}
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
          style={{
            transform: `perspective(1000px) rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)`,
            transition: "transform 200ms ease-out",
          }}
          className="mx-auto mt-10 max-w-xl rounded-2xl border border-white/60 bg-white/70 p-2 shadow-[0_8px_30px_rgb(79,70,229,0.12)] backdrop-blur-md"
        >
          <form onSubmit={handleSubmit} className="flex flex-col gap-2 sm:flex-row">
            <label htmlFor="scan-url" className="sr-only">
              Website URL to scan
            </label>
            <input
              id="scan-url"
              type="text"
              inputMode="url"
              autoComplete="off"
              placeholder="yourwebsite.com"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={isLoading}
              className="w-full flex-1 rounded-xl border border-slate-200 bg-white px-4 py-3.5 text-base text-slate-900 shadow-sm outline-none ring-indigo-500 placeholder:text-slate-400 focus:ring-2 disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={isLoading || !input.trim()}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-6 py-3.5 text-base font-medium text-white shadow-lg shadow-indigo-500/25 transition-transform hover:scale-[1.02] hover:from-indigo-500 hover:to-violet-500 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:scale-100"
            >
              {isLoading ? (
                <>
                  <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
                  </svg>
                  Scanning…
                </>
              ) : (
                "Scan website"
              )}
            </button>
          </form>
        </div>
        <p className="mt-3 text-xs text-slate-400">
          Works on public pages. We don&apos;t store your site or its content.
        </p>
      </div>
    </section>
  );
}