import type { SupabaseClient } from "@supabase/supabase-js";
import type { ImmigrationWorkspaceQuestionnaireTemplate } from "@/lib/immigration/workspace/types";
import { throwSmartIntakeSchemaAwareError } from "./schema-setup";
import type {
  JsonRecord,
  SmartIntakeCanonicalAnswerConflict,
  SmartIntakeCanonicalAnswerConfirmationState,
  SmartIntakeCanonicalAnswerRecord,
  SmartIntakeCanonicalAnswerSourceKind,
  SmartIntakeCanonicalAnswerState,
  SmartIntakeResolvedCanonicalAnswer,
} from "./types";

type CanonicalAnswerDb = Pick<SupabaseClient, "from">;

type CanonicalAnswerRow = {
  id: string;
  person_id?: string | null;
  request_id?: string | null;
  source_submission_id?: string | null;
  source_document_id?: string | null;
  source_key: string;
  source_kind: string;
  question_id?: string | null;
  canonical_path: string;
  answer_json?: unknown;
  confirmation_state?: string | null;
  extracted_confidence?: number | null;
  metadata?: unknown;
  created_at?: string | null;
  updated_at?: string | null;
};

type CanonicalAnswerWrite = {
  sourceKey: string;
  sourceKind: SmartIntakeCanonicalAnswerSourceKind;
  questionId?: string | null;
  canonicalPath: string;
  answerJson: unknown;
  confirmationState: SmartIntakeCanonicalAnswerConfirmationState;
  extractedConfidence?: number | null;
  metadata?: JsonRecord;
};

type QuestionnaireCanonicalAnswerWriteArgs = {
  submissionId: string;
  questionnaireTemplate: ImmigrationWorkspaceQuestionnaireTemplate | unknown;
  answers: Record<string, unknown>;
  submissionLanguage?: string | null;
  submissionStatus: "draft" | "submitted";
  normalizationVersion?: string | null;
};

type DocumentCanonicalAnswerWriteArgs = {
  documentId: string;
  derivedFields: unknown;
  documentLabel?: string | null;
  documentClassification?: string | null;
  fileName?: string | null;
  defaultConfirmationState?: SmartIntakeCanonicalAnswerConfirmationState | null;
};

type PersistCanonicalAnswersArgs = {
  db: CanonicalAnswerDb;
  tenantId: string;
  matterId: string;
  personId?: string | null;
  requestId?: string | null;
  sourceSubmissionId?: string | null;
  sourceDocumentId?: string | null;
  actorId?: string | null;
  actorType?: string | null;
  writes: readonly CanonicalAnswerWrite[];
};

type ConsultantCanonicalAnswerWriteArgs = {
  canonicalPath: string;
  value: unknown;
  questionId?: string | null;
  formTemplateVersionId?: string | null;
  sourceLabel?: string | null;
};

export function buildConsultantCanonicalAnswerSourceKey(args: {
  canonicalPath: string;
  personId?: string | null;
}) {
  return `consultant_override:${args.personId ?? "__matter__"}:${args.canonicalPath}`;
}

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function readNumber(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function readRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as JsonRecord
    : null;
}

function readConfirmationState(value: unknown): SmartIntakeCanonicalAnswerConfirmationState | null {
  return value === "unconfirmed" || value === "confirmed_by_client" || value === "confirmed_by_rcic"
    ? value
    : null;
}

function normalizeCanonicalAnswerValue(value: unknown): unknown {
  if (typeof value === "string") {
    return value.trim();
  }
  if (Array.isArray(value)) {
    return value.map((entry) => normalizeCanonicalAnswerValue(entry));
  }
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value as JsonRecord).map(([key, child]) => [key, normalizeCanonicalAnswerValue(child)]),
    );
  }
  return value;
}

function isBlankCanonicalAnswerValue(value: unknown): boolean {
  if (value === null || value === undefined) {
    return true;
  }
  if (typeof value === "string") {
    return value.trim().length === 0;
  }
  if (Array.isArray(value)) {
    return value.length === 0 || value.every((entry) => isBlankCanonicalAnswerValue(entry));
  }
  if (typeof value === "object") {
    const entries = Object.values(value as JsonRecord);
    return entries.length === 0 || entries.every((entry) => isBlankCanonicalAnswerValue(entry));
  }
  return false;
}

