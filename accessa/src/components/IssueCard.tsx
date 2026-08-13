"use client";

import { useState } from "react";
import type { AccessibilityIssue, Severity } from "@/lib/types";

const SEVERITY_STYLES: Record<Severity, { badge: string; dot: string; label: string }> = {
  critical: { badge: "bg-red-50 text-red-700 ring-red-600/20", dot: "bg-red-500", label: "Critical" },
  moderate: { badge: "bg-amber-50 text-amber-700 ring-amber-600/20", dot: "bg-amber-500", label: "Moderate" },
  minor: { badge: "bg-slate-100 text-slate-700 ring-slate-600/20", dot: "bg-slate-400", label: "Minor" },
};

interface IssueCardProps {
  issue: AccessibilityIssue;
  defaultOpen?: boolean;
}

export default function IssueCard({ issue, defaultOpen = false }: IssueCardProps) {
  const [open, setOpen] = useState(defaultOpen);
  const styles = SEVERITY_STYLES[issue.severity];

  return (
    <div className="rounded-2xl border border-slate-200 bg-white shadow-sm transition-shadow hover:shadow-md">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
      >
        <div className="flex min-w-0 items-center gap-3">
          <span className={`h-2 w-2 shrink-0 rounded-full ${styles.dot}`} aria-hidden="true" />
          <div className="min-w-0">
            <p className="truncate font-medium text-slate-900">{issue.title}</p>
            <p className="text-xs text-slate-500">
              {issue.occurrences} {issue.occurrences === 1 ? "instance" : "instances"} found
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          <span
            className={`hidden rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset sm:inline-block ${styles.badge}`}
          >
            {styles.label}
          </span>
          <svg
            className={`h-5 w-5 text-slate-400 transition-transform duration-200 ${open ? "rotate-180" : ""}`}
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
            aria-hidden="true"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
          </svg>
        </div>
      </button>

      {open && (
        <div className="space-y-4 border-t border-slate-100 px-5 py-4">
          <p className="text-sm leading-relaxed text-slate-600">{issue.description}</p>

          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span className="rounded-md bg-indigo-50 px-2 py-1 font-medium text-indigo-700">
              {issue.wcagReference}
            </span>
            <span className="rounded-md bg-slate-100 px-2 py-1 font-medium text-slate-600">
              Level {issue.wcagLevel}
            </span>
          </div>

          {issue.examples.length > 0 && (
            <div>
              <p className="mb-1.5 text-xs font-medium uppercase tracking-wide text-slate-400">
                Found on this page
              </p>
              <div className="space-y-1.5">
                {issue.examples.map((example, i) => (
                  <pre
                    key={i}
                    className="overflow-x-auto rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600"
                  >
                    <code>{example}</code>
                  </pre>
                ))}
              </div>
            </div>
          )}

          <div>
            <p className="mb-1.5 text-xs font-medium uppercase tracking-wide text-slate-400">
              How to fix it
            </p>
            <div className="grid gap-2 sm:grid-cols-2">
              <div>
                <p className="mb-1 text-xs text-red-500">Before</p>
                <pre className="overflow-x-auto rounded-lg bg-red-50/60 px-3 py-2 text-xs text-slate-700 ring-1 ring-inset ring-red-100">
                  <code>{issue.fix.before}</code>
                </pre>
              </div>
              <div>
                <p className="mb-1 text-xs text-emerald-600">After</p>
                <pre className="overflow-x-auto rounded-lg bg-emerald-50/60 px-3 py-2 text-xs text-slate-700 ring-1 ring-inset ring-emerald-100">
                  <code>{issue.fix.after}</code>
                </pre>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}