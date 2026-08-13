"use client";

import type { ScanResult } from "@/lib/types";

interface ScanHistoryListProps {
  history: ScanResult[];
  onSelect: (result: ScanResult) => void;
  onClear: () => void;
}

function scoreColor(score: number): string {
  if (score >= 80) return "text-emerald-600 bg-emerald-50";
  if (score >= 50) return "text-amber-600 bg-amber-50";
  return "text-red-600 bg-red-50";
}

function timeAgo(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const minutes = Math.floor(diffMs / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

export default function ScanHistoryList({ history, onSelect, onClear }: ScanHistoryListProps) {
  if (history.length === 0) return null;

  return (
    <section className="px-6 pb-16">
      <div className="mx-auto max-w-3xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-sm font-medium uppercase tracking-wide text-slate-400">
            Recent scans
          </h2>
          <button
            type="button"
            onClick={onClear}
            className="text-xs font-medium text-slate-400 hover:text-slate-600"
          >
            Clear history
          </button>
        </div>

        <div className="space-y-2">
          {history.map((item) => {
            let hostname = item.url;
            try {
              hostname = new URL(item.url).hostname;
            } catch {
              // keep raw url
            }
            return (
              <button
                key={`${item.url}-${item.scannedAt}`}
                type="button"
                onClick={() => onSelect(item)}
                className="flex w-full items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white px-4 py-3 text-left shadow-sm transition-shadow hover:shadow-md"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-900">{hostname}</p>
                  <p className="text-xs text-slate-400">{timeAgo(item.scannedAt)}</p>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${scoreColor(item.score)}`}
                >
                  {item.score}/100
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}