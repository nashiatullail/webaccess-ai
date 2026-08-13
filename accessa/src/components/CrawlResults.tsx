"use client";

import { useState } from "react";
import ResultsSection from "./ResultSection";
import type { CrawlResult, ScanResult } from "@/lib/types";

interface CrawlResultsProps {
  result: CrawlResult;
}

function scoreColor(score: number): string {
  if (score >= 80) return "text-emerald-600 bg-emerald-50";
  if (score >= 50) return "text-amber-600 bg-amber-50";
  return "text-red-600 bg-red-50";
}

function pathOf(url: string): string {
  try {
    const u = new URL(url);
    return u.pathname === "/" ? "/ (home)" : u.pathname;
  } catch {
    return url;
  }
}

export default function CrawlResults({ result }: CrawlResultsProps) {
  const [selected, setSelected] = useState<ScanResult | null>(null);

  if (selected) {
    return (
      <div>
        <div className="mx-auto max-w-4xl px-6">
          <button
            type="button"
            onClick={() => setSelected(null)}
            className="mb-4 text-sm font-medium text-indigo-600 hover:text-indigo-500"
          >
            ← Back to all pages
          </button>
        </div>
        <ResultsSection result={selected} onReset={() => setSelected(null)} />
      </div>
    );
  }

  return (
    <section className="px-6 pb-24">
      <div className="mx-auto max-w-3xl">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <p className="text-sm text-slate-400">Site-wide average, {result.pages.length} pages scanned</p>
          <p className={`mt-2 inline-flex items-center rounded-full px-4 py-1.5 text-2xl font-semibold ${scoreColor(result.averageScore)}`}>
            {result.averageScore}/100
          </p>
          {result.totalCriticalIssues > 0 && (
            <p className="mt-3 text-sm text-red-600">
              {result.totalCriticalIssues} critical issue{result.totalCriticalIssues === 1 ? "" : "s"} across the site
            </p>
          )}
        </div>

        <div className="mt-8 space-y-2">
          {result.pages.map((page) => (
            <button
              key={page.url}
              type="button"
              onClick={() => setSelected(page)}
              className="flex w-full items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white px-4 py-3.5 text-left shadow-sm transition-shadow hover:shadow-md"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-slate-900">{pathOf(page.url)}</p>
                <p className="text-xs text-slate-400">
                  {page.summary.totalIssues} issue{page.summary.totalIssues === 1 ? "" : "s"}
                  {page.summary.critical > 0 && ` · ${page.summary.critical} critical`}
                </p>
              </div>
              <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${scoreColor(page.score)}`}>
                {page.score}/100
              </span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}