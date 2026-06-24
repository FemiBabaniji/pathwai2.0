const STOP_WORDS = new Set([
  "a", "an", "and", "are", "as", "at", "be", "for", "from", "i",
  "in", "is", "looking", "me", "my", "of", "on", "or", "our",
  "someone", "that", "the", "to", "we", "with",
]);

const QUERY_EXPANSIONS: Record<string, string[]> = {
  advisor: ["mentor", "mentorship", "guidance"],
  ai: ["artificial", "intelligence", "ml", "machine", "learning"],
  brand: ["branding", "marketing", "storytelling", "pr"],
  branding: ["brand", "marketing", "storytelling", "pr"],
  capital: ["fundraising", "investor", "investors", "finance"],
  clinical: ["health", "healthcare", "care"],
  cofounder: ["co-founder", "cofounder"],
  "co-founder": ["cofounder", "co-founder"],
  founder: ["founders"],
  founders: ["founder"],
  fundraising: ["investor", "investors", "capital", "finance", "financial"],
  growth: ["marketing", "distribution", "gtm", "revenue"],
  gtm: ["go", "to", "market", "growth", "distribution"],
  health: ["healthcare", "wellness", "care", "clinical"],
  healthcare: ["health", "wellness", "care", "clinical"],
  investor: ["investors", "fundraising", "seed", "capital"],
  investors: ["investor", "fundraising", "seed", "capital"],
  marketing: ["brand", "branding", "growth", "pr"],
  mentor: ["mentorship", "advisor", "guidance"],
  mentorship: ["mentor", "advisor", "guidance"],
  operations: ["ops", "workflow", "process"],
  ops: ["operations", "workflow", "process"],
  product: ["roadmap", "ux", "strategy"],
  revenue: ["sales", "pricing", "growth"],
  technical: ["tech", "product", "engineering", "development"],
  tech: ["technical", "product", "engineering", "development"],
};

export function normalizeText(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

function stemToken(token: string) {
  if (token.length <= 4) return token;
  return token.replace(/(ing|ers|ies|ied|ed|es|s)$/g, "").trim();
}

export function tokenize(value: string) {
  return normalizeText(value)
    .split(/\s+/g)
    .map(stemToken)
    .filter((token) => token.length > 1 && !STOP_WORDS.has(token));
}

export function uniqueStrings(values: string[]) {
  const seen = new Set<string>();
  return values.filter((value) => {
    const key = value.trim().toLowerCase();
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function expandQueryTokens(query: string) {
  const baseTokens = tokenize(query);
  const expanded = [...baseTokens];

  for (const token of baseTokens) {
    for (const variant of QUERY_EXPANSIONS[token] ?? []) {
      expanded.push(...tokenize(variant));
    }
  }

  return uniqueStrings(expanded);
}

export function buildSemanticTokenSet(value: string | ReadonlyArray<string>) {
  const tokens = new Set<string>();
  const entries = Array.isArray(value) ? value : [value];

  for (const entry of entries) {
    for (const token of tokenize(entry)) {
      tokens.add(token);
      for (const variant of QUERY_EXPANSIONS[token] ?? []) {
        for (const expanded of tokenize(variant)) {
          tokens.add(expanded);
        }
      }
    }
  }

  return tokens;
}
