import type { ScanErrorResponse } from "@/lib/types";

interface ErrorStateProps {
  message: string;
  onRetry: () => void;
  code?: ScanErrorResponse["code"];
}

const CODE_TITLES: Record<string, string> = {
  INVALID_URL: "That URL doesn't look right",
  UNREACHABLE: "Couldn't reach that site",
  BLOCKED: "This site is blocking scans",
  TIMEOUT: "The site took too long",
  NOT_HTML: "That's not a webpage",
  UNKNOWN: "Something went wrong",
};

export default function ErrorState({ message, onRetry, code }: ErrorStateProps) {
  const title = (code && CODE_TITLES[code]) || "Couldn't complete that scan";

  return (
    <section className="px-6 pb-24" role="alert">
      <div className="mx-auto max-w-md rounded-2xl border border-red-100 bg-red-50/60 p-8 text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-100">
          <svg className="h-6 w-6 text-red-600" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" aria-hidden="true">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z"
            />
          </svg>
        </div>
        <p className="font-medium text-slate-900">{title}</p>
        <p className="mt-2 text-sm text-slate-600">{message}</p>
        <button
          type="button"
          onClick={onRetry}
          className="mt-6 inline-flex items-center rounded-lg bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm ring-1 ring-inset ring-slate-200 hover:bg-slate-50"
        >
          Try again
        </button>
      </div>
    </section>
  );
}