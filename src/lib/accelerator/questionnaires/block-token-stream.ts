import type { FounderQuestionnaireAnswerValue, FounderQuestionnaireBlock, FounderQuestionnaireBlockMetadata, FounderQuestionnaireDefinition, FounderQuestionnaireFieldMetadata, FounderQuestionnaireFieldTemplate, FounderQuestionnaireQuestion, FounderQuestionnaireQuestionBlock, FounderQuestionnaireRequestBlock, FounderQuestionnaireSection, FounderQuestionnaireUploadBlock } from "@/lib/accelerator/portfolio/schema";
import {
  formatFounderQuestionnaireAnswerLabel,
  founderQuestionnaireAnswerHasValue,
} from "./answers";

const BLOCK_TOKEN_STREAM_KEY = "questionnaireBlockTokenStream";
const BLOCK_TOKEN_STRING_KEY = "questionnaireBlockString";
const BLOCK_TOKEN_SCHEMA = "accelerator.questionnaire.block_token_stream";
const BLOCK_TOKEN_VERSION = 1;

export type FounderQuestionnaireBlockTokenStatus = "definition" | "draft" | "submitted";
export type FounderQuestionnaireBlockTokenKind = FounderQuestionnaireBlock["kind"] | "request_field";

export type FounderQuestionnaireBlockToken = {
  token: string;
  index: number;
  kind: FounderQuestionnaireBlockTokenKind;
  blockId: string;
  sectionId: string;
  sectionTitle: string;
  label: string;
  description: string | null;
  required: boolean;
  answerRef: string;
  answerLabel: string | null;
  hasAnswer: boolean;
  parentBlockId?: string | null;
  field?: FounderQuestionnaireQuestion | FounderQuestionnaireFieldTemplate | null;
  upload?: Pick<FounderQuestionnaireUploadBlock, "acceptedFileTypes" | "maxFiles"> | null;
  request?: Pick<FounderQuestionnaireRequestBlock, "requestPurpose" | "fields"> | null;
  metadata?: FounderQuestionnaireBlockMetadata | FounderQuestionnaireFieldMetadata | null;
};

export type FounderQuestionnaireBlockTokenPacket = {
  schema: typeof BLOCK_TOKEN_SCHEMA;
  version: typeof BLOCK_TOKEN_VERSION;
  status: FounderQuestionnaireBlockTokenStatus;
  questionnaireId: string;
  questionnaireTitle: string | null;
  requestId: string | null;
  campaignId: string | null;
  generatedAt: string | null;
  tokens: FounderQuestionnaireBlockToken[];
  blockString: string;
};

function asRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
}

function quote(value: string | null | undefined) {
  return JSON.stringify(value ?? "");
}

function readQuestionnaireSections(questionnaire: FounderQuestionnaireDefinition) {
  const record = questionnaire as FounderQuestionnaireDefinition & {
    sections?: readonly FounderQuestionnaireSection[];
    questions?: readonly FounderQuestionnaireQuestion[];
  };
  if (Array.isArray(record.sections) && record.sections.length > 0) return record.sections;

  const questions = Array.isArray(record.questions) ? record.questions : [];
  return questions.length > 0
    ? [{
        id: "questionnaire",
        title: questionnaire.title ?? "Questionnaire",
        description: questionnaire.description,
        blocks: questions.map((question) => ({
          id: question.id,
          kind: "question" as const,
          field: question,
        })),
      }]
    : [];
}

function normalizeTokenPart(value: string) {
  return value
    .trim()
    .replace(/[^a-zA-Z0-9:_-]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 96) || "block";
}

function buildTokenId(index: number, kind: FounderQuestionnaireBlockTokenKind, id: string) {
  return `qblk:v1:${String(index).padStart(4, "0")}:${kind}:${normalizeTokenPart(id)}`;
}

function readBlockLabel(block: FounderQuestionnaireBlock) {
  if (block.kind === "question") return block.field.label;
  if (block.kind === "upload") return block.label;
  return block.title;
}

function readBlockDescription(block: FounderQuestionnaireBlock) {
  if (block.kind === "question") return block.field.helpText;
  if (block.kind === "upload") return block.helpText;
  return block.description;
}

function readBlockRequired(block: FounderQuestionnaireBlock) {
  if (block.kind === "question") return block.field.required;
  return block.required;
}

