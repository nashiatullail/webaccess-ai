import { GoogleGenerativeAI } from "@google/generative-ai";
import type { ScanResult } from "./types";

const SUMMARY_PROMPT = `You are an accessibility consultant writing a short executive summary for a non-technical small business owner. You will be given a JSON accessibility scan result (score, issue counts, issue titles). Write a plain-English summary in 2-3 sentences: how serious the situation is, and what to prioritize fixing first. Do not repeat raw numbers already shown elsewhere. Do not use markdown formatting. Respond with plain text only, no preamble.`;

/**
 * Generates a short natural-language summary of an already-computed
 * ScanResult using Gemini. This never touches scoring or issue
 * detection — the rule-based engine remains the source of truth.
 * Returns null on any failure so callers can skip the summary safely.
 */
export async function generateAiSummary(result: ScanResult): Promise<string | null> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;

  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({
      model: "gemini-3.6-flash",
      systemInstruction: SUMMARY_PROMPT,
    });

    const compactResult = {
      score: result.score,
      summary: result.summary,
      issueTitles: result.issues.map((i) => ({ title: i.title, severity: i.severity })),
    };

    const response = await model.generateContent(JSON.stringify(compactResult));
    const text = response.response.text().trim();
    return text.length > 0 ? text : null;
  } catch (err) {
    console.error("Gemini summary generation failed:", err);
    return null;
  }
}