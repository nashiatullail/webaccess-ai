import * as cheerio from "cheerio";
import type { Element } from "domhandler";
import type { AccessibilityIssue, ScanResult, ScanSummary, Severity } from "./types";

const SEVERITY_WEIGHT: Record<Severity, number> = {
  critical: 10,
  moderate: 5,
  minor: 2,
};

const NON_DESCRIPTIVE_PHRASES = [
  "click here",
  "here",
  "read more",
  "learn more",
  "more",
  "link",
  "this link",
  "more info",
  "details",
  "go",
];

/** Truncate + collapse whitespace so HTML examples stay readable in the UI. */
function cleanSnippet(html: string, max = 180): string {
  const collapsed = html.replace(/\s+/g, " ").trim();
  return collapsed.length > max ? collapsed.slice(0, max) + "…" : collapsed;
}

function outerHtmlOf($: cheerio.CheerioAPI, el: Element): string {
  return cleanSnippet($.html(el) ?? "");
}

/** Parses a CSS color (#hex, rgb/rgba) into [r,g,b], or null if unparseable. */
function parseColor(value: string): [number, number, number] | null {
  const v = value.trim().toLowerCase();
  const hexMatch = v.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/);
  if (hexMatch) {
    let hex = hexMatch[1];
    if (hex.length === 3) {
      hex = hex.split("").map((c) => c + c).join("");
    }
    const num = parseInt(hex, 16);
    return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
  }
  const rgbMatch = v.match(/^rgba?\(([^)]+)\)$/);
  if (rgbMatch) {
    const parts = rgbMatch[1].split(",").map((p) => parseFloat(p.trim()));
    if (parts.length >= 3 && parts.every((n) => !Number.isNaN(n))) {
      return [parts[0], parts[1], parts[2]];
    }
  }
  return null;
}

function relativeLuminance([r, g, b]: [number, number, number]): number {
  const srgb = [r, g, b].map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * srgb[0] + 0.7152 * srgb[1] + 0.0722 * srgb[2];
}

