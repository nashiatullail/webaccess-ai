import { NextRequest, NextResponse } from "next/server";
import { runAccessibilityChecks } from "@/lib/accessibility-checker";
import { generateAiSummary } from "@/lib/gemini-analyzer";
import type { ScanErrorResponse } from "@/lib/types";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 15;

const FETCH_TIMEOUT_MS = 10_000;
const MAX_BODY_BYTES = 3_000_000;

function errorResponse(body: ScanErrorResponse, status: number) {
  return NextResponse.json(body, { status });
}

function isBlockedHost(hostname: string): boolean {
  const h = hostname.toLowerCase();
  if (h === "localhost" || h.endsWith(".local")) return true;
  if (h === "0.0.0.0" || h === "::1") return true;
  const ipv4 = h.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4) {
    const [a, b] = ipv4.slice(1).map(Number);
    if (a === 127) return true;
    if (a === 10) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 169 && b === 254) return true;
  }
  return false;
}

function normalizeUrl(raw: string): URL | null {
  let candidate = raw.trim();
  if (!candidate) return null;
  if (!/^https?:\/\//i.test(candidate)) {
    candidate = `https://${candidate}`;
  }
  try {
    const url = new URL(candidate);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    return url;
  } catch {
    return null;
  }
}

export async function POST(request: NextRequest) {
  let body: { url?: string };
  try {
    body = await request.json();
  } catch {
    return errorResponse({ error: "Request body must be valid JSON.", code: "INVALID_URL" }, 400);
  }

  const url = normalizeUrl(body.url ?? "");
  if (!url) {
    return errorResponse(
      { error: "That doesn't look like a valid URL. Try something like example.com.", code: "INVALID_URL" },
      400
    );
  }

  if (isBlockedHost(url.hostname)) {
    return errorResponse(
      { error: "Internal or private addresses can't be scanned.", code: "BLOCKED" },
      400
    );
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

  try {
    const res = await fetch(url.toString(), {
      signal: controller.signal,
      redirect: "follow",
      headers: {
        "User-Agent":
          "Mozilla/5.0 (compatible; AccessaBot/1.0; +https://accessa.app/about-bot)",
        Accept: "text/html,application/xhtml+xml",
      },
    });

    if (res.status === 403 || res.status === 406 || res.status === 429) {
      return errorResponse(
        {
          error:
            "This site appears to be blocking automated requests (bot protection). Try a different page, or check accessibility manually.",
          code: "BLOCKED",
        },
        502
      );
    }

    if (!res.ok) {
      return errorResponse(
        { error: `The site responded with an error (HTTP ${res.status}).`, code: "UNREACHABLE" },
        502
      );
    }

    const contentType = res.headers.get("content-type") || "";
    if (!contentType.includes("text/html")) {
      return errorResponse(
        { error: "That URL didn't return an HTML page to scan.", code: "NOT_HTML" },
        415
      );
    }

    const reader = res.body?.getReader();
    let html = "";
    if (reader) {
      let received = 0;
      const decoder = new TextDecoder();
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        received += value.byteLength;
        if (received > MAX_BODY_BYTES) {
          controller.abort();
          return errorResponse(
            { error: "That page is too large to scan.", code: "UNKNOWN" },
            413
          );
        }
        html += decoder.decode(value, { stream: true });
      }
    } else {
      html = await res.text();
    }

    const result = runAccessibilityChecks(html, url.toString());

    // Rule-based result is always the source of truth for score/issues.
    // Gemini only adds an optional plain-English summary on top — if it
    // fails or no key is set, the scan still returns a full valid result.
    const aiSummary = await generateAiSummary(result);
    if (aiSummary) {
      result.aiSummary = aiSummary;
    }

    return NextResponse.json(result, { status: 200 });
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      return errorResponse(
        { error: "The site took too long to respond.", code: "TIMEOUT" },
        504
      );
    }
    return errorResponse(
      { error: "Couldn't reach that site. Double-check the URL and try again.", code: "UNREACHABLE" },
      502
    );
  } finally {
    clearTimeout(timeout);
  }
}