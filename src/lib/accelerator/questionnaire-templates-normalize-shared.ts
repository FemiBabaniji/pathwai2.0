import type { FounderQuestionnaireQuestionType } from "@/lib/accelerator/portfolio/schema";
import type {
  AcceleratorQuestionnaireDeliveryMode,
  AcceleratorQuestionnaireTemplateKind,
  AcceleratorQuestionnaireTemplateStatus,
  JsonRecord,
} from "./questionnaire-templates-shared";

export function asRecord(value: unknown): JsonRecord {
  return value && typeof value === "object" && !Array.isArray(value) ? value as JsonRecord : {};
}

export function asRecordArray(value: unknown) {
  return Array.isArray(value)
    ? value
      .filter((entry) => entry && typeof entry === "object" && !Array.isArray(entry))
      .map((entry) => entry as JsonRecord)
    : [];
}

export function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

export function readBoolean(value: unknown, fallback = false) {
  return typeof value === "boolean" ? value : fallback;
}

export function readNumber(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

export function readStringArray(value: unknown) {
  if (!Array.isArray(value)) return [] as string[];
  return value.map((entry) => readString(entry)).filter((entry): entry is string => Boolean(entry));
}

export function slugify(value: string) {
  return value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);
}

export function normalizeTemplateKind(value: unknown): AcceleratorQuestionnaireTemplateKind {
  switch (value) {
    case "public_intake":
    case "recurring_check_in":
    case "triggered_survey":
    case "goal_completion":
      return value;
    default:
      return "triggered_survey";
  }
}

export function normalizeDeliveryMode(value: unknown): AcceleratorQuestionnaireDeliveryMode {
  return value === "public_link" ? "public_link" : "portal_request";
}

export function normalizeTemplateStatus(value: unknown): AcceleratorQuestionnaireTemplateStatus {
  switch (value) {
    case "live":
    case "archived":
    case "draft":
      return value;
    default:
      return "draft";
  }
}

export function normalizeQuestionType(value: unknown): FounderQuestionnaireQuestionType {
  switch (value) {
    case "textarea":
    case "number":
    case "date":
    case "single_select":
    case "multi_select":
      return value;
    default:
      return "text";
  }
}
