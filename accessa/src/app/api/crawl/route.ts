import { NextRequest, NextResponse } from "next/server";
import * as cheerio from "cheerio";
import { runAccessibilityChecks } from "@/lib/accessibility-checker";
import type { CrawlResult, CrawlPageSummary, ScanErrorResponse } from "@/lib/types";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 30;

const FETCH_TIMEOUT_MS = 10_000;
const MAX_PAGES = 5;
const MAX_BODY_BYTES = 2_000_000;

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
  if (!/^https?:\/\//i.test(candidate)) candidate = `https://${candidate}`;
  try {
    const url = new URL(candidate);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    return url;
  } catch {
    return null;
  }
}

async function fetchHtml(url: string): Promise<string | null> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      redirect: "follow",
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; AccessaBot/1.0; +https://accessa.app/about-bot)",
        Accept: "text/html,application/xhtml+xml",
      },
    });
    if (!res.ok) return null;
    const contentType = res.headers.get("content-type") || "";
    if (!contentType.includes("text/html")) return null;

    const reader = res.body?.getReader();
    if (!reader) return await res.text();

    let html = "";
    let received = 0;
    const decoder = new TextDecoder();
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      received += value.byteLength;
      if (received > MAX_BODY_BYTES) {
        controller.abort();
        break;
      }
      html += decoder.decode(value, { stream: true });
    }
    return html;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

/** Extracts same-origin, non-asset internal links from a page's HTML. */
function extractInternalLinks(html: string, base: URL): string[] {
  const $ = cheerio.load(html);
  const links = new Set<string>();

  $("a[href]").each((_, el) => {
    const href = $(el).attr("href");
    if (!href) return;
    try {
      const resolved = new URL(href, base);
      if (resolved.hostname !== base.hostname) return;
      if (resolved.protocol !== "http:" && resolved.protocol !== "https:") return;
      if (/\.(pdf|jpg|jpeg|png|gif|svg|zip|css|js|ico|xml)$/i.test(resolved.pathname)) return;
      resolved.hash = "";
      links.add(resolved.toString());
    } catch {
      // ignore unparsable hrefs (mailto:, tel:, javascript:, etc.)
    }
  });

  return Array.from(links);
}

export async function POST(request: NextRequest) {
  let body: { url?: string };
  try {
    body = await request.json();
  } catch {
    return errorResponse({ error: "Request body must be valid JSON.", code: "INVALID_URL" }, 400);
  }

  const rootUrl = normalizeUrl(body.url ?? "");
  if (!rootUrl) {
    return errorResponse(
      { error: "That doesn't look like a valid URL. Try something like example.com.", code: "INVALID_URL" },
      400
    );
  }
  if (isBlockedHost(rootUrl.hostname)) {
    return errorResponse({ error: "Internal or private addresses can't be scanned.", code: "BLOCKED" }, 400);
  }

  const homeHtml = await fetchHtml(rootUrl.toString());
  if (!homeHtml) {
    return errorResponse(
      { error: "Couldn't reach the homepage of that site. Double-check the URL.", code: "UNREACHABLE" },
      502
    );
  }

  const internalLinks = extractInternalLinks(homeHtml, rootUrl);
  const pageUrls = [rootUrl.toString(), ...internalLinks.filter((u) => u !== rootUrl.toString())].slice(
    0,
    MAX_PAGES
  );

  // Scan the homepage (already fetched) plus each additional page, in parallel.
  const pageResults = await Promise.all(
    pageUrls.map(async (pageUrl, i) => {
      const html = i === 0 ? homeHtml : await fetchHtml(pageUrl);
      if (!html) return null;
      return runAccessibilityChecks(html, pageUrl);
    })
  );

  const pages = pageResults.filter((r): r is NonNullable<typeof r> => r !== null);

  if (pages.length === 0) {
    return errorResponse(
      { error: "None of the pages on that site could be scanned.", code: "UNREACHABLE" },
      502
    );
  }

  const pageSummaries: CrawlPageSummary[] = pages.map((p) => ({
    url: p.url,
    score: p.score,
    totalIssues: p.summary.totalIssues,
    critical: p.summary.critical,
  }));

  const averageScore = Math.round(pages.reduce((sum, p) => sum + p.score, 0) / pages.length);
  const totalCriticalIssues = pages.reduce((sum, p) => sum + p.summary.critical, 0);

  const result: CrawlResult = {
    rootUrl: rootUrl.toString(),
    scannedAt: new Date().toISOString(),
    pages,
    pageSummaries,
    averageScore,
    totalCriticalIssues,
  };

  return NextResponse.json(result, { status: 200 });
}