function buildToken(args: {
  questionnaire: FounderQuestionnaireDefinition;
  section: FounderQuestionnaireSection;
  block: FounderQuestionnaireBlock;
  index: number;
  answer: FounderQuestionnaireAnswerValue | undefined;
}) {
  const answerLabel = formatFounderQuestionnaireAnswerLabel({
    questionnaire: args.questionnaire,
    questionId: args.block.id,
    rawValue: args.answer,
  });
  const hasAnswer = args.answer !== undefined
    && founderQuestionnaireAnswerHasValue(args.answer)
    && answerLabel !== "(no answer)";

  return {
    token: buildTokenId(args.index, args.block.kind, args.block.id),
    index: args.index,
    kind: args.block.kind,
    blockId: args.block.id,
    sectionId: args.section.id,
    sectionTitle: args.section.title,
    label: readBlockLabel(args.block),
    description: readBlockDescription(args.block),
    required: readBlockRequired(args.block),
    answerRef: args.block.id,
    answerLabel: hasAnswer ? answerLabel : null,
    hasAnswer,
    field: args.block.kind === "question" ? args.block.field : null,
    upload: args.block.kind === "upload"
      ? {
          acceptedFileTypes: args.block.acceptedFileTypes,
          maxFiles: args.block.maxFiles,
        }
      : null,
    request: args.block.kind === "request"
      ? {
          requestPurpose: args.block.requestPurpose,
          fields: args.block.fields,
        }
      : null,
    metadata: args.block.metadata ?? null,
  } satisfies FounderQuestionnaireBlockToken;
}

function buildRequestFieldTokens(args: {
  section: FounderQuestionnaireSection;
  block: FounderQuestionnaireRequestBlock;
  answer: FounderQuestionnaireAnswerValue | undefined;
  startIndex: number;
}) {
  const answerRecord = asRecord(asRecord(args.answer).answers);
  return args.block.fields.map((field, offset) => {
    const rawFieldAnswer = answerRecord[field.id] as FounderQuestionnaireAnswerValue | undefined;
    const hasAnswer = rawFieldAnswer !== undefined && founderQuestionnaireAnswerHasValue(rawFieldAnswer);
    const answerLabel = hasAnswer
      ? String(Array.isArray(rawFieldAnswer) ? rawFieldAnswer.join(" · ") : rawFieldAnswer)
      : null;

    return {
      token: buildTokenId(args.startIndex + offset, "request_field", `${args.block.id}:${field.id}`),
      index: args.startIndex + offset,
      kind: "request_field",
      blockId: field.id,
      parentBlockId: args.block.id,
      sectionId: args.section.id,
      sectionTitle: args.section.title,
      label: field.label,
      description: field.helpText,
      required: field.required,
      answerRef: `${args.block.id}.${field.id}`,
      answerLabel,
      hasAnswer,
      field,
      upload: null,
      request: null,
      metadata: field.metadata ?? null,
    } satisfies FounderQuestionnaireBlockToken;
  });
}

function renderSourceMappingMetadata(token: FounderQuestionnaireBlockToken) {
  const mapping = token.metadata?.sourceMapping ?? null;
  if (!mapping) return [];
  const target = mapping.objectClass && mapping.objectField
    ? `${mapping.objectClass}.${mapping.objectField}`
    : mapping.objectClass ?? mapping.objectField ?? null;
  const source = mapping.sourceKind && mapping.sourceField
    ? `${mapping.sourceKind}.${mapping.sourceField}`
    : mapping.sourceKind ?? mapping.sourceField ?? null;
  const widgets = mapping.targetWidgets.map((widget) => widget.widgetId);
  return [
    target ? `target=${quote(target)}` : "",
    source ? `source=${quote(source)}` : "",
    widgets.length > 0 ? `widgets=${quote([...new Set(widgets)].join(","))}` : "",
    mapping.primitiveRoute ? `primitive=${quote(mapping.primitiveRoute)}` : "",
    mapping.temporalWorkflow ? `workflow=${quote(mapping.temporalWorkflow)}` : "",
  ].filter(Boolean);
}

export function renderFounderQuestionnaireBlockToken(token: FounderQuestionnaireBlockToken) {
  const parent = token.parentBlockId ? ` parent=${quote(token.parentBlockId)}` : "";
  const answer = token.answerLabel ? ` answer=${quote(token.answerLabel)}` : " answer=null";
  return [
    token.token,
    `kind=${token.kind}`,
    `id=${quote(token.blockId)}`,
    parent.trim(),
    `section=${quote(token.sectionTitle)}`,
    `label=${quote(token.label)}`,
    `required=${token.required ? "true" : "false"}`,
    answer.trim(),
    ...renderSourceMappingMetadata(token),
  ].filter(Boolean).join(" ");
}

