import { isMissingSupabaseRelationError } from "@/lib/portal-system/schema-fallback";

const SMART_INTAKE_SCHEMA_TABLES = [
  "immigration_smart_intake_templates",
  "immigration_form_templates",
  "immigration_form_template_versions",
  "immigration_bank_questions",
  "immigration_bank_question_versions",
  "immigration_bank_form_requirements",
  "immigration_bank_form_field_mappings",
  "immigration_form_xfa_paths",
  "immigration_canonical_answers",
  "immigration_form_render_runs",
  "immigration_form_render_outputs",
] as const;

function readErrorMessage(error: unknown) {
  if (typeof error === "string") {
    return error;
  }
  if (error && typeof error === "object" && "message" in error && typeof error.message === "string") {
    return error.message;
  }
  return null;
}

function formatMissingTables(missingTables: readonly string[]) {
  return missingTables
    .map((table) => `public.${table}`)
    .join(", ");
}

export class SmartIntakeSchemaMissingError extends Error {
  readonly code = "schema_missing";
  readonly missingTables: readonly string[];

  constructor(args: {
    missingTables: readonly string[];
    message?: string | null;
  }) {
    const uniqueTables = [...new Set(args.missingTables)];
    super(
      args.message
      ?? `Smart Intake/XFA storage is not available in this environment yet. Missing tables: ${formatMissingTables(uniqueTables)}. Apply migrations 145, 146, 149, 150, and 151, then refresh the PostgREST schema cache.`,
    );
    this.name = "SmartIntakeSchemaMissingError";
    this.missingTables = uniqueTables;
  }
}

export function detectSmartIntakeMissingTables(error: unknown) {
  const message = readErrorMessage(error) ?? "";
  return SMART_INTAKE_SCHEMA_TABLES.filter((table) => (
    isMissingSupabaseRelationError(error, table)
    || message.includes(`relation "${table}" does not exist`)
    || message.includes(`relation "public.${table}" does not exist`)
  ));
}

export function toSmartIntakeSchemaMissingError(error: unknown) {
  if (error instanceof SmartIntakeSchemaMissingError) {
    return error;
  }

  const missingTables = detectSmartIntakeMissingTables(error);
  if (!missingTables.length) {
    return null;
  }

  return new SmartIntakeSchemaMissingError({
    missingTables,
    message: readErrorMessage(error),
  });
}

export function throwSmartIntakeSchemaAwareError(args: {
  error: unknown;
  fallbackMessage: string;
  table: string;
}) : never {
  if (isMissingSupabaseRelationError(args.error, args.table)) {
    throw new SmartIntakeSchemaMissingError({
      missingTables: [args.table],
    });
  }

  throw new Error(readErrorMessage(args.error) ?? args.fallbackMessage);
}

