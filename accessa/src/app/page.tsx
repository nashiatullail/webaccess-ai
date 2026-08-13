"use client";

import { useEffect, useState } from "react";
import Hero from "@/components/hero";
import Features from "@/components/Features";
import LoadingState from "@/components/LoadingState";
import ErrorState from "@/components/ErrorState";
import ResultsSection from "@/components/ResultSection";
import ScanHistoryList from "@/components/ScanHistoryList";
import { getScanHistory, addToScanHistory, clearScanHistory } from "@/lib/scan-history";
import type { ScanErrorResponse, ScanResult } from "@/lib/types";

type ViewState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "error"; message: string; code?: ScanErrorResponse["code"] }
  | { status: "success"; result: ScanResult };

export default function Home() {
  const [state, setState] = useState<ViewState>({ status: "idle" });
  const [history, setHistory] = useState<ScanResult[]>([]);

  useEffect(() => {
    setHistory(getScanHistory());
  }, []);

  async function handleScan(url: string) {
    setState({ status: "loading" });
    try {
      const res = await fetch("/api/scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
      });

      const data = await res.json();

      if (!res.ok) {
        const errorData = data as ScanErrorResponse;
        setState({ status: "error", message: errorData.error || "Something went wrong.", code: errorData.code });
        return;
      }

      const result = data as ScanResult;
      setState({ status: "success", result });
      setHistory(addToScanHistory(result));
    } catch {
      setState({
        status: "error",
        message: "Something went wrong on our end. Please try again in a moment.",
      });
    }
  }

  function handleReset() {
    setState({ status: "idle" });
  }

  function handleSelectHistory(result: ScanResult) {
    setState({ status: "success", result });
  }

  function handleClearHistory() {
    clearScanHistory();
    setHistory([]);
  }

  return (
    <main>
      <Hero onScan={handleScan} isLoading={state.status === "loading"} />

      {state.status === "loading" && <LoadingState />}
      {state.status === "error" && (
        <ErrorState message={state.message} onRetry={handleReset} code={state.code} />
      )}
    
      {state.status === "success" && (
        <ResultsSection result={state.result} onReset={handleReset} />
      )}
      {state.status === "idle" && (
        <>
          <ScanHistoryList
            history={history}
            onSelect={handleSelectHistory}
            onClear={handleClearHistory}
          />
          <Features />
        </>
      )}
    </main>
  );
}