interface LoadingStateProps {
  variant?: "scan" | "crawl";
}

const SCAN_STEPS = [
  "Fetching page HTML",
  "Parsing document structure",
  "Running WCAG rule checks",
  "Generating AI summary",
];

const CRAWL_STEPS = [
  "Fetching homepage",
  "Finding internal pages",
  "Scanning each page",
  "Averaging site-wide score",
];

export default function LoadingState({ variant = "scan" }: LoadingStateProps) {
  const steps = variant === "crawl" ? CRAWL_STEPS : SCAN_STEPS;
  const estimate = variant === "crawl" ? "Usually takes 15–25 seconds" : "Usually takes 5–10 seconds";

  return (
    <section className="px-6 pb-24" role="status" aria-live="polite">
      <div className="mx-auto max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <div className="mx-auto mb-6 flex h-14 w-14 items-center justify-center rounded-full bg-indigo-50">
          <svg className="h-6 w-6 animate-spin text-indigo-600" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
          </svg>
        </div>
        <p className="font-medium text-slate-900">
          {variant === "crawl" ? "Scanning your site…" : "Scanning your page…"}
        </p>
        <p className="mt-1 text-xs text-slate-400">{estimate}</p>
        <ul className="mt-4 space-y-2 text-left text-sm text-slate-500">
          {steps.map((step) => (
            <li key={step} className="flex items-center gap-2">
              <span className="h-1 w-1 rounded-full bg-indigo-400" aria-hidden="true" />
              {step}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}