function contrastRatio(
  a: [number, number, number],
  b: [number, number, number]
): number {
  const l1 = relativeLuminance(a);
  const l2 = relativeLuminance(b);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

interface IssueBuilder {
  id: string;
  title: string;
  description: string;
  severity: Severity;
  wcagReference: string;
  wcagLevel: "A" | "AA" | "AAA";
  fix: { before: string; after: string };
  examples: string[];
}

function pushIssue(issues: IssueBuilder[], builder: Omit<IssueBuilder, "examples"> & { examples: string[] }) {
  if (builder.examples.length === 0) return;
  issues.push(builder);
}

/**
 * Runs a fixed set of WCAG-derived heuristic checks against a parsed HTML
 * document. Every check is static/rule-based — no network calls, no
 * headless browser, no paid API.
 */
export function runAccessibilityChecks(html: string, url: string): ScanResult {
  const $ = cheerio.load(html);
  const builders: IssueBuilder[] = [];

  // ---- 1. Images missing alt text (critical) ----
  const missingAlt: string[] = [];
  $("img").each((_, el) => {
    const $el = $(el);
    const alt = $el.attr("alt");
    const role = $el.attr("role");
    if (role === "presentation" || role === "none") return;
    if (alt === undefined) missingAlt.push(outerHtmlOf($, el));
  });
  pushIssue(builders, {
    id: "img-alt",
    title: "Images missing alt text",
    description:
      "Screen readers cannot describe these images to visually impaired users. Every meaningful image needs an alt attribute; purely decorative images should use alt=\"\" so screen readers skip them.",
    severity: "critical",
    wcagReference: "WCAG 1.1.1 Non-text Content",
    wcagLevel: "A",
    fix: {
      before: '<img src="team-photo.jpg">',
      after: '<img src="team-photo.jpg" alt="Our team at the 2024 offsite">',
    },
    examples: missingAlt,
  });

  // ---- 2. Form inputs without labels (critical) ----
  const unlabeledInputs: string[] = [];
  $("input, select, textarea").each((_, el) => {
    const $el = $(el);
    const type = ($el.attr("type") || "").toLowerCase();
    if (["hidden", "submit", "button", "reset", "image"].includes(type)) return;
    const id = $el.attr("id");
    const ariaLabel = $el.attr("aria-label");
    const ariaLabelledby = $el.attr("aria-labelledby");
    const hasWrappingLabel = $el.closest("label").length > 0;
    const hasForLabel = id ? $(`label[for="${id}"]`).length > 0 : false;
    if (!ariaLabel && !ariaLabelledby && !hasWrappingLabel && !hasForLabel) {
      unlabeledInputs.push(outerHtmlOf($, el));
    }
  });
  pushIssue(builders, {
    id: "form-label",
    title: "Form fields missing labels",
    description:
      "These inputs have no programmatic label, so screen reader users hear only \"edit text\" with no indication of what to enter. Every field needs a <label>, aria-label, or aria-labelledby.",
    severity: "critical",
    wcagReference: "WCAG 1.3.1 / 4.1.2 Name, Role, Value",
    wcagLevel: "A",
    fix: {
      before: '<input type="email" name="email">',
      after:
        '<label for="email">Email address</label>\n<input type="email" id="email" name="email">',
    },
    examples: unlabeledInputs,
  });

  // ---- 3. Non-descriptive link text (moderate) ----
  const badLinks: string[] = [];
  $("a[href]").each((_, el) => {
    const $el = $(el);
    const text = $el.text().trim().toLowerCase();
    const ariaLabel = $el.attr("aria-label");
    if (ariaLabel) return;
    if (text.length === 0) {
      const hasImgAlt = $el.find("img[alt]").filter((_, i) => !!$(i).attr("alt")?.trim()).length > 0;
      if (!hasImgAlt) badLinks.push(outerHtmlOf($, el));
      return;
    }
    if (NON_DESCRIPTIVE_PHRASES.includes(text)) {
      badLinks.push(outerHtmlOf($, el));
    }
  });
  pushIssue(builders, {
    id: "link-text",
    title: "Non-descriptive link text",
    description:
      "Links like \"click here\" or \"read more\" are meaningless out of context — screen reader users often navigate by pulling up a list of all links on the page. Link text should describe the destination.",
    severity: "moderate",
    wcagReference: "WCAG 2.4.4 Link Purpose (In Context)",
    wcagLevel: "A",
    fix: {
      before: '<a href="/pricing">Click here</a>',
      after: '<a href="/pricing">View pricing plans</a>',
    },
    examples: badLinks,
  });

  // ---- 4. Heading structure (moderate) ----
  const headingIssues: string[] = [];
  const headings = $("h1, h2, h3, h4, h5, h6")
    .toArray()
    .map((el) => ({ level: parseInt(el.tagName.slice(1), 10), el }));
  const h1Count = headings.filter((h) => h.level === 1).length;
  if (h1Count === 0) {
    headingIssues.push("No <h1> found on the page");
  } else if (h1Count > 1) {
    headingIssues.push(`${h1Count} separate <h1> elements found on the page`);
  }
  let prevLevel = 0;
  for (const { level, el } of headings) {
    if (prevLevel !== 0 && level > prevLevel + 1) {
      headingIssues.push(
        `Heading level skips from h${prevLevel} to h${level}: ${outerHtmlOf($, el)}`
      );
    }
    prevLevel = level;
  }
  pushIssue(builders, {
    id: "heading-structure",
    title: "Improper heading structure",
    description:
      "Screen reader users navigate pages by jumping between headings. A missing h1, multiple h1s, or skipped levels (h2 straight to h4) breaks that mental map of the page.",
    severity: "moderate",
    wcagReference: "WCAG 1.3.1 Info and Relationships",
    wcagLevel: "A",
    fix: {
      before: "<h1>Page title</h1>\n<h4>Section title</h4>",
      after: "<h1>Page title</h1>\n<h2>Section title</h2>",
    },
    examples: headingIssues,
  });

  // ---- 5. Missing lang attribute (moderate) ----
  const htmlLang = $("html").attr("lang");
  pushIssue(builders, {
    id: "html-lang",
    title: "Missing document language",
    description:
      "Without a lang attribute on <html>, screen readers guess the language and often mispronounce content — especially a problem for multilingual visitors.",
    severity: "moderate",
    wcagReference: "WCAG 3.1.1 Language of Page",
    wcagLevel: "A",
    fix: {
      before: "<html>",
      after: '<html lang="en">',
    },
    examples: htmlLang ? [] : ["<html> — no lang attribute set"],
  });

  // ---- 6. Missing document title (critical) ----
  const title = $("title").text().trim();
  pushIssue(builders, {
    id: "doc-title",
    title: "Missing or empty page title",
    description:
      "The <title> is the first thing a screen reader announces and is what shows in browser tabs and search results. An empty or missing title leaves users without page context.",
    severity: "critical",
    wcagReference: "WCAG 2.4.2 Page Titled",
    wcagLevel: "A",
    fix: {
      before: "<title></title>",
      after: "<title>Pricing — Accessa</title>",
    },
    examples: title ? [] : ["<title> is missing or empty"],
  });

  // ---- 7. Buttons without accessible names (critical) ----
  const unnamedButtons: string[] = [];
  $("button").each((_, el) => {
    const $el = $(el);
    const text = $el.text().trim();
    const ariaLabel = $el.attr("aria-label");
    const ariaLabelledby = $el.attr("aria-labelledby");
    if (!text && !ariaLabel && !ariaLabelledby) {
      unnamedButtons.push(outerHtmlOf($, el));
    }
  });
  $('[role="button"]').each((_, el) => {
    const $el = $(el);
    const text = $el.text().trim();
    if (!text && !$el.attr("aria-label") && !$el.attr("aria-labelledby")) {
      unnamedButtons.push(outerHtmlOf($, el));
    }
  });
  pushIssue(builders, {
    id: "button-name",
    title: "Buttons with no accessible name",
    description:
      "Icon-only buttons (like a search or menu toggle) with no text or aria-label are announced as just \"button\" — giving no clue what they do.",
    severity: "critical",
    wcagReference: "WCAG 4.1.2 Name, Role, Value",
    wcagLevel: "A",
    fix: {
      before: '<button><svg>...</svg></button>',
      after: '<button aria-label="Open menu"><svg>...</svg></button>',
    },
    examples: unnamedButtons,
  });

  // ---- 8. Tables without headers (moderate) ----
  const tablesWithoutHeaders: string[] = [];
  $("table").each((_, el) => {
    const $el = $(el);
    const hasTh = $el.find("th").length > 0;
    const hasScope = $el.find("[scope]").length > 0;
    if (!hasTh && !hasScope) {
      const rowCount = $el.find("tr").length;
      if (rowCount > 1) tablesWithoutHeaders.push(outerHtmlOf($, el));
    }
  });
  pushIssue(builders, {
    id: "table-headers",
    title: "Data tables missing header cells",
    description:
      "Without <th> header cells, screen reader users can't tell which column or row a data cell belongs to as they navigate the table.",
    severity: "moderate",
    wcagReference: "WCAG 1.3.1 Info and Relationships",
    wcagLevel: "A",
    fix: {
      before: "<tr><td>Plan</td><td>Price</td></tr>",
      after: '<tr><th scope="col">Plan</th><th scope="col">Price</th></tr>',
    },
    examples: tablesWithoutHeaders,
  });

  // ---- 9. iframes without titles (moderate) ----
  const untitledIframes: string[] = [];
  $("iframe").each((_, el) => {
    const $el = $(el);
    if (!$el.attr("title")?.trim()) {
      untitledIframes.push(outerHtmlOf($, el));
    }
  });
  pushIssue(builders, {
    id: "iframe-title",
    title: "Embedded frames without a title",
    description:
      "An <iframe> without a title is announced as just \"iframe\" — for embedded videos, maps, or widgets, users have no idea what the embedded content is before entering it.",
    severity: "moderate",
    wcagReference: "WCAG 4.1.2 Name, Role, Value",
    wcagLevel: "A",
    fix: {
      before: '<iframe src="https://maps.example.com/embed">',
      after: '<iframe src="https://maps.example.com/embed" title="Map of our office location">',
    },
    examples: untitledIframes,
  });

  // ---- 10. Low-contrast inline text (critical when detectable) ----
  const lowContrast: string[] = [];
  $("[style]").each((_, el) => {
    const style = $(el).attr("style") || "";
    const colorMatch = style.match(/(?:^|;)\s*color\s*:\s*([^;]+)/i);
    const bgMatch = style.match(/(?:^|;)\s*background(?:-color)?\s*:\s*([^;]+)/i);
    if (!colorMatch || !bgMatch) return;
    const fg = parseColor(colorMatch[1]);
    const bg = parseColor(bgMatch[1]);
    if (!fg || !bg) return;
    const ratio = contrastRatio(fg, bg);
    if (ratio < 4.5) {
      lowContrast.push(`${outerHtmlOf($, el)} (ratio ≈ ${ratio.toFixed(2)}:1)`);
    }
  });
  pushIssue(builders, {
    id: "color-contrast",
    title: "Low color contrast in inline styles",
    description:
      "Text with a contrast ratio below 4.5:1 against its background is hard to read for users with low vision or in bright sunlight. Detected from inline color/background-color styles — stylesheet-driven contrast issues may need a full visual audit to catch as well.",
    severity: "critical",
    wcagReference: "WCAG 1.4.3 Contrast (Minimum)",
    wcagLevel: "AA",
    fix: {
      before: 'style="color: #999999; background-color: #ffffff;"',
      after: 'style="color: #595959; background-color: #ffffff;" /* 7:1 ratio */',
    },
    examples: lowContrast,
  });

  // ---- 11. Missing viewport meta tag (minor) ----
  const viewport = $('meta[name="viewport"]').length > 0;
  pushIssue(builders, {
    id: "viewport-meta",
    title: "Missing responsive viewport tag",
    description:
      "Without a viewport meta tag, mobile browsers render a desktop-width layout and force users to pinch-zoom, which is especially difficult for users with motor impairments.",
    severity: "minor",
    wcagReference: "WCAG 1.4.10 Reflow",
    wcagLevel: "AA",
    fix: {
      before: "<head>\n  <title>My Site</title>\n</head>",
      after:
        '<head>\n  <title>My Site</title>\n  <meta name="viewport" content="width=device-width, initial-scale=1">\n</head>',
    },
    examples: viewport ? [] : ["No <meta name=\"viewport\"> tag found"],
  });

  // ---- 12. Skip-to-content link ----
  const skipLinkPresent =
    $('a[href^="#"]').filter((_, el) => /skip/i.test($(el).text())).length > 0;
  pushIssue(builders, {
    id: "skip-link",
    title: "No \"skip to content\" link",
    description:
      "Keyboard users must tab through the entire navigation on every page load without a skip link, which is tedious on sites with long menus.",
    severity: "minor",
    wcagReference: "WCAG 2.4.1 Bypass Blocks",
    wcagLevel: "A",
    fix: {
      before: "<body>\n  <nav>...</nav>",
      after:
        '<body>\n  <a href="#main" class="skip-link">Skip to content</a>\n  <nav>...</nav>\n  <main id="main">',
    },
    examples: skipLinkPresent ? [] : ["No skip-navigation link found before the main content"],
  });

  // ---- 13. Autoplaying media without controls (moderate) ----
  const badMedia: string[] = [];
  $("video, audio").each((_, el) => {
    const $el = $(el);
    const autoplay = $el.attr("autoplay") !== undefined;
    const muted = $el.attr("muted") !== undefined;
    const controls = $el.attr("controls") !== undefined;
    if (autoplay && !muted && !controls) {
      badMedia.push(outerHtmlOf($, el));
    }
  });
  pushIssue(builders, {
    id: "autoplay-media",
    title: "Autoplaying media without controls",
    description:
      "Audio or video that autoplays with sound and no visible controls can drown out screen readers and can't be paused by users who need to.",
    severity: "moderate",
    wcagReference: "WCAG 1.4.2 Audio Control",
    wcagLevel: "A",
    fix: {
      before: '<video src="promo.mp4" autoplay></video>',
      after: '<video src="promo.mp4" autoplay muted controls></video>',
    },
    examples: badMedia,
  });

  // Build final issue list with counts.
  const issues: AccessibilityIssue[] = builders.map((b) => ({
    id: b.id,
    title: b.title,
    description: b.description,
    severity: b.severity,
    wcagReference: b.wcagReference,
    wcagLevel: b.wcagLevel,
    occurrences: b.examples.length,
    examples: b.examples.slice(0, 5),
    fix: b.fix,
  }));

  const summary: ScanSummary = {
    critical: issues.filter((i) => i.severity === "critical").length,
    moderate: issues.filter((i) => i.severity === "moderate").length,
    minor: issues.filter((i) => i.severity === "minor").length,
    totalIssues: issues.length,
    totalOccurrences: issues.reduce((sum, i) => sum + i.occurrences, 0),
  };

  const deduction = issues.reduce((sum, issue) => {
    const perOccurrence = SEVERITY_WEIGHT[issue.severity];
    const capped = Math.min(issue.occurrences, 5);
    return sum + perOccurrence + (capped - 1) * (perOccurrence / 2);
  }, 0);

  const score = Math.max(0, Math.min(100, Math.round(100 - deduction)));

  const severityOrder: Record<Severity, number> = { critical: 0, moderate: 1, minor: 2 };
  issues.sort((a, b) => severityOrder[a.severity] - severityOrder[b.severity]);

  return {
    url,
    scannedAt: new Date().toISOString(),
    score,
    summary,
    issues,
    pageTitle: title || null,
  };
}