function normalizeQuestionnaireTemplate(value: ImmigrationWorkspaceQuestionnaireTemplate | unknown) {
  const record = readRecord(value);
  if (!record) {
    return null;
  }

  const questions = Array.isArray(record.questions)
    ? record.questions
        .map((entry) => {
          const question = readRecord(entry);
          const metadata = readRecord(question?.metadata);
          const questionId = readString(question?.id);
          const canonicalPath = readString(question?.canonicalPath) ?? readString(metadata?.canonicalPath);
          if (!question || !questionId) {
            return null;
          }
          return {
            id: questionId,
            canonicalPath,
          };
        })
        .filter((entry): entry is { id: string; canonicalPath: string | null } => Boolean(entry))
    : [];

  return {
    questions,
  };
}

function buildStableJsonValue(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map((entry) => buildStableJsonValue(entry));
  }
  if (value && typeof value === "object") {
    return Object.keys(value as JsonRecord)
      .sort((left, right) => left.localeCompare(right))
      .reduce<JsonRecord>((record, key) => {
        record[key] = buildStableJsonValue((value as JsonRecord)[key]);
        return record;
      }, {});
  }
  return value;
}

function stringifyStableJson(value: unknown) {
  return JSON.stringify(buildStableJsonValue(value));
}

function sourceKindRank(value: SmartIntakeCanonicalAnswerSourceKind) {
  switch (value) {
    case "consultant_override":
      return 4;
    case "questionnaire_submission":
      return 3;
    case "document_extraction":
      return 2;
    case "system_backfill":
      return 1;
    default:
      return 0;
  }
}

function confirmationStateRank(value: SmartIntakeCanonicalAnswerConfirmationState) {
  switch (value) {
    case "confirmed_by_rcic":
      return 3;
    case "confirmed_by_client":
      return 2;
    case "unconfirmed":
      return 1;
    default:
      return 0;
  }
}

function compareIsoDateDesc(left: string | null | undefined, right: string | null | undefined) {
  const leftTime = left ? Date.parse(left) : Number.NEGATIVE_INFINITY;
  const rightTime = right ? Date.parse(right) : Number.NEGATIVE_INFINITY;
  return rightTime - leftTime;
}

function asCanonicalAnswerRecord(row: CanonicalAnswerRow): SmartIntakeCanonicalAnswerRecord {
  const sourceKind = row.source_kind === "document_extraction"
    || row.source_kind === "consultant_override"
    || row.source_kind === "system_backfill"
    ? row.source_kind
    : "questionnaire_submission";
  const confirmationState = readConfirmationState(row.confirmation_state) ?? "unconfirmed";

  return {
    id: String(row.id),
    personId: readString(row.person_id),
    requestId: readString(row.request_id),
    sourceSubmissionId: readString(row.source_submission_id),
    sourceDocumentId: readString(row.source_document_id),
    sourceKey: row.source_key,
    sourceKind,
    questionId: readString(row.question_id),
    canonicalPath: row.canonical_path,
    answer: row.answer_json,
    confirmationState,
    extractedConfidence: readNumber(row.extracted_confidence),
    metadata: readRecord(row.metadata) ?? {},
    createdAt: readString(row.created_at) ?? new Date(0).toISOString(),
    updatedAt: readString(row.updated_at) ?? new Date(0).toISOString(),
  };
}

export function buildQuestionnaireCanonicalAnswerWrites(
  args: QuestionnaireCanonicalAnswerWriteArgs,
): readonly CanonicalAnswerWrite[] {
  const template = normalizeQuestionnaireTemplate(args.questionnaireTemplate);
  if (!template) {
    return [];
  }

  const canonicalPathByQuestionId = new Map(
    template.questions.map((question) => [question.id, question.canonicalPath]),
  );

  return Object.entries(args.answers).flatMap(([questionId, rawValue]) => {
    const canonicalPath = canonicalPathByQuestionId.get(questionId);
    if (!canonicalPath || canonicalPath.startsWith("supplemental.")) {
      return [];
    }

    const answerJson = normalizeCanonicalAnswerValue(rawValue);
    if (isBlankCanonicalAnswerValue(answerJson)) {
      return [];
    }

    return [{
      sourceKey: `submission:${args.submissionId}:question:${questionId}`,
      sourceKind: "questionnaire_submission" as const,
      questionId,
      canonicalPath,
      answerJson,
      confirmationState: "confirmed_by_client" as const,
      metadata: {
        sourceSurface: "smart_intake_questionnaire",
        submissionLanguage: readString(args.submissionLanguage),
        submissionStatus: args.submissionStatus,
        normalizationVersion: readString(args.normalizationVersion),
      },
    }];
  });
}

