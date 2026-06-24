const LOW_SIGNAL_EXACT_VALUES = new Set([
  "asdf",
  "blah",
  "blah blah",
  "bullshit",
  "company",
  "dummy",
  "founder",
  "i dont know",
  "i don't know",
  "idk",
  "lorem ipsum",
  "n a",
  "n/a",
  "na",
  "none",
  "nothing",
  "placeholder",
  "qwerty",
  "sample",
  "startup",
  "tbd",
  "test",
  "testing",
  "todo",
  "unknown",
]);

const LOW_SIGNAL_COMPACT_VALUES = Array.from(LOW_SIGNAL_EXACT_VALUES)
  .map((value) => value.replace(/\s+/g, ""))
  .filter((value) => value.length >= 2);

function normalizeCandidate(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[’']/g, "'")
    .replace(/[^a-z0-9\s/@.+/-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function isLowSignalFounderIntakeText(value: string) {
  const normalized = normalizeCandidate(value);
  if (!normalized) return false;
  if (LOW_SIGNAL_EXACT_VALUES.has(normalized)) return true;

  const compact = normalized.replace(/\s+/g, "");
  for (const candidate of LOW_SIGNAL_COMPACT_VALUES) {
    if (
      compact.length >= candidate.length * 2
      && compact.length % candidate.length === 0
      && candidate.repeat(compact.length / candidate.length) === compact
    ) {
      return true;
    }
  }

  if (compact.length >= 4 && /^([a-z0-9])\1+$/.test(compact)) {
    return true;
  }

  const words = normalized.split(" ").filter(Boolean);
  if (
    words.length > 1
    && words.every((word) => word === words[0])
    && LOW_SIGNAL_EXACT_VALUES.has(words[0] ?? "")
  ) {
    return true;
  }

  if (
    words.length > 1
    && words.every((word) => LOW_SIGNAL_EXACT_VALUES.has(word))
  ) {
    return true;
  }

  return false;
}

export function readMeaningfulString(value: unknown) {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  return isLowSignalFounderIntakeText(trimmed) ? null : trimmed;
}

export function readMeaningfulStringArray(value: unknown) {
  if (Array.isArray(value)) {
    return value
      .map((entry) => readMeaningfulString(entry))
      .filter((entry): entry is string => Boolean(entry));
  }

  if (typeof value !== "string") return [];

  return value
    .split(/\r?\n|[,;]+/g)
    .map((entry) => readMeaningfulString(entry))
    .filter((entry): entry is string => Boolean(entry));
}

export function isMeaningfulFounderIntakeValue(value: unknown): boolean {
  if (typeof value === "string") {
    return readMeaningfulString(value) !== null;
  }

  if (Array.isArray(value)) {
    return value.some((entry) => isMeaningfulFounderIntakeValue(entry));
  }

  return value !== undefined && value !== null;
}

export function isLowSignalFounderIntakeValue(value: unknown): boolean {
  if (typeof value === "string") {
    return value.trim().length > 0 && readMeaningfulString(value) === null;
  }

  if (Array.isArray(value)) {
    const filledEntries = value.filter((entry) => {
      if (typeof entry === "string") return entry.trim().length > 0;
      return entry !== undefined && entry !== null;
    });
    return filledEntries.length > 0 && filledEntries.every((entry) => !isMeaningfulFounderIntakeValue(entry));
  }

  return false;
}
