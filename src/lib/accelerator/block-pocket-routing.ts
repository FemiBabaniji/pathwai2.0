import type { AcceleratorBlockPocket, AcceleratorBlockPocketIndex } from "./block-pocket-index";

function unique(values: readonly string[]) {
  return [...new Set(values)];
}

function queryTerms(query: string | null | undefined) {
  return unique((query ?? "").toLowerCase().split(/[^a-z0-9]+/g).filter((term) => term.length > 2));
}

function timeScore(pocket: AcceleratorBlockPocket, query: string | null | undefined) {
  if (!pocket.occurredAt) return 0;
  const time = Date.parse(pocket.occurredAt);
  if (Number.isNaN(time)) return 0;

  const text = (query ?? "").toLowerCase();
  const now = Date.now();
  const ageDays = Math.max(0, (now - time) / 86_400_000);
  if (/\b(latest|recent|new|newest|current|last)\b/.test(text)) {
    return Math.max(0, 6 - Math.min(6, ageDays / 14));
  }
  if (/\b(old|oldest|earlier|first|initial|before)\b/.test(text)) {
    return Math.min(6, ageDays / 30);
  }
  return 0;
}

function lexicalScore(pocket: AcceleratorBlockPocket, terms: readonly string[]) {
  return terms.reduce((score, term) => {
    if (pocket.label.toLowerCase().includes(term)) return score + 5;
    if (pocket.tags.some((tag) => tag.toLowerCase().includes(term))) return score + 4;
    if (pocket.searchText.includes(term)) return score + 2;
    return score;
  }, pocket.level === "block" ? 1 : 0);
}

function compareByTime(left: AcceleratorBlockPocket, right: AcceleratorBlockPocket) {
  const leftTime = left.occurredAt ? Date.parse(left.occurredAt) : 0;
  const rightTime = right.occurredAt ? Date.parse(right.occurredAt) : 0;
  return (Number.isNaN(rightTime) ? 0 : rightTime) - (Number.isNaN(leftTime) ? 0 : leftTime);
}

export function rankAcceleratorBlockPocketsForQuery(index: AcceleratorBlockPocketIndex, query: string | null | undefined) {
  const terms = queryTerms(query);
  const hasTimeIntent = /\b(latest|recent|new|newest|current|last|old|oldest|earlier|first|initial|before)\b/i.test(query ?? "");
  if (terms.length === 0 && !hasTimeIntent) return [...index.pockets].sort(compareByTime);

  return index.pockets
    .map((pocket) => ({
      pocket,
      score: lexicalScore(pocket, terms) + timeScore(pocket, query),
    }))
    .filter((entry) => entry.score > 0)
    .sort((left, right) => (
      right.score - left.score
      || compareByTime(left.pocket, right.pocket)
      || left.pocket.path.join("/").localeCompare(right.pocket.path.join("/"))
    ))
    .map((entry) => entry.pocket);
}

export function renderAcceleratorBlockPocketIndexLines(args: {
  index: AcceleratorBlockPocketIndex;
  query?: string | null;
  maxPockets?: number;
}) {
  return rankAcceleratorBlockPocketsForQuery(args.index, args.query)
    .filter((pocket) => pocket.level === "block" || pocket.level === "stream" || pocket.level === "widget")
    .slice(0, args.maxPockets ?? 12)
    .map((pocket) => [
      `${pocket.level}: ${pocket.path.join(" > ")}`,
      `time=${pocket.timeLabel}`,
      pocket.summary,
      `pocket=${pocket.pocketId}`,
    ].join(" | "));
}
