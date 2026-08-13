import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "About — Accessa",
  description:
    "Why Accessa exists and how its rule-based WCAG accessibility checks work.",
};

const VALUES = [
  {
    title: "Plain English, not jargon",
    description:
      "WCAG guidelines are written for engineers. Every issue Accessa finds gets translated into a description any business owner can act on.",
  },
  {
    title: "Fast enough to actually use",
    description:
      "No headless browser, no queue, no waiting on a consultant's calendar. A scan finishes in the time it takes to load a page.",
  },
  {
    title: "Transparent about limits",
    description:
      "Accessa is a heuristic first pass, not a certified conformance test. We're upfront in every report about what it can and can't catch.",
  },
];

export default function AboutPage() {
  return (
    <main className="px-6 py-20">
      <div className="mx-auto max-w-3xl">
        <div className="text-center">
          <h1 className="text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
            Accessibility shouldn&apos;t require a consultant
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-lg text-slate-500">
            Accessa exists so small businesses and agencies can get a clear,
            actionable read on their site&apos;s WCAG compliance before it becomes
            a legal problem — or a lost customer.
          </p>
        </div>

        <div className="mt-14 rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          <h2 className="text-xl font-semibold text-slate-900">Why this exists</h2>
          <p className="mt-3 leading-relaxed text-slate-600">
            ADA and WCAG-related lawsuits against small businesses have climbed
            for years, and most site owners find out they have a problem only
            after a demand letter arrives. A full manual accessibility audit
            from a consultant can take weeks and cost thousands of dollars —
            money and time most small teams don&apos;t have before they even
            know if there&apos;s an issue worth fixing.
          </p>
          <p className="mt-3 leading-relaxed text-slate-600">
            Accessa runs a rule-based scan against real WCAG 2.1 success
            criteria — no paid API, no headless browser, no signup — and
            returns a scored report with fix-ready code in seconds, so you
            know exactly where to start.
          </p>
        </div>

        <div className="mt-10 grid gap-6 sm:grid-cols-3">
          {VALUES.map((value) => (
            <div
              key={value.title}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
            >
              <h3 className="font-medium text-slate-900">{value.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-500">
                {value.description}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-14 rounded-2xl border border-amber-100 bg-amber-50/60 p-6 text-center">
          <p className="text-sm text-amber-800">
            Accessa is a fast first-pass tool, not a legal or certified WCAG
            conformance audit. For ADA compliance sign-off, pair it with a
            manual review or a certified accessibility auditor.
          </p>
        </div>
      </div>
      <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50/60 p-6 text-center">
          <p className="text-sm text-slate-600">
            AI-generated summaries on this site are produced using Google
            Gemini&apos;s free tier. Scan results and scores always come from
            our own rule-based WCAG engine — Gemini only adds an optional
            plain-English overview on top.
          </p>
        </div>
    </main>
  );
}