export type Severity = "critical" | "moderate" | "minor";

export interface CodeFix {
  before: string;
  after: string;
}

export interface AccessibilityIssue {
  id: string;
  title: string;
  description: string;
  severity: Severity;
  wcagReference: string;
  wcagLevel: "A" | "AA" | "AAA";
  occurrences: number;
  examples: string[];
  fix: CodeFix;
}

export interface ScanSummary {
  critical: number;
  moderate: number;
  minor: number;
  totalIssues: number;
  totalOccurrences: number;
}

export interface ScanResult {
  url: string;
  scannedAt: string;
  score: number;
  summary: ScanSummary;
  issues: AccessibilityIssue[];
  pageTitle: string | null;
  aiSummary?: string;
}

export interface ScanErrorResponse {
  error: string;
  code:
    | "INVALID_URL"
    | "UNREACHABLE"
    | "BLOCKED"
    | "TIMEOUT"
    | "NOT_HTML"
    | "UNKNOWN";
}
export interface CrawlPageSummary {
  url: string;
  score: number;
  totalIssues: number;
  critical: number;
}

export interface CrawlResult {
  rootUrl: string;
  scannedAt: string;
  pages: ScanResult[];
  pageSummaries: CrawlPageSummary[];
  averageScore: number;
  totalCriticalIssues: number;
}