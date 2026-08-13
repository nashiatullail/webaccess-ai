import type { ScanResult } from "./types";

const STORAGE_KEY = "accessa-scan-history";
const MAX_ITEMS = 8;

/** Reads scan history from localStorage. Safe to call on the server (returns []). */
export function getScanHistory(): ScanResult[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/** Saves a new scan result, replacing any previous entry for the same hostname. */
export function addToScanHistory(result: ScanResult): ScanResult[] {
  if (typeof window === "undefined") return [];
  const existing = getScanHistory();

  let hostname = result.url;
  try {
    hostname = new URL(result.url).hostname;
  } catch {
    // keep raw url as fallback key
  }

  const filtered = existing.filter((item) => {
    try {
      return new URL(item.url).hostname !== hostname;
    } catch {
      return item.url !== result.url;
    }
  });

  const updated = [result, ...filtered].slice(0, MAX_ITEMS);

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // localStorage full or unavailable — fail silently, history just won't persist
  }

  return updated;
}

/** Clears all saved scan history. */
export function clearScanHistory(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}