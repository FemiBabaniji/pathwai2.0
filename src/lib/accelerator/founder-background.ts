export type FounderBackgroundKind = "experience" | "education";

export type FounderBackgroundEntry = {
  id: string;
  title: string;
  organization: string;
  location: string;
  startDate: string;
  endDate: string;
  summary: string;
};

function readString(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function readId(value: unknown) {
  return readString(value) || `entry_${Math.random().toString(36).slice(2, 10)}`;
}

export function createFounderBackgroundEntry(kind: FounderBackgroundKind): FounderBackgroundEntry {
  return {
    id: `entry_${Math.random().toString(36).slice(2, 10)}`,
    title: "",
    organization: "",
    location: "",
    startDate: "",
    endDate: kind === "experience" ? "Now" : "",
    summary: "",
  };
}

function normalizeFounderBackgroundEntry(value: unknown): FounderBackgroundEntry | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return null;
  }

  const record = value as Record<string, unknown>;
  const title = readString(record.title);
  const organization = readString(record.organization);
  const location = readString(record.location);
  const startDate = readString(record.startDate ?? record.start_date);
  const endDate = readString(record.endDate ?? record.end_date);
  const summary = readString(record.summary ?? record.description);

  if (!title && !organization && !summary) {
    return null;
  }

  return {
    id: readId(record.id),
    title,
    organization,
    location,
    startDate,
    endDate,
    summary,
  };
}

export function normalizeFounderBackgroundEntries(value: unknown): FounderBackgroundEntry[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .map((entry) => normalizeFounderBackgroundEntry(entry))
    .filter((entry): entry is FounderBackgroundEntry => Boolean(entry));
}

export function founderBackgroundEntryLabel(entry: FounderBackgroundEntry) {
  return entry.organization || entry.title || "Entry";
}

export function founderBackgroundEntryInitials(entry: FounderBackgroundEntry) {
  return founderBackgroundEntryLabel(entry)
    .split(/\s+/g)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("") || "FN";
}

export function founderBackgroundDateRange(entry: FounderBackgroundEntry) {
  const startDate = readString(entry.startDate);
  const endDate = readString(entry.endDate);
  if (startDate && endDate) return `${startDate} - ${endDate}`;
  if (startDate) return startDate;
  if (endDate) return endDate;
  return "";
}