function buildDocumentCanonicalAnswerWrite(
  canonicalPath: string,
  rawValue: unknown,
  args: DocumentCanonicalAnswerWriteArgs,
): CanonicalAnswerWrite | null {
  if (!canonicalPath || canonicalPath.startsWith("supplemental.")) {
    return null;
  }

  const valueRecord = readRecord(rawValue);
  const candidateAnswer = valueRecord && Object.prototype.hasOwnProperty.call(valueRecord, "value")
    ? valueRecord.value
    : rawValue;
  const answerJson = normalizeCanonicalAnswerValue(candidateAnswer);

  if (isBlankCanonicalAnswerValue(answerJson)) {
    return null;
  }

  return {
    sourceKey: `document:${args.documentId}:canonical:${canonicalPath}`,
    sourceKind: "document_extraction",
    canonicalPath,
    questionId: readString(valueRecord?.questionId),
    answerJson,
    confirmationState: readConfirmationState(valueRecord?.confirmationState) ?? args.defaultConfirmationState ?? "unconfirmed",
    extractedConfidence: readNumber(valueRecord?.confidence),
    metadata: {
      sourceSurface: "immigration_document_extraction",
      documentLabel: readString(args.documentLabel),
      documentClassification: readString(args.documentClassification),
      fileName: readString(args.fileName),
      ...(readRecord(valueRecord?.metadata) ?? {}),
    },
  };
}

export function buildDocumentCanonicalAnswerWrites(
  args: DocumentCanonicalAnswerWriteArgs,
): readonly CanonicalAnswerWrite[] {
  const derivedFields = readRecord(args.derivedFields) ?? {};
  const canonicalAnswers = Array.isArray(derivedFields.canonicalAnswers)
    ? derivedFields.canonicalAnswers
    : [];
  const arrayWrites = canonicalAnswers
    .map((entry) => {
      const record = readRecord(entry);
      const canonicalPath = readString(record?.canonicalPath);
      if (!record || !canonicalPath) {
        return null;
      }
      return buildDocumentCanonicalAnswerWrite(canonicalPath, record, args);
    })
    .filter((entry): entry is CanonicalAnswerWrite => Boolean(entry));

  const flatWrites = Object.entries(derivedFields)
    .flatMap(([canonicalPath, rawValue]) => {
      if (canonicalPath === "canonicalAnswers" || !canonicalPath.includes(".")) {
        return [];
      }

      const write = buildDocumentCanonicalAnswerWrite(canonicalPath, rawValue, args);
      return write ? [write] : [];
    });

  return [...arrayWrites, ...flatWrites];
}

export async function persistImmigrationCanonicalAnswers(
  args: PersistCanonicalAnswersArgs,
): Promise<readonly SmartIntakeCanonicalAnswerRecord[]> {
  if (args.writes.length === 0) {
    return [];
  }

  const now = new Date().toISOString();
  const { data, error } = await args.db
    .from("immigration_canonical_answers")
    .upsert(args.writes.map((write) => ({
      tenant_id: args.tenantId,
      matter_id: args.matterId,
      person_id: args.personId ?? null,
      request_id: args.requestId ?? null,
      source_submission_id: args.sourceSubmissionId ?? null,
      source_document_id: args.sourceDocumentId ?? null,
      source_key: write.sourceKey,
      source_kind: write.sourceKind,
      question_id: write.questionId ?? null,
      canonical_path: write.canonicalPath,
      answer_json: write.answerJson,
      confirmation_state: write.confirmationState,
      extracted_confidence: write.extractedConfidence ?? null,
      metadata: write.metadata ?? {},
      last_written_by_actor_id: args.actorId ?? null,
      last_written_by_actor_type: readString(args.actorType) ?? "system",
      updated_at: now,
    })), {
      onConflict: "matter_id,source_key",
    })
    .select("id, person_id, request_id, source_submission_id, source_document_id, source_key, source_kind, question_id, canonical_path, answer_json, confirmation_state, extracted_confidence, metadata, created_at, updated_at");

  if (error) {
    throw new Error(error.message || "Failed to persist immigration canonical answers.");
  }

  return ((data ?? []) as CanonicalAnswerRow[]).map(asCanonicalAnswerRecord);
}

async function pruneImmigrationDocumentCanonicalAnswers(args: {
  db: CanonicalAnswerDb;
  matterId: string;
  documentId: string;
  keepSourceKeys: readonly string[];
}) {
  const { data, error } = await args.db
    .from("immigration_canonical_answers")
    .select("source_key")
    .eq("matter_id", args.matterId)
    .eq("source_document_id", args.documentId)
    .eq("source_kind", "document_extraction");

  if (error) {
    throw new Error(error.message || "Failed to inspect immigration document canonical answers.");
  }

  const keep = new Set(args.keepSourceKeys);
  const staleSourceKeys = ((data ?? []) as Array<{ source_key?: string | null }>)
    .map((row) => readString(row.source_key))
    .filter((sourceKey): sourceKey is string => sourceKey !== null && !keep.has(sourceKey));

  if (staleSourceKeys.length === 0) {
    return;
  }

  const { error: deleteError } = await args.db
    .from("immigration_canonical_answers")
    .delete()
    .eq("matter_id", args.matterId)
    .eq("source_document_id", args.documentId)
    .in("source_key", staleSourceKeys);

  if (deleteError) {
    throw new Error(deleteError.message || "Failed to prune stale immigration document canonical answers.");
  }
}

