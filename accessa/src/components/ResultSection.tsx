import ScoreGauge from "./ScoreGauge";
import IssueCard from "./IssueCard";
import { downloadPdfReport } from "@/lib/pdf-report";
import type { ScanResult } from "@/lib/types";

interface ResultsSectionProps {
  result: ScanResult;
  onReset: () => void;
}

const SUMMARY_TILES: { key: keyof ScanResult["summary"]; label: string; className: string }[] = [
  { key: "critical", label: "Critical", className: "text-red-600 bg-red-50" },
  { key: "moderate", label: "Moderate", className: "text-amber-600 bg-amber-50" },
  { key: "minor", label: "Minor", className: "text-slate-600 bg-slate-100" },
];

export default function ResultsSection({ result, onReset }: ResultsSectionProps) {
  const hostname = (() => {
    try {
      return new URL(result.url).hostname;
    } catch {
      return result.url;
    }
  })();

  return (
    <section className="px-6 pb-24" aria-live="polite">
      <div className="mx-auto max-w-4xl">
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col items-center gap-8 border-b border-slate-100 p-8 sm:flex-row sm:items-center sm:justify-between">
            <div className="text-center sm:text-left">
              <p className="text-sm text-slate-400">Accessibility report for</p>
              <p className="mt-1 break-all text-lg font-medium text-slate-900">{hostname}</p>
              {result.pageTitle && (
                <p className="mt-0.5 text-sm text-slate-500">&ldquo;{result.pageTitle}&rdquo;</p>
              )}
              <div className="mt-4 flex flex-wrap items-center justify-center gap-4 sm:justify-start">
                <button
                  type="button"
                  onClick={onReset}
                  className="text-sm font-medium text-indigo-600 hover:text-indigo-500"
                >
                  Scan another URL →
                </button>
                <button
                  type="button"
                  onClick={() => downloadPdfReport(result)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 shadow-sm transition-colors hover:bg-slate-50"
                >
                  <svg
                    className="h-4 w-4"
                    fill="none"
                    viewBox="0 0 24 24"
                    strokeWidth={2}
                    stroke="currentColor"
                    aria-hidden="true"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3"
                    />
                  </svg>
                  Download PDF
                </button>
              </div>
            </div>
            <ScoreGauge score={result.score} />
          </div>

          <div className="grid grid-cols-3 divide-x divide-slate-100">
            {SUMMARY_TILES.map((tile) => (
              <div key={tile.key} className="px-4 py-5 text-center">
                <p className={`inline-flex h-8 w-8 items-center justify-center rounded-full text-sm font-semibold ${tile.className}`}>
                  {result.summary[tile.key] as number}
                </p>
                <p className="mt-2 text-xs font-medium uppercase tracking-wide text-slate-400">
                  {tile.label}
                </p>
              </div>
            ))}
          </div>
        </div>

{result.aiSummary && (
          <div className="mt-6 flex items-start gap-3 rounded-2xl border border-indigo-100 bg-indigo-50/60 p-5">
            <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-white">
              <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z" />
              </svg>
            </span>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-indigo-700">AI Summary</p>
              <p className="mt-1 text-sm leading-relaxed text-slate-700">{result.aiSummary}</p>
            </div>
          </div>
        )}

        <div className="mt-10">
          <div className="mb-4 flex items-baseline justify-between">
            <h2 className="text-lg font-semibold text-slate-900">
              {result.summary.totalIssues === 0 ? "No issues found" : "Issues found"}
            </h2>
            {result.summary.totalIssues > 0 && (
              <span className="text-sm text-slate-400">
                {result.summary.totalOccurrences} total occurrences
              </span>
            )}
          </div>

          {result.summary.totalIssues === 0 ? (
            <div className="rounded-2xl border border-emerald-100 bg-emerald-50/60 p-8 text-center">
              <p className="font-medium text-emerald-800">
                No accessibility issues detected by our rule set.
              </p>
              <p className="mt-1 text-sm text-emerald-700">
                Nice work — consider a manual audit for full WCAG confidence.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {result.issues.map((issue, i) => (
                <IssueCard key={issue.id} issue={issue} defaultOpen={i === 0} />
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}