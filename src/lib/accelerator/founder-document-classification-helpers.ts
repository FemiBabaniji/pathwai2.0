import type { FounderDocumentClassification } from "./founder-document-classification";

function countKeywordMatches(value: string, keywords: readonly string[]) {
  return keywords.reduce((count, keyword) => count + (value.includes(keyword) ? 1 : 0), 0);
}

function looksMetricHeavy(value: string) {
  const digitMatches = value.match(/\d/g) ?? [];
  const metricTokens = ["mrr", "arr", "revenue", "growth", "retention", "conversion", "gmv", "pipeline"];
  return digitMatches.length >= 8 || countKeywordMatches(value, metricTokens) >= 2;
}

export function scoreFounderDocumentClassification(args: {
  classification: Exclude<FounderDocumentClassification, "supporting_document">;
  fileName: string;
  mimeType: string;
  text: string;
}) {
  const keywordMap: Record<Exclude<FounderDocumentClassification, "supporting_document">, readonly string[]> = {
    pitch_deck: ["deck", "pitch", "investor", "seed", "series", "slides", "problem", "solution", "traction", "ask", "raise", "gtm", "go-to-market"],
    one_pager: ["one pager", "one-pager", "onepager", "brief", "overview", "fact sheet", "snapshot", "company overview", "mission"],
    traction_report: ["traction", "metrics", "report", "kpi", "growth", "mrr", "arr", "gmv", "revenue", "users", "customers", "churn", "retention", "conversion"],
    case_study: ["case study", "customer story", "pilot", "challenge", "solution", "outcome", "results", "impact", "testimonial", "implementation"],
    press: ["press", "media", "announcement", "release", "feature", "coverage", "news", "featured in", "press release", "business wire", "techcrunch", "forbes"],
    passport: ["passport", "passport no", "passport number", "date of birth", "nationality", "country code", "given name", "surname"],
    police_certificate: ["police certificate", "clearance certificate", "criminal record", "passport seva", "psk", "certificate of no criminal conviction"],
    id_document: ["national id", "identity card", "government id", "aadhaar", "aadhaar card", "driver license", "driver's licence", "driver's license"],
    financial_proof: ["bank statement", "proof of funds", "account balance", "closing balance", "deposit", "transaction history", "financial institution"],
    immigration_form: ["imm", "schedule a", "additional family information", "generic application form", "economic class", "background declaration", "ircc"],
  };

  const mimeType = args.mimeType;
  const combined = `${args.fileName} ${args.text}`;
  let score = countKeywordMatches(combined, keywordMap[args.classification]);

  if (args.classification === "pitch_deck" && (mimeType.includes("presentation") || mimeType.includes("powerpoint"))) {
    score += 3;
  }

  if (args.classification === "one_pager" && mimeType.includes("pdf")) {
    score += 1;
  }

  if (args.classification === "traction_report" && looksMetricHeavy(args.text)) {
    score += 3;
  }

  if (args.classification === "press" && (args.text.includes("announced") || args.text.includes("announces"))) {
    score += 2;
  }

  if ((args.classification === "passport" || args.classification === "id_document") && mimeType.startsWith("image/")) {
    score += 2;
  }

  if (args.classification === "financial_proof" && mimeType.includes("pdf")) {
    score += 1;
  }

  return score;
}

function buildLineKeywords(classification: FounderDocumentClassification) {
  switch (classification) {
    case "pitch_deck":
      return ["problem", "solution", "market", "traction", "ask", "team", "business model", "go-to-market", "raise"];
    case "one_pager":
      return ["overview", "mission", "product", "company", "who we are", "why now", "summary", "ask"];
    case "traction_report":
      return ["mrr", "arr", "revenue", "growth", "retention", "users", "customers", "pipeline", "conversion", "gmv", "%", "$"];
    case "case_study":
      return ["customer", "client", "challenge", "solution", "outcome", "results", "impact", "pilot", "testimonial"];
    case "press":
      return ["announced", "announces", "featured", "interview", "article", "publication", "press", "news"];
    case "passport":
      return ["passport", "nationality", "date of birth", "expiry", "issuing authority", "surname", "given name"];
    case "police_certificate":
      return ["police", "certificate", "clearance", "passport seva", "criminal record", "issue date"];
    case "id_document":
      return ["identity", "aadhaar", "government id", "driver", "license", "licence", "card"];
    case "financial_proof":
      return ["balance", "statement", "deposit", "account", "transaction", "$", "cad", "inr"];
    case "immigration_form":
      return ["imm", "schedule", "ircc", "declaration", "applicant", "family information", "signature"];
    default:
      return [];
  }
}

export function scoreFounderDocumentExcerptLine(args: {
  line: string;
  classification: FounderDocumentClassification;
  index: number;
}) {
  const normalized = args.line.toLowerCase();
  let score = 0;

  if (args.index < 2) score += 2;
  if (args.index < 5) score += 1;

  score += countKeywordMatches(normalized, buildLineKeywords(args.classification));

  if (args.classification === "traction_report" && /[\d$%]/.test(normalized)) {
    score += 3;
  }

  if (args.classification === "pitch_deck" && (normalized.startsWith("slide") || normalized.endsWith(":"))) {
    score += 2;
  }

  if (args.classification === "press" && args.index === 0) {
    score += 3;
  }

  return score;
}
