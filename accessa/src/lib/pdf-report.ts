import jsPDF from "jspdf";
import type { ScanResult, Severity } from "./types";

const SEVERITY_COLOR: Record<Severity, [number, number, number]> = {
  critical: [220, 38, 38],
  moderate: [217, 119, 6],
  minor: [100, 116, 139],
};

const PAGE_WIDTH = 595.28; // A4 in pt
const PAGE_HEIGHT = 841.89;
const MARGIN = 48;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN * 2;

function scoreColor(score: number): [number, number, number] {
  if (score >= 80) return [22, 163, 74];
  if (score >= 50) return [217, 119, 6];
  return [220, 38, 38];
}

/** Generates and triggers a download of a PDF summary of a scan result. */
export function downloadPdfReport(result: ScanResult): void {
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  let y = MARGIN;

  function ensureSpace(needed: number) {
    if (y + needed > PAGE_HEIGHT - MARGIN) {
      doc.addPage();
      y = MARGIN;
    }
  }

  function addWrappedText(
    text: string,
    x: number,
    maxWidth: number,
    fontSize: number,
    lineHeight = fontSize * 1.35
  ) {
    doc.setFontSize(fontSize);
    const lines = doc.splitTextToSize(text, maxWidth) as string[];
    for (const line of lines) {
      ensureSpace(lineHeight);
      doc.text(line, x, y);
      y += lineHeight;
    }
  }

  // ---- Header ----
  doc.setFillColor(79, 70, 229);
  doc.rect(0, 0, PAGE_WIDTH, 90, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(22);
  doc.setFont("helvetica", "bold");
  doc.text("Accessa", MARGIN, 42);
  doc.setFontSize(11);
  doc.setFont("helvetica", "normal");
  doc.text("Website Accessibility Report", MARGIN, 62);
  y = 120;

  // ---- Scan info ----
  doc.setTextColor(30, 41, 59);
  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  let hostname = result.url;
  try {
    hostname = new URL(result.url).hostname;
  } catch {
    // keep raw url
  }
  doc.text(`URL: ${hostname}`, MARGIN, y);
  y += 16;
  doc.text(`Scanned: ${new Date(result.scannedAt).toLocaleString()}`, MARGIN, y);
  y += 30;

  // ---- Score ----
  const [sr, sg, sb] = scoreColor(result.score);
  doc.setFontSize(36);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(sr, sg, sb);
  doc.text(`${result.score}`, MARGIN, y + 30);
  doc.setFontSize(11);
  doc.setTextColor(100, 116, 139);
  doc.setFont("helvetica", "normal");
  doc.text("/ 100 Accessibility Score", MARGIN + 60, y + 22);
  y += 55;

  // ---- Summary tiles ----
  const tiles: { label: string; value: number; color: [number, number, number] }[] = [
    { label: "Critical", value: result.summary.critical, color: SEVERITY_COLOR.critical },
    { label: "Moderate", value: result.summary.moderate, color: SEVERITY_COLOR.moderate },
    { label: "Minor", value: result.summary.minor, color: SEVERITY_COLOR.minor },
  ];
  const tileWidth = CONTENT_WIDTH / 3;
  tiles.forEach((tile, i) => {
    const x = MARGIN + i * tileWidth;
    doc.setFontSize(18);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...tile.color);
    doc.text(`${tile.value}`, x, y);
    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(100, 116, 139);
    doc.text(tile.label.toUpperCase(), x, y + 14);
  });
  y += 40;

  doc.setDrawColor(226, 232, 240);
  doc.line(MARGIN, y, PAGE_WIDTH - MARGIN, y);
  y += 24;

  // ---- Issues ----
  if (result.summary.totalIssues === 0) {
    doc.setFontSize(12);
    doc.setTextColor(22, 163, 74);
    doc.setFont("helvetica", "bold");
    doc.text("No accessibility issues detected by our rule set.", MARGIN, y);
    y += 20;
  } else {
    doc.setFontSize(14);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(30, 41, 59);
    doc.text("Issues Found", MARGIN, y);
    y += 24;

    result.issues.forEach((issue, index) => {
      ensureSpace(70);

      // Severity dot + title
      const color = SEVERITY_COLOR[issue.severity];
      doc.setFillColor(...color);
      doc.circle(MARGIN + 4, y - 4, 3, "F");

      doc.setFontSize(12);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(30, 41, 59);
      doc.text(`${index + 1}. ${issue.title}`, MARGIN + 14, y);

      doc.setFontSize(9);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(...color);
      const severityLabel = issue.severity.toUpperCase();
      doc.text(severityLabel, PAGE_WIDTH - MARGIN - doc.getTextWidth(severityLabel), y);
      y += 16;

      doc.setFontSize(9);
      doc.setTextColor(100, 116, 139);
      doc.text(`${issue.wcagReference} · Level ${issue.wcagLevel} · ${issue.occurrences} occurrence(s)`, MARGIN + 14, y);
      y += 16;

      doc.setTextColor(71, 85, 105);
      addWrappedText(issue.description, MARGIN + 14, CONTENT_WIDTH - 14, 9.5);
      y += 6;

      // Fix snippet
      ensureSpace(40);
      doc.setFillColor(248, 250, 252);
      const fixText = `Fix: ${issue.fix.after}`;
      const fixLines = doc.splitTextToSize(fixText, CONTENT_WIDTH - 28) as string[];
      const boxHeight = fixLines.length * 12 + 12;
      doc.rect(MARGIN + 14, y - 10, CONTENT_WIDTH - 14, boxHeight, "F");
      doc.setFontSize(8.5);
      doc.setFont("courier", "normal");
      doc.setTextColor(30, 41, 59);
      let fixY = y;
      fixLines.forEach((line) => {
        doc.text(line, MARGIN + 20, fixY);
        fixY += 12;
      });
      doc.setFont("helvetica", "normal");
      y = fixY + 18;
    });
  }

  // ---- Footer on every page ----
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184);
    doc.text(
      "Generated by Accessa — a fast first-pass tool, not a certified WCAG conformance audit.",
      MARGIN,
      PAGE_HEIGHT - 24
    );
    doc.text(`Page ${i} of ${pageCount}`, PAGE_WIDTH - MARGIN - 50, PAGE_HEIGHT - 24);
  }

  const filename = `accessa-report-${hostname.replace(/[^a-z0-9]/gi, "-")}.pdf`;
  doc.save(filename);
}