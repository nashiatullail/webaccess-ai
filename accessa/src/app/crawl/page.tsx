"use client";

import { useState, FormEvent } from "react";
import CrawlResults from "@/components/CrawlResults";
import LoadingState from "@/components/LoadingState";
import ErrorState from "@/components/ErrorState";
import type { CrawlResult, ScanErrorResponse } from "@/lib/types";

type ViewState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "success"; result: CrawlResult };

export default function CrawlPage() {
  const [input, setInput] = useState("");
  const [state, setState] = useState<ViewState>({ status: "idle" });

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!input.trim() || state.status === "loading") return;

    setState({ status: "loading" });
    try {
      const res = await fetch("/api/crawl", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: input.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        const errorData = data as ScanErrorResponse;
        setState({ status: "error", message: errorData.error || "Something went wrong." });
        return;
      }
      setState({ status: "success", result: data as CrawlResult });
    } catch {
      setState({ status: "error", message: "Something went wrong on our end. Please try again." });
    }
  }

  return (
    <main className="px-6 py-20">
      <div className="mx-auto max-w-2xl text-center">
        <h1 className="text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
          Scan your whole site
        </h1>
        <p className="mx-auto mt-3 max-w-lg text-slate-500">
          Enter your homepage and we&apos;ll crawl up to 5 internal pages,
          scoring each one so you get a full site-wide picture, not just one page.
        </p>

        <form onSubmit={handleSubmit} className="mx-auto mt-8 flex max-w-xl flex-col gap-3 sm:flex-row">
          <input
            type="text"
            inputMode="url"
            placeholder="yourwebsite.com"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={state.status === "loading"}
            className="w-full flex-1 rounded-xl border border-slate-200 bg-white px-4 py-3.5 text-base text-slate-900 shadow-sm outline-none ring-indigo-500 placeholder:text-slate-400 focus:ring-2 disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={state.status === "loading" || !input.trim()}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-6 py-3.5 text-base font-medium text-white shadow-lg shadow-indigo-500/25 transition-transform hover:scale-[1.02] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:scale-100"
          >
            {state.status === "loading" ? "Crawling…" : "Scan whole site"}
          </button>
        </form>
      </div>

      <div className="mt-14">
        {state.status === "loading" && <LoadingState variant="crawl" />}
        {state.status === "error" && (
          <ErrorState message={state.message} onRetry={() => setState({ status: "idle" })} />
        )}
        {state.status === "success" && <CrawlResults result={state.result} />}
      </div>
    </main>
  );
}