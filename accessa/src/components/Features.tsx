const FEATURES = [
  {
    title: "Instant WCAG audit",
    description:
      "Checks your page against real WCAG 2.1 success criteria — alt text, contrast, labels, headings, and more — in under 10 seconds.",
    icon: (
      <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
    ),
  },
  {
    title: "Fix-ready code",
    description:
      "Every issue comes with a before/after snippet your developer (or you) can paste straight in — no guessing at the fix.",
    icon: (
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M17.25 6.75L22.5 12l-5.25 5.25m-10.5 0L1.5 12l5.25-5.25m7.5-3l-4.5 16.5"
      />
    ),
  },
  {
    title: "Severity-ranked results",
    description:
      "Critical, moderate, and minor issues are triaged for you, so you know what to fix first if a lawsuit — or a lost customer — is on the line.",
    icon: (
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z"
      />
    ),
  },
  {
    title: "No consultant required",
    description:
      "Rule-based scanning engine runs entirely on our servers — no expensive audit firm, no waiting a week for a PDF report.",
    icon: (
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
      />
    ),
  },
];

export default function Features() {
  return (
    <section className="border-t border-slate-100 bg-slate-50/60 px-6 py-20">
      <div className="mx-auto max-w-5xl">
        <div className="mx-auto max-w-xl text-center">
          <h2 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
            Built for teams who can&apos;t afford to guess
          </h2>
          <p className="mt-3 text-slate-500">
            ADA and WCAG lawsuits against small businesses have climbed for years.
            Accessa gives you a clear starting point in the time it takes to load a page.
          </p>
        </div>

        <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((feature) => (
            <div
              key={feature.title}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
            >
              <div className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                <svg
                  className="h-5 w-5"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth={1.75}
                  stroke="currentColor"
                  aria-hidden="true"
                >
                  {feature.icon}
                </svg>
              </div>
              <h3 className="font-medium text-slate-900">{feature.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-500">
                {feature.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}