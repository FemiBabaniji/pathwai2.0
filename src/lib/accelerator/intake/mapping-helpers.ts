import type {
  AcceleratorMetricCard,
  AcceleratorResourceCard,
  AcceleratorTeamCard,
} from "@/components/accelerator/sections/types";
import {
  readAcceleratorDocumentContentOrigin,
  readAcceleratorDocumentPortalGroup,
} from "@/lib/accelerator/document-metadata";
import { readFounderDocumentClassification } from "@/lib/accelerator/founder-document-classification";
import {
  readMeaningfulString,
  readMeaningfulStringArray,
} from "./quality";

type JsonRecord = Record<string, unknown>;

function readString(value: unknown) {
  return readMeaningfulString(value);
}

function readStringArray(value: unknown) {
  return readMeaningfulStringArray(value);
}

function dedupeStrings(values: string[]) {
  const seen = new Set<string>();
  return values.filter((value) => {
    const key = value.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function readMetricCards(value: unknown): AcceleratorMetricCard[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((entry) => (entry && typeof entry === "object" && !Array.isArray(entry) ? entry as JsonRecord : null))
    .filter((entry): entry is JsonRecord => Boolean(entry))
    .map((entry) => ({
      label: readString(entry.label) ?? "",
      value: readString(entry.value) ?? "",
      context: readString(entry.context),
    }))
    .filter((entry) => entry.label.length > 0 && entry.value.length > 0);
}

export function readTeamCards(value: unknown): AcceleratorTeamCard[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((entry) => (entry && typeof entry === "object" && !Array.isArray(entry) ? entry as JsonRecord : null))
    .filter((entry): entry is JsonRecord => Boolean(entry))
    .map((entry) => ({
      name: readString(entry.name) ?? "",
      role: readString(entry.role) ?? "Team member",
      bio: readString(entry.bio),
      location: readString(entry.location),
      link: readString(entry.link) ?? readString(entry.linkedin) ?? readString(entry.website),
    }))
    .filter((entry) => entry.name.length > 0);
}

export function readResources(value: unknown): AcceleratorResourceCard[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((entry) => (entry && typeof entry === "object" && !Array.isArray(entry) ? entry as JsonRecord : null))
    .filter((entry): entry is JsonRecord => Boolean(entry))
    .flatMap((entry) => {
      const label = readString(entry.label) ?? readString(entry.title) ?? readString(entry.name);
      if (!label) return [];
      const kind = entry.kind === "deck" || entry.kind === "document" || entry.kind === "resource" || entry.kind === "link"
        ? entry.kind
        : "resource";
      const documentClassification = readFounderDocumentClassification(entry.documentClassification);
      const portalGroup = readAcceleratorDocumentPortalGroup(entry.portalGroup ?? entry.portal_group);
      const contentOrigin = readAcceleratorDocumentContentOrigin(entry.contentOrigin ?? entry.content_origin);
      const uploadedAt = readString(entry.uploadedAt) ?? readString(entry.uploaded_at) ?? readString(entry.updatedAt);
      const actorType = readString(entry.actorType) ?? readString(entry.actor_type);
      const contentType = readString(entry.contentType) ?? readString(entry.content_type);
      return [{
        label,
        description: readString(entry.description) ?? readString(entry.summary),
        href: readString(entry.href) ?? readString(entry.url),
        kind,
        ...(documentClassification ? { documentClassification } : {}),
        ...(portalGroup ? { portalGroup } : {}),
        ...(contentOrigin ? { contentOrigin } : {}),
        ...(uploadedAt ? { uploadedAt } : {}),
        ...(actorType ? { actorType } : {}),
        ...(contentType ? { contentType } : {}),
      } satisfies AcceleratorResourceCard];
    });
}

export function joinName(parts: Array<string | null>) {
  return parts.filter((part): part is string => Boolean(part)).join(" ").trim() || null;
}

export function humanizeBooleanLike(value: unknown) {
  const raw = readString(value)?.toLowerCase();
  if (!raw) return null;
  if (raw === "yes" || raw === "true") return "Yes";
  if (raw === "no" || raw === "false") return "No";
  if (raw === "in_progress" || raw === "in progress") return "In progress";
  if (raw === "maybe" || raw === "unsure") return "Maybe";
  return raw
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (character) => character.toUpperCase());
}

export function summarizeLocation(address: unknown) {
  const raw = readString(address);
  if (!raw) return null;
  const parts = raw
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);
  return parts.length >= 2 ? parts.slice(-2).join(", ") : (parts[0] ?? null);
}

function normalizeUrl(rawValue: string | null) {
  if (!rawValue) return null;
  if (/^https?:\/\//i.test(rawValue)) return rawValue;
  if (/^www\./i.test(rawValue)) return `https://${rawValue}`;
  return null;
}

export function findPrimaryLink(value: unknown) {
  return readStringArray(value)
    .map((entry) => normalizeUrl(entry))
    .find((entry): entry is string => Boolean(entry)) ?? null;
}

export function buildHandleResources(args: {
  value: unknown;
  labelPrefix: string;
  description: string;
}) {
  return readStringArray(args.value).map((entry, index) => ({
    label: `${args.labelPrefix} ${index + 1}`,
    description: `${args.description}: ${entry}`,
    href: normalizeUrl(entry),
    kind: "link" as const,
  }));
}

export function compact<T>(values: Array<T | null | undefined | false>) {
  return values.filter(Boolean) as T[];
}

export function firstNonEmptyArray(...values: unknown[]) {
  for (const value of values) {
    const parsed = dedupeStrings(readStringArray(value));
    if (parsed.length > 0) return parsed;
  }
  return [];
}

export function firstNonEmptyString(...values: unknown[]) {
  for (const value of values) {
    const parsed = readString(value);
    if (parsed) return parsed;
  }
  return null;
}
