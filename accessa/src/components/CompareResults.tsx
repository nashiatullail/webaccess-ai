import ScoreGauge from "./ScoreGauge";
import type { ScanResult } from "@/lib/types";

interface CompareResultsProps {
  left: ScanResult;
  right: ScanResult;
}

function hostnameOf(url: string): string {
  try {
    return new URL(url).hostname;
  } catch {
    return url;
  }
}

function ScoreDiffBadge({ diff }: { diff: number }) {
  if (diff === 0) {
    return <span className="text-xs font-medium text-slate-400">Tied</span>;
  }
  const isPositive = diff > 0;
  return (
    <span
      className={`inline-flex items-center gap-1 text-xs font-semibold ${
        isPositive ? "text-emerald-600" : "text-red-500"
      }`}
    >
      {isPositive ? "▲" : "▼"} {Math.abs(diff)} pts
    </span>
  );
}

export default function CompareResults({ left, right }: CompareResultsProps) {
  const scoreDiff = left.score - right.score;

  const rows: { key: keyof ScanResult["summary"]; label: string }[] = [
    { key: "critical", label: "Critical issues" },
    { key: "moderate", label: "Moderate issues" },
    { key: "minor", label: "Minor issues" },
    { key: "totalOccurrences", label: "Total occurrences" },
  ];

  return (
    <div className="mx-auto max-w-4xl">
      <div className="grid grid-cols-2 gap-4 sm:gap-8">
        {[left, right].map((result, i) => (
          <div
            key={i}
            className="flex flex-col items-center rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
          >
            <p className="mb-4 truncate text-sm font-medium text-slate-500">
              {hostnameOf(result.url)}
            </p>
            <ScoreGauge score={result.score} />
          </div>
        ))}
      </div>

      <div className="mt-4 text-center">
        <ScoreDiffBadge diff={scoreDiff} />
      </div>

      <div className="mt-8 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="grid grid-cols-3 border-b border-slate-100 bg-slate-50/60 px-6 py-3 text-xs font-medium uppercase tracking-wide text-slate-400">
          <span>Metric</span>
          <span className="text-center">{hostnameOf(left.url)}</span>
          <span className="text-center">{hostnameOf(right.url)}</span>
        </div>
        {rows.map((row) => {
          const leftVal = left.summary[row.key] as number;
          const rightVal = right.summary[row.key] as number;
          return (
            <div
              key={row.key}
              className="grid grid-cols-3 items-center border-b border-slate-50 px-6 py-3 last:border-0"
            >
              <span className="text-sm text-slate-600">{row.label}</span>
              <span
                className={`text-center text-sm font-semibold ${
                  leftVal < rightVal
                    ? "text-emerald-600"
                    : leftVal > rightVal
                    ? "text-red-500"
                    : "text-slate-700"
                }`}
              >
                {leftVal}
              </span>
              <span
                className={`text-center text-sm font-semibold ${
                  rightVal < leftVal
                    ? "text-emerald-600"
                    : rightVal > leftVal
                    ? "text-red-500"
                    : "text-slate-700"
                }`}
              >
                {rightVal}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}