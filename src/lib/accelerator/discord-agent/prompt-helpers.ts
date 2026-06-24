export const DIRECTORY_KEYWORDS = [
  "connect",
  "connection",
  "connections",
  "directory",
  "find founders",
  "find startups",
  "intro",
  "intros",
  "introduce",
  "match",
  "matches",
  "mentor",
  "network",
  "search directory",
  "search the directory",
  "who can help",
  "who knows",
  "who should i meet",
  "who should we meet",
];

export const STARTUP_ADVICE_KEYWORDS = [
  "advice",
  "focus",
  "help",
  "improve",
  "next step",
  "next move",
  "prioritize",
  "strategy",
  "what should",
  "how can",
  "go to market",
  "go-to-market",
  "fundraising",
  "sales",
  "traction",
];

export const SUMMARY_KEYWORDS = [
  "about this founder",
  "about this startup",
  "profile",
  "quick summary",
  "summarize",
  "summary",
  "tell me about",
  "what are they building",
  "what does this startup do",
  "who is this founder",
  "who is this startup",
];

export function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function normalizePromptText(value: string) {
  return value.replace(/\s+/g, " ").trim();
}

export function includesKeyword(text: string, keywords: readonly string[]) {
  return keywords.some((keyword) => text.includes(keyword));
}