export async function syncImmigrationQuestionnaireCanonicalAnswers(args: {
  db: CanonicalAnswerDb;
  tenantId: string;
  matterId: string;
  personId?: string | null;
  requestId: string;
  submissionId: string;
  questionnaireTemplate: ImmigrationWorkspaceQuestionnaireTemplate | unknown;
  answers: Record<string, unknown>;
  submissionLanguage?: string | null;
  submissionStatus: "draft" | "submitted";
  normalizationVersion?: string | null;
  actorId?: string | null;
  actorType?: string | null;
}) {
  const writes = buildQuestionnaireCanonicalAnswerWrites({
    submissionId: args.submissionId,
    questionnaireTemplate: args.questionnaireTemplate,
    answers: args.answers,
    submissionLanguage: args.submissionLanguage,
    submissionStatus: args.submissionStatus,
    normalizationVersion: args.normalizationVersion,
  });

  return persistImmigrationCanonicalAnswers({
    db: args.db,
    tenantId: args.tenantId,
    matterId: args.matterId,
    personId: args.personId,
    requestId: args.requestId,
    sourceSubmissionId: args.submissionId,
    actorId: args.actorId,
    actorType: args.actorType,
    writes,
  });
}

export async function syncImmigrationDocumentCanonicalAnswers(args: {
  db: CanonicalAnswerDb;
  tenantId: string;
  matterId: string;
  personId?: string | null;
  requestId?: string | null;
  documentId: string;
  derivedFields: unknown;
  documentLabel?: string | null;
  documentClassification?: string | null;
  fileName?: string | null;
  confirmationState?: SmartIntakeCanonicalAnswerConfirmationState | null;
  actorId?: string | null;
  actorType?: string | null;
}) {
  const writes = buildDocumentCanonicalAnswerWrites({
    documentId: args.documentId,
    derivedFields: args.derivedFields,
    documentLabel: args.documentLabel,
    documentClassification: args.documentClassification,
    fileName: args.fileName,
    defaultConfirmationState: args.confirmationState,
  });

  await pruneImmigrationDocumentCanonicalAnswers({
    db: args.db,
    matterId: args.matterId,
    documentId: args.documentId,
    keepSourceKeys: writes.map((write) => write.sourceKey),
  });

  return persistImmigrationCanonicalAnswers({
    db: args.db,
    tenantId: args.tenantId,
    matterId: args.matterId,
    personId: args.personId,
    requestId: args.requestId,
    sourceDocumentId: args.documentId,
    actorId: args.actorId,
    actorType: args.actorType,
    writes,
  });
}

export async function saveImmigrationConsultantCanonicalAnswers(args: {
  db: CanonicalAnswerDb;
  tenantId: string;
  matterId: string;
  personId?: string | null;
  actorId?: string | null;
  actorLabel?: string | null;
  writes: readonly ConsultantCanonicalAnswerWriteArgs[];
}) {
  const writes = args.writes
    .flatMap((entry) => {
      const canonicalPath = readString(entry.canonicalPath);
      if (!canonicalPath) {
        return [];
      }

      const answerJson = normalizeCanonicalAnswerValue(entry.value);
      if (isBlankCanonicalAnswerValue(answerJson)) {
        return [];
      }

      return [{
        sourceKey: buildConsultantCanonicalAnswerSourceKey({
          canonicalPath,
          personId: args.personId,
        }),
        sourceKind: "consultant_override" as const,
        questionId: readString(entry.questionId),
        canonicalPath,
        answerJson,
        confirmationState: "confirmed_by_rcic" as const,
        metadata: {
          sourceSurface: "matter_bank_form_generation",
          formTemplateVersionId: readString(entry.formTemplateVersionId),
          sourceLabel: readString(entry.sourceLabel),
        },
      }];
    });

  return persistImmigrationCanonicalAnswers({
    db: args.db,
    tenantId: args.tenantId,
    matterId: args.matterId,
    personId: args.personId,
    actorId: args.actorId,
    actorType: "consultant",
    writes,
  });
}

