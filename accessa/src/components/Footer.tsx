import Link from "next/link";

export default function Footer() {
  return (
    <footer className="border-t border-slate-100 px-6 py-10">
      <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-4 sm:flex-row">
        <div className="flex items-center gap-2">
          <span className="flex h-6 w-6 items-center justify-center rounded-md bg-gradient-to-br from-indigo-600 to-violet-600 text-white">
            <svg
              className="h-3.5 w-3.5"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={2.5}
              stroke="currentColor"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
          </span>
          <span className="text-sm font-medium text-slate-500">
            © {new Date().getFullYear()} Accessa
          </span>
        </div>

        <nav className="flex items-center gap-6">
          <Link
            href="/"
            className="text-sm text-slate-500 transition-colors hover:text-indigo-600"
          >
            Scan
          </Link>
          <Link
            href="/about"
            className="text-sm text-slate-500 transition-colors hover:text-indigo-600"
          >
            About
          </Link>
        </nav>
      </div>
    </footer>
  );
}