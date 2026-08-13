"use client";

import { useState, FormEvent } from "react";
import CompareResults from "@/components/CompareResults";
import LoadingState from "@/components/LoadingState";
import ErrorState from "@/components/ErrorState";
import type { ScanErrorResponse, ScanResult } from "@/lib/types";

type ViewState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "success"; left: ScanResult; right: ScanResult };

async function scanOne(url: string): Promise<ScanResult> {
  const res = await fetch("/api/scan", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url }),
  });
  const data = await res.json();
  if (!res.ok) {
    const errorData = data as ScanErrorResponse;
    throw new Error(errorData.error || `Couldn't scan ${url}`);
  }
  return data as ScanResult;
}

export default function ComparePage() {
  const [leftInput, setLeftInput] = useState("");
  const [rightInput, setRightInput] = useState("");
  const [state, setState] = useState<ViewState>({ status: "idle" });

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!leftInput.trim() || !rightInput.trim() || state.status === "loading") return;

    setState({ status: "loading" });
    try {
      const [left, right] = await Promise.all([
        scanOne(leftInput.trim()),
        scanOne(rightInput.trim()),
      ]);
      setState({ status: "success", left, right });
    } catch (err) {
      setState({
        status: "error",
        message: err instanceof Error ? err.message : "Something went wrong comparing those sites.",
      });
    }
  }

  return (
    <main className="px-6 py-20">
      <div className="mx-auto max-w-2xl text-center">
        <h1 className="text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
          Compare two websites
        </h1>
        <p className="mx-auto mt-3 max-w-lg text-slate-500">
          Scan two URLs side by side — useful for checking your site against a
          competitor, or your staging site against production.
        </p>

        <form onSubmit={handleSubmit} className="mx-auto mt-8 grid gap-3 sm:grid-cols-2">
          <input
            type="text"
            inputMode="url"
            placeholder="yoursite.com"
            value={leftInput}
            onChange={(e) => setLeftInput(e.target.value)}
            disabled={state.status === "loading"}
            className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 shadow-sm outline-none ring-indigo-500 placeholder:text-slate-400 focus:ring-2 disabled:opacity-60"
          />
          <input
            type="text"
            inputMode="url"
            placeholder="competitor.com"
            value={rightInput}
            onChange={(e) => setRightInput(e.target.value)}
            disabled={state.status === "loading"}
            className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 shadow-sm outline-none ring-indigo-500 placeholder:text-slate-400 focus:ring-2 disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={state.status === "loading" || !leftInput.trim() || !rightInput.trim()}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-6 py-3 text-sm font-medium text-white shadow-lg shadow-indigo-500/25 transition-transform hover:scale-[1.02] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:scale-100 sm:col-span-2"
          >
            {state.status === "loading" ? "Comparing…" : "Compare websites"}
          </button>
        </form>
      </div>

      <div className="mt-14">
        {state.status === "loading" && <LoadingState />}
        {state.status === "error" && (
          <ErrorState message={state.message} onRetry={() => setState({ status: "idle" })} />
        )}
        {state.status === "success" && <CompareResults left={state.left} right={state.right} />}
      </div>
    </main>
  );
}