export function resolveImmigrationCanonicalAnswerState(
  records: readonly SmartIntakeCanonicalAnswerRecord[],
): SmartIntakeCanonicalAnswerState {
  const recordsByPath = new Map<string, SmartIntakeCanonicalAnswerRecord[]>();
  records.forEach((record) => {
    const bucket = recordsByPath.get(record.canonicalPath) ?? [];
    bucket.push(record);
    recordsByPath.set(record.canonicalPath, bucket);
  });

  const resolved: SmartIntakeResolvedCanonicalAnswer[] = [];
  const conflicts: SmartIntakeCanonicalAnswerConflict[] = [];

  [...recordsByPath.entries()]
    .sort(([left], [right]) => left.localeCompare(right))
    .forEach(([canonicalPath, pathRecords]) => {
      const sortedRecords = [...pathRecords].sort((left, right) => {
        const confirmationDiff = confirmationStateRank(right.confirmationState) - confirmationStateRank(left.confirmationState);
        if (confirmationDiff !== 0) {
          return confirmationDiff;
        }

        const sourceDiff = sourceKindRank(right.sourceKind) - sourceKindRank(left.sourceKind);
        if (sourceDiff !== 0) {
          return sourceDiff;
        }

        const updatedDiff = compareIsoDateDesc(left.updatedAt, right.updatedAt);
        if (updatedDiff !== 0) {
          return updatedDiff;
        }

        return (right.extractedConfidence ?? Number.NEGATIVE_INFINITY) - (left.extractedConfidence ?? Number.NEGATIVE_INFINITY);
      });

      const topRecord = sortedRecords[0];
      if (!topRecord) {
        return;
      }

      const groups = new Map<string, SmartIntakeCanonicalAnswerRecord[]>();
      sortedRecords.forEach((record) => {
        const key = stringifyStableJson(record.answer);
        const bucket = groups.get(key) ?? [];
        bucket.push(record);
        groups.set(key, bucket);
      });

      const hasConflict = groups.size > 1;
      resolved.push({
        canonicalPath,
        answer: topRecord.answer,
        confirmationState: topRecord.confirmationState,
        sourceKind: topRecord.sourceKind,
        questionId: topRecord.questionId,
        sourceSubmissionId: topRecord.sourceSubmissionId,
        sourceDocumentId: topRecord.sourceDocumentId,
        extractedConfidence: topRecord.extractedConfidence,
        metadata: topRecord.metadata,
        supportingAnswers: sortedRecords,
        hasConflict,
      });

      if (!hasConflict) {
        return;
      }

      conflicts.push({
        canonicalPath,
        values: [...groups.values()].map((group) => ({
          answer: group[0]?.answer,
          sourceKeys: group.map((record) => record.sourceKey),
          sourceKinds: group.map((record) => record.sourceKind),
          confirmationStates: group.map((record) => record.confirmationState),
        })),
      });
    });

  return {
    records,
    resolved,
    conflicts,
  };
}

export function scopeImmigrationCanonicalAnswerState(args: {
  state: SmartIntakeCanonicalAnswerState;
  personId?: string | null;
}): SmartIntakeCanonicalAnswerState {
  const scopedRecords = args.state.records.filter((record) => (
    args.personId
      ? record.personId === args.personId || record.personId === null
      : record.personId === null
  ));

  return resolveImmigrationCanonicalAnswerState(scopedRecords);
}

export async function loadImmigrationCanonicalAnswerState(args: {
  db: CanonicalAnswerDb;
  matterId: string;
  canonicalPaths?: readonly string[] | null;
}): Promise<SmartIntakeCanonicalAnswerState> {
  const canonicalPaths = args.canonicalPaths?.filter((entry) => typeof entry === "string" && entry.trim().length > 0) ?? [];
  let query = args.db
    .from("immigration_canonical_answers")
    .select("id, person_id, request_id, source_submission_id, source_document_id, source_key, source_kind, question_id, canonical_path, answer_json, confirmation_state, extracted_confidence, metadata, created_at, updated_at")
    .eq("matter_id", args.matterId)
    .order("updated_at", { ascending: false });

  if (canonicalPaths.length > 0) {
    query = query.in("canonical_path", canonicalPaths);
  }

  const { data, error } = await query;

  if (error) {
    throwSmartIntakeSchemaAwareError({
      error,
      fallbackMessage: "Failed to load immigration canonical answers.",
      table: "immigration_canonical_answers",
    });
  }

  return resolveImmigrationCanonicalAnswerState(
    ((data ?? []) as CanonicalAnswerRow[]).map(asCanonicalAnswerRecord),
  );
}