export function buildFounderQuestionnaireBlockTokenPacket(args: {
  questionnaire: FounderQuestionnaireDefinition;
  answers?: Record<string, FounderQuestionnaireAnswerValue>;
  status?: FounderQuestionnaireBlockTokenStatus;
  requestId?: string | null;
  campaignId?: string | null;
  generatedAt?: string | null;
}) {
  const tokens: FounderQuestionnaireBlockToken[] = [];
  let index = 1;

  for (const section of readQuestionnaireSections(args.questionnaire)) {
    for (const block of section.blocks) {
      const answer = args.answers?.[block.id];
      tokens.push(buildToken({
        questionnaire: args.questionnaire,
        section,
        block,
        index,
        answer,
      }));
      index += 1;

      if (block.kind === "request") {
        const fieldTokens = buildRequestFieldTokens({
          section,
          block,
          answer,
          startIndex: index,
        });
        tokens.push(...fieldTokens);
        index += fieldTokens.length;
      }
    }
  }

  const blockString = tokens.map(renderFounderQuestionnaireBlockToken).join("\n");
  return {
    schema: BLOCK_TOKEN_SCHEMA,
    version: BLOCK_TOKEN_VERSION,
    status: args.status ?? "definition",
    questionnaireId: args.questionnaire.id,
    questionnaireTitle: args.questionnaire.title,
    requestId: args.requestId ?? null,
    campaignId: args.campaignId ?? null,
    generatedAt: args.generatedAt ?? null,
    tokens,
    blockString,
  } satisfies FounderQuestionnaireBlockTokenPacket;
}

export function readFounderQuestionnaireBlockTokenPacketFromMetadata(metadata: unknown) {
  const stream = asRecord(metadata)[BLOCK_TOKEN_STREAM_KEY];
  const packet = asRecord(stream);
  if (packet.schema !== BLOCK_TOKEN_SCHEMA || packet.version !== BLOCK_TOKEN_VERSION) return null;
  if (!Array.isArray(packet.tokens)) return null;
  return packet as FounderQuestionnaireBlockTokenPacket;
}

export function mergeFounderQuestionnaireBlockTokenMetadata(
  metadata: Record<string, unknown> | undefined,
  packet: FounderQuestionnaireBlockTokenPacket,
) {
  return {
    ...(metadata ?? {}),
    [BLOCK_TOKEN_STREAM_KEY]: packet,
    [BLOCK_TOKEN_STRING_KEY]: packet.blockString,
  };
}

export function readFounderQuestionnaireBlockTokenKnowledgeLines(metadata: unknown, maxLines = 8) {
  const packet = readFounderQuestionnaireBlockTokenPacketFromMetadata(metadata);
  if (!packet) return [];

  return packet.tokens
    .filter((token) => token.hasAnswer && token.answerLabel)
    .slice(0, maxLines)
    .map((token) => `- ${token.label}: ${token.answerLabel} (${token.token})`);
}

export function buildFounderQuestionnaireDefinitionFromBlockTokenPacket(
  packet: FounderQuestionnaireBlockTokenPacket,
) {
  const sectionMap = new Map<string, FounderQuestionnaireSection>();
  const sectionBlocks = new Map<string, FounderQuestionnaireBlock[]>();

  for (const token of packet.tokens) {
    if (token.kind === "request_field") continue;
    if (!sectionMap.has(token.sectionId)) {
      sectionMap.set(token.sectionId, {
        id: token.sectionId,
        title: token.sectionTitle,
        description: null,
        blocks: [],
      });
      sectionBlocks.set(token.sectionId, []);
    }

    const blocks = sectionBlocks.get(token.sectionId);
    if (!blocks) continue;
    if (token.kind === "question" && token.field && "saveTarget" in token.field) {
      blocks.push({
        id: token.blockId,
        kind: "question",
        field: token.field,
        metadata: token.metadata && "questionType" in token.metadata ? token.metadata : null,
      } satisfies FounderQuestionnaireQuestionBlock);
    } else if (token.kind === "upload") {
      blocks.push({
        id: token.blockId,
        kind: "upload",
        label: token.label,
        helpText: token.description,
        required: token.required,
        acceptedFileTypes: token.upload?.acceptedFileTypes ?? [],
        maxFiles: token.upload?.maxFiles ?? 1,
        metadata: token.metadata && "questionType" in token.metadata ? token.metadata : null,
      } satisfies FounderQuestionnaireUploadBlock);
    } else if (token.kind === "request" && token.request) {
      blocks.push({
        id: token.blockId,
        kind: "request",
        title: token.label,
        description: token.description,
        required: token.required,
        requestPurpose: token.request.requestPurpose,
        fields: token.request.fields,
        metadata: token.metadata && "questionType" in token.metadata ? token.metadata : null,
      } satisfies FounderQuestionnaireRequestBlock);
    }
  }

  const sections = [...sectionMap.values()].map((section) => ({
    ...section,
    blocks: sectionBlocks.get(section.id) ?? [],
  }));
  const questions = sections.flatMap((section) => section.blocks)
    .flatMap((block) => block.kind === "question" ? [block.field] : []);

  return {
    id: packet.questionnaireId,
    title: packet.questionnaireTitle,
    description: null,
    sections,
    questions,
    portalOnly: sections.some((section) => section.blocks.some((block) => block.kind !== "question")),
  } satisfies FounderQuestionnaireDefinition;
}
