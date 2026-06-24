import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import type { AiProvider } from "@/lib/ai/types";
import {
  buildFallbackImmigrationAssistantNextAction,
  buildImmigrationAssistantActionCatalog,
  buildImmigrationAssistantActionCatalogPrompt,
  findImmigrationAssistantActionById,
  toPortalAssistantNextAction,
} from "@/lib/immigration/assistant/copilot-actions";
import { searchImmigrationDocumentContextChunks } from "@/lib/immigration/document-context";
import type {
  ImmigrationWorkspacePersonSummary,
  ImmigrationWorkspacePublicSnapshot,
  ImmigrationWorkspaceQuestion,
} from "@/lib/immigration/workspace/types";
import { findLatestPortalAssistantUserMessage } from "@/lib/portal-ai/core/messages";
import type {
  PortalAssistantMode,
  PortalAssistantNextAction,
  PortalAssistantTransportResponse,
} from "@/lib/portal-ai/core/response";
import {
  PORTAL_ASSISTANT_COPILOT_MODES,
} from "@/lib/portal-ai/core/response";
import {
  buildPortalAssistantChunkSourceContext,
  createEmptyPortalAssistantSourceContext,
  type PortalAssistantSourceSummary,
} from "@/lib/portal-ai/core/source-context";
import {
  hasPortalAssistantProviderConfigured,
  runPortalAssistantTextCompletion,
} from "@/lib/portal-ai/core/text-completion";

type ImmigrationWorkspaceAssistantMessage = {
  role: "user" | "assistant";
  content: string;
};

type ImmigrationWorkspaceAssistantSourceSummary = PortalAssistantSourceSummary;

export type ImmigrationWorkspaceAssistantResult =
  PortalAssistantTransportResponse<never, never> & {
    answer: string;
    provider: AiProvider;
    model: string;
    memberSuggestionMessage: null;
    memberSuggestions: [];
    memberSuggestionStatus: "not_requested";
    sourceContextIncluded: boolean;
    sourcesUsed: ImmigrationWorkspaceAssistantSourceSummary[];
    connectionSuggestionCount: number;
    connectionSuggestions: [];
    mode: PortalAssistantMode;
    requiresConsultantReview: boolean;
    nextAction: PortalAssistantNextAction | null;
  };

const StructuredAssistantResponseSchema = z.object({
  mode: z.enum(PORTAL_ASSISTANT_COPILOT_MODES),
  answer: z.string().trim().min(1).max(4000),
  requiresConsultantReview: z.boolean().optional().default(false),
  nextActionId: z.string().trim().min(1).max(240).nullable().optional(),
});

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function humanize(value: string) {
  return value.replace(/_/g, " ");
}

function formatTimestamp(value: string | null | undefined) {
  if (!value) return "Not set";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  return date.toLocaleString("en-CA");
}

function formatList(values: readonly string[]) {
  return values.length > 0 ? values.join(", ") : "None";
}

function safeQuestionSummary(question: ImmigrationWorkspaceQuestion) {
  const canonicalPath = readString(question.canonicalPath);
  if (!canonicalPath) {
    return null;
  }

  return `- ${canonicalPath} (${question.type})${question.required ? " [required]" : ""}: ${question.label}`;
}

function describePerson(person: ImmigrationWorkspacePersonSummary | null | undefined) {
  if (!person) {
    return "Case-wide";
  }

  return `${person.displayName} (${person.relationshipLabel ?? humanize(person.roleKey)})`;
}

function buildPublicCaseGraphContext(snapshot: ImmigrationWorkspacePublicSnapshot) {
  const workspace = snapshot.workspace;
  const matter = workspace.matter;
  const peopleById = new Map(workspace.people.map((person) => [person.id, person]));
  const activeRequests = workspace.requests.filter((request) => request.status !== "done");
  const blockingRequests = activeRequests.filter((request) => request.blocking);
  const publishedDocuments = workspace.documents;
  const activeReviewTasks = workspace.reviewTasks.filter((task) => task.status !== "resolved");
  const nextAppointment = workspace.appointments.find((appointment) => appointment.status === "scheduled") ?? workspace.appointments[0] ?? null;
  const latestNote = (workspace.notes ?? []).find((note) => note.pinned) ?? workspace.notes?.[0] ?? null;
  const currentFamilyMember = workspace.currentFamilyMemberId
    ? peopleById.get(workspace.currentFamilyMemberId) ?? null
    : null;

  const peopleSection = workspace.people
    .slice(0, 6)
    .map((person) => (
      `- ${person.displayName} (${person.relationshipLabel ?? humanize(person.roleKey)}) · accompanying: ${person.accompanying ? "yes" : "no"} · uploaded ${person.checklistProgress.uploadedCount}/${person.checklistProgress.requiredCount} · open requests ${person.checklistProgress.openRequestCount}`
    ))
    .join("\n");

  const stageSection = workspace.stageCatalog
    .slice(0, 12)
    .map((stage) => (
      `- ${stage.label} · ${stage.status} · target ${formatTimestamp(stage.targetDate)}`
    ))
    .join("\n");

  const requestGroupSection = (workspace.requestGroups ?? [])
    .slice(0, 8)
    .map((group) => (
      `- ${group.title} · ${group.status} · stage ${humanize(group.stageKey)} · open ${group.completion.openCount}/${group.completion.totalCount} · blocking ${group.completion.blockingCount}`
    ))
    .join("\n");

  const requestSection = activeRequests
    .slice(0, 12)
    .map((request) => {
      const smartIntakeLabel = request.smartIntake
        ? ` · smart intake ${request.smartIntake.status}`
        : "";
      const docLabel = request.documentRequirement
        ? ` · accepted ${formatList(request.documentRequirement.acceptedTypes).toUpperCase()}`
        : "";
      const infoLabel = request.infoRequest?.acknowledgeRequired
        ? " · acknowledgement required"
        : "";
      const personLabel = request.personId
        ? ` · person ${describePerson(peopleById.get(request.personId) ?? null)}`
        : "";
      return `- ${request.title} · stage ${humanize(request.stageKey)}${personLabel} · ${humanize(request.kind)} / ${request.surfaceType ?? "info"} · ${request.status} · blocking ${request.blocking ? "yes" : "no"} · due ${formatTimestamp(request.dueAt)}${smartIntakeLabel}${docLabel}${infoLabel}`;
    })
    .join("\n");

  const documentSection = publishedDocuments
    .slice(0, 12)
    .map((document) => {
      const person = document.personId ? peopleById.get(document.personId) ?? null : null;
      return `- ${document.label} · ${humanize(document.classification)}${person ? ` · person ${describePerson(person)}` : ""} · upload ${document.uploadStatus} · review ${document.reviewStatus} · verification ${document.verificationStatus}`;
    })
    .join("\n");

  const activitySection = workspace.activity
    .slice(0, 8)
    .map((event) => (
      `- ${event.summary} · ${humanize(event.eventType)} · ${event.actorType} · ${formatTimestamp(event.createdAt)}`
    ))
    .join("\n");

  return [
    "[Public Case Graph]",
    `Matter: ${matter.displayName}`,
    `Client: ${matter.clientName ?? "Not set"}`,
    `Matter type: ${matter.matterType ?? "Immigration matter"}`,
    `Pathway: ${matter.pathway ?? "Not set"}`,
    `Stream: ${matter.stream ?? "Not set"}`,
    `Jurisdiction: ${matter.jurisdiction ?? "Canada"}`,
    `Current macro stage: ${humanize(matter.currentMacroStage)}`,
    `Current stage: ${humanize(matter.currentStage)}`,
    `Stage summary: ${workspace.stageSummary.activeLabel} (${workspace.stageSummary.completedCount}/${workspace.stageSummary.totalCount} complete)`,
    `Risk status: ${matter.riskStatus}`,
    `Verification status: ${matter.verificationStatus}`,
    `Deadline: ${formatTimestamp(matter.deadlineAt)}`,
    `Current family member: ${currentFamilyMember ? describePerson(currentFamilyMember) : "None selected"}`,
    nextAppointment
      ? `Next appointment: ${nextAppointment.title} · ${nextAppointment.status} · ${formatTimestamp(nextAppointment.scheduledAt)}`
      : "Next appointment: None",
    latestNote
      ? `Latest consultant note: ${latestNote.body}`
      : "Latest consultant note: None",
    "",
    "[People]",
    peopleSection || "No people loaded.",
    "",
    "[Stages]",
    stageSection || "No stage ledger loaded.",
    "",
    "[Requirement Groups]",
    requestGroupSection || "No grouped requirements currently attached.",
    "",
    "[Open Requests]",
    requestSection || "No open requests blocking the matter right now.",
    `Blocking request count: ${blockingRequests.length}`,
    "",
    "[Published Documents]",
    documentSection || "No file-backed case documents have been uploaded yet.",
    `Document count: ${publishedDocuments.length}`,
    `Open review task count: ${activeReviewTasks.length}`,
    "",
    "[Recent Activity]",
    activitySection || "No recent activity recorded.",
  ].join("\n").slice(0, 14000);
}

function buildSafeSmartIntakeProjection(snapshot: ImmigrationWorkspacePublicSnapshot) {
  const smartRequests = snapshot.workspace.requests.filter((request) => Boolean(request.smartIntake));
  if (smartRequests.length === 0) {
    return "[Safe Smart Intake Projection]\nNo Smart Intake request is attached to this case yet.";
  }

  const canonicalFieldMap = new Map<string, {
    label: string;
    type: ImmigrationWorkspaceQuestion["type"];
    requestTitles: Set<string>;
    statuses: Set<string>;
  }>();

  const requestSections = smartRequests.map((request) => {
    const smartIntake = request.smartIntake;
    const canonicalQuestions = (request.questionnaireTemplate?.questions ?? [])
      .map((question) => safeQuestionSummary(question))
      .filter((question): question is string => Boolean(question));

    (request.questionnaireTemplate?.questions ?? []).forEach((question) => {
      const canonicalPath = readString(question.canonicalPath);
      if (!canonicalPath) {
        return;
      }
      const existing = canonicalFieldMap.get(canonicalPath) ?? {
        label: question.label,
        type: question.type,
        requestTitles: new Set<string>(),
        statuses: new Set<string>(),
      };
      existing.requestTitles.add(request.title);
      existing.statuses.add(smartIntake?.status ?? request.status);
      canonicalFieldMap.set(canonicalPath, existing);
    });

    return [
      `Request: ${request.title}`,
      `- stage: ${humanize(request.stageKey)}`,
      `- request status: ${request.status}`,
      `- smart intake status: ${smartIntake?.status ?? "unknown"}`,
      `- template slug: ${smartIntake?.templateSlug ?? "Not set"}`,
      `- form template version ids: ${formatList(smartIntake?.formTemplateVersionIds ?? [])}`,
      `- question count: ${smartIntake?.questionCount ?? 0}`,
      `- latest submission: ${formatTimestamp(smartIntake?.latestSubmittedAt)}`,
      `- latest submission language: ${smartIntake?.latestSubmissionLanguage ?? "Not set"}`,
      `- flagged count: ${smartIntake?.flaggedCount ?? 0}`,
      `- approved count: ${smartIntake?.approvedCount ?? 0}`,
      canonicalQuestions.length > 0
        ? ["- canonical fields:", ...canonicalQuestions].join("\n")
        : "- canonical fields: none exposed on the public form projection",
    ].join("\n");
  });

  const aggregateFieldSection = [...canonicalFieldMap.entries()]
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([path, field]) => (
      `- ${path} (${field.type}) => ${field.label} · requests: ${[...field.requestTitles].join(", ")} · statuses: ${[...field.statuses].join(", ")}`
    ))
    .join("\n");

  return [
    "[Safe Smart Intake Projection]",
    `Smart Intake request count: ${smartRequests.length}`,
    "",
    ...requestSections,
    "",
    "[Canonical Field Map]",
    aggregateFieldSection || "No canonical field map is currently available.",
  ].join("\n").slice(0, 12000);
}

function buildInstantiationContractContext(snapshot: ImmigrationWorkspacePublicSnapshot) {
  const instantiation = snapshot.workspace.instantiation;
  if (!instantiation) {
    return "[Instantiation Contract]\nThis case is running on compatibility projection logic and does not expose a resolved instantiation contract summary.";
  }

  const obligationLines = instantiation.obligationPolicy.requestGroups
    .map((group) => (
      `- ${group.title} · ${group.stageKey.replace(/_/g, " ")} · ${group.packs.map((pack) => `${pack.title} (${pack.surfaceType}${pack.blocking ? ", blocking" : ""})`).join("; ")}`
    ))
    .join("\n");

  const widgetLines = instantiation.experiencePolicy.widgets
    .map((widget) => (
      `- ${widget.widgetKey} · ${widget.widgetType} · ${widget.drillSurface}`
    ))
    .join("\n");

  return [
    "[Instantiation Contract]",
    `Blueprint: ${instantiation.blueprintTitle} (${instantiation.blueprintSlug})`,
    `Blueprint version: ${instantiation.blueprintVersion}`,
    `Matter type: ${instantiation.caseKernel.matterType ?? "Not set"}`,
    `Pathway: ${instantiation.caseKernel.pathway ?? "Not set"}`,
    `Current contract stage: ${instantiation.stagePolicy.activeStageKey.replace(/_/g, " ")}`,
    `Suppressed stages: ${instantiation.stagePolicy.suppressedStageKeys.length > 0 ? instantiation.stagePolicy.suppressedStageKeys.join(", ") : "None"}`,
    "",
    "[Contract Obligations]",
    obligationLines || "No contract obligations exposed.",
    "",
    "[Contract Widgets]",
    widgetLines || "No contract widget policy exposed.",
  ].join("\n").slice(0, 12000);
}

async function buildIndexedSourceContext(args: {
  db: SupabaseClient;
  portalId: string;
  query: string;
  matterId?: string | null;
  personId?: string | null;
  includeMatterWide?: boolean | null;
}) {
  try {
    const matches = await searchImmigrationDocumentContextChunks({
      db: args.db,
      portalId: args.portalId,
      query: args.query,
      matchCount: 5,
      matterId: args.matterId ?? null,
      personId: args.personId ?? null,
      includeMatterWide: args.includeMatterWide ?? true,
    });

    return buildPortalAssistantChunkSourceContext({
      matches,
      sourceLabelPrefix: "Document source",
      contentLabel: "Excerpt",
      includeClassification: true,
      maxLength: 12000,
    });
  } catch {
    return createEmptyPortalAssistantSourceContext();
  }
}

function inferAssistantMode(latestUserMessage: string): PortalAssistantMode {
  const normalized = latestUserMessage.toLowerCase();

  if (
    normalized.includes("eligible")
    || normalized.includes("eligibility")
    || normalized.includes("qualify")
    || normalized.includes("sign off")
    || normalized.includes("signoff")
    || normalized.includes("approve")
    || normalized.includes("approval")
    || normalized.includes("legal advice")
  ) {
    return "escalation";
  }

  if (
    normalized.includes("book a call")
    || normalized.includes("book call")
    || normalized.includes("schedule")
    || normalized.includes("appointment")
    || normalized.includes("book")
  ) {
    return "booking";
  }

  if (
    normalized.includes("what should i do next")
    || normalized.includes("what do i do next")
    || normalized.includes("next step")
    || normalized.includes("what next")
    || normalized.includes("what is blocking")
  ) {
    return "next_step";
  }

  if (
    normalized.includes("why are you asking")
    || normalized.includes("why do you need")
    || normalized.includes("what fields")
    || normalized.includes("canonical")
    || normalized.includes("smart intake")
    || normalized.includes("questionnaire")
    || normalized.includes("form field")
    || normalized.includes("passport number")
  ) {
    return "smart_intake";
  }

  if (
    normalized.includes("what does")
    || normalized.includes("uploaded")
    || normalized.includes("proof of funds")
    || normalized.includes("document")
    || normalized.includes("passport")
    || normalized.includes("file say")
    || normalized.includes("excerpt")
  ) {
    return "document_evidence";
  }

  return "case_status";
}

function extractJsonCandidate(text: string) {
  const trimmed = text.trim();
  if (!trimmed) {
    return null;
  }

  const fencedMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fencedMatch?.[1]) {
    return fencedMatch[1].trim();
  }

  const firstBrace = trimmed.indexOf("{");
  const lastBrace = trimmed.lastIndexOf("}");
  if (firstBrace >= 0 && lastBrace > firstBrace) {
    return trimmed.slice(firstBrace, lastBrace + 1);
  }

  return trimmed;
}

function parseStructuredAssistantResponse(text: string) {
  const candidate = extractJsonCandidate(text);
  if (!candidate) {
    return null;
  }

  try {
    const parsed = JSON.parse(candidate) as unknown;
    const normalized = StructuredAssistantResponseSchema.safeParse(parsed);
    return normalized.success ? normalized.data : null;
  } catch {
    return null;
  }
}

function buildFallbackAnswer(args: {
  snapshot: ImmigrationWorkspacePublicSnapshot;
  latestUserMessage: string;
  sourceContextIncluded: boolean;
  mode: PortalAssistantMode;
}) {
  const workspace = args.snapshot.workspace;
  const openRequests = workspace.requests.filter((request) => request.status !== "done");
  const selectedPersonId = workspace.currentFamilyMemberId;
  const scopedOpenRequests = selectedPersonId
    ? openRequests.filter((request) => !request.personId || request.personId === selectedPersonId)
    : openRequests;
  const topBlockingRequest = scopedOpenRequests.find((request) => request.blocking)
    ?? scopedOpenRequests[0]
    ?? openRequests.find((request) => request.blocking)
    ?? openRequests[0]
    ?? null;
  const smartIntakeRequest = openRequests.find((request) => Boolean(request.smartIntake)) ?? null;
  const nextAppointment = workspace.appointments.find((appointment) => appointment.status === "scheduled") ?? workspace.appointments[0] ?? null;

  switch (args.mode) {
    case "next_step":
      return topBlockingRequest
        ? `Your strongest next step is "${topBlockingRequest.title}" in the ${humanize(topBlockingRequest.stageKey)} stage. It is currently ${humanize(topBlockingRequest.status)}${topBlockingRequest.dueAt ? ` and due ${formatTimestamp(topBlockingRequest.dueAt)}` : ""}.`
        : "There are no open client requests blocking this case right now.";
    case "smart_intake":
      return smartIntakeRequest
        ? `The Smart Intake request "${smartIntakeRequest.title}" is collecting canonical case facts for the ${humanize(smartIntakeRequest.stageKey)} stage. I can explain the mapped fields that are currently exposed on that form.`
        : "There is no Smart Intake request attached to this case yet, so there is no public canonical field map to explain.";
    case "document_evidence":
      return args.sourceContextIncluded
        ? "I found processed document excerpts for this question and can use them as grounded evidence. I will stick to those excerpts rather than inferring from filenames or request titles."
        : "No processed document excerpt matched this question yet, so I cannot quote document contents safely. I can still point you to the uploaded documents or the related request.";
    case "booking":
      return nextAppointment?.bookingConfig?.embedUrl || nextAppointment?.bookingUrl
        ? "You can use the live booking flow for this case, and I can route you directly to it."
        : "This case does not have a live booking link exposed yet, so consultant follow-up is still required.";
    case "escalation":
      return "I can summarize the facts visible in this workspace, but eligibility, filing-readiness, and legal signoff still require consultant review.";
    case "case_status":
    default:
      return [
        `You are looking at ${workspace.matter.displayName}.`,
        `The current stage is ${workspace.stageSummary.activeLabel}.`,
        topBlockingRequest
          ? `The main open request right now is "${topBlockingRequest.title}".`
          : "There are no open client requests blocking the matter right now.",
        args.latestUserMessage.toLowerCase().includes("eligible")
          ? "Eligibility and filing-readiness still need consultant review."
          : "I can summarize case state, intake structure, and uploaded evidence, but consultant review still controls legal signoff and stage advancement.",
      ].join(" ");
  }
}

function buildSystemPrompt(args: {
  portalLabel: string;
  caseGraphContext: string;
  instantiationContractContext: string;
  smartIntakeProjection: string;
  sourceSummaryText: string;
  actionCatalogText: string;
  supplementalContext?: string | null;
}) {
  return [
    `You are the client-facing immigration workspace assistant for ${args.portalLabel}.`,
    "Behave like a case-aware copilot, not a generic chatbot.",
    "Answer using only the workspace case graph, the safe Smart Intake projection, and the retrieved document excerpts included below.",
    "Do not invent legal outcomes, filing eligibility, or missing facts.",
    "When live browser context names a selected case member, treat that person as the active subject and do not mix their facts with other people unless the user explicitly asks.",
    "If the user asks for legal signoff, eligibility confirmation, or something that requires consultant judgment, set requiresConsultantReview to true and say consultant review is still required.",
    "For document questions, only quote or summarize retrieved excerpts when they are present. If no excerpt is present, say that no processed document excerpt matched yet and do not infer from filenames, document classes, or request titles.",
    "For booking or help navigation, use the booking action when it exists instead of giving a generic answer with no route.",
    "For next-step questions, follow this ranking order: blocking requests before non-blocking, current stage before later stages, earlier due dates before later due dates, principal applicant or current family member before other dependants, and incomplete requests before already-submitted or review-complete items.",
    "Choose at most one nextActionId, and it must exactly match one action id from the available action catalog. If no action fits, use null.",
    "Return only valid JSON with this shape and no markdown fences:",
    "{\"mode\":\"case_status|next_step|smart_intake|document_evidence|booking|escalation\",\"answer\":\"short grounded answer\",\"requiresConsultantReview\":true,\"nextActionId\":\"action-id-or-null\"}",
    "",
    args.caseGraphContext,
    "",
    args.instantiationContractContext,
    "",
    args.smartIntakeProjection,
    "",
    args.actionCatalogText,
    "",
    args.supplementalContext
      ? [args.supplementalContext, ""].join("\n")
      : "",
    args.sourceSummaryText
      ? ["[Retrieved Document Excerpts]", args.sourceSummaryText].join("\n")
      : "[Retrieved Document Excerpts]\nNo processed document excerpt matched the current question.",
  ].join("\n");
}

export async function runImmigrationWorkspaceAssistant(args: {
  db: SupabaseClient;
  portalId: string;
  tenantId: string | null;
  portalLabel: string;
  messages: ImmigrationWorkspaceAssistantMessage[];
  snapshot: ImmigrationWorkspacePublicSnapshot;
  sourceContextScope?: {
    matterId?: string | null;
    personId?: string | null;
    includeMatterWide?: boolean | null;
  };
  supplementalContext?: string | null;
}) : Promise<ImmigrationWorkspaceAssistantResult> {
  const latestUserMessage = findLatestPortalAssistantUserMessage(args.messages) ?? "";
  const caseGraphContext = buildPublicCaseGraphContext(args.snapshot);
  const instantiationContractContext = buildInstantiationContractContext(args.snapshot);
  const smartIntakeProjection = buildSafeSmartIntakeProjection(args.snapshot);
  const sourceContext = latestUserMessage
    ? await buildIndexedSourceContext({
        db: args.db,
        portalId: args.portalId,
        query: latestUserMessage,
        matterId: args.sourceContextScope?.matterId ?? null,
        personId: args.sourceContextScope?.personId ?? null,
        includeMatterWide: args.sourceContextScope?.includeMatterWide ?? true,
      })
    : createEmptyPortalAssistantSourceContext();
  const sourceContextIncluded = Boolean(sourceContext.summaryText);
  const actionCatalog = buildImmigrationAssistantActionCatalog(args.snapshot);
  const actionCatalogText = buildImmigrationAssistantActionCatalogPrompt(actionCatalog);
  const inferredMode = inferAssistantMode(latestUserMessage);
  const fallbackNextAction = buildFallbackImmigrationAssistantNextAction({
    mode: inferredMode,
    catalog: actionCatalog,
  });
  const fallbackAnswer = buildFallbackAnswer({
    snapshot: args.snapshot,
    latestUserMessage,
    sourceContextIncluded,
    mode: inferredMode,
  });

  if (!hasPortalAssistantProviderConfigured()) {
    return {
      answer: fallbackAnswer,
      provider: "openai",
      model: "immigration_workspace_v2_context",
      memberSuggestionMessage: null,
      memberSuggestions: [],
      memberSuggestionStatus: "not_requested",
      sourceContextIncluded,
      sourcesUsed: sourceContext.sourcesUsed,
      connectionSuggestionCount: 0,
      connectionSuggestions: [],
      mode: inferredMode,
      requiresConsultantReview: inferredMode === "escalation",
      nextAction: fallbackNextAction,
    };
  }

  let completion: Awaited<ReturnType<typeof runPortalAssistantTextCompletion>>;
  try {
    completion = await runPortalAssistantTextCompletion({
      tenantId: args.tenantId,
      purpose: "portal_live_assistant",
      temperature: 0.1,
      maxTokens: 650,
      preferredProviders: ["openai", "anthropic"],
      modelByProvider: {
        openai: process.env.OPENAI_PORTAL_ASSISTANT_MODEL || "gpt-4o-mini",
      },
      metadata: {
        route: "/api/i/portal/[slug]/assistant",
        vertical: "immigration",
        portalId: args.portalId,
        sourceContextIncluded,
        actionCatalogSize: actionCatalog.length,
      },
      systemPrompt: buildSystemPrompt({
        portalLabel: args.portalLabel,
        caseGraphContext,
        instantiationContractContext,
        smartIntakeProjection,
        sourceSummaryText: sourceContext.summaryText,
        actionCatalogText,
        supplementalContext: args.supplementalContext ?? null,
      }),
      messages: args.messages,
    });
  } catch {
    return {
      answer: `I couldn't reach the live reasoning provider just now, so I'm falling back to the current case graph. ${fallbackAnswer}`,
      provider: "openai",
      model: "immigration_workspace_case_graph_fallback",
      memberSuggestionMessage: null,
      memberSuggestions: [],
      memberSuggestionStatus: "not_requested",
      sourceContextIncluded,
      sourcesUsed: sourceContext.sourcesUsed,
      connectionSuggestionCount: 0,
      connectionSuggestions: [],
      mode: inferredMode,
      requiresConsultantReview: inferredMode === "escalation",
      nextAction: fallbackNextAction,
    };
  }

  const structured = parseStructuredAssistantResponse(completion.answer);
  const mode = structured?.mode ?? inferredMode;
  const validatedAction = structured
    ? toPortalAssistantNextAction(findImmigrationAssistantActionById(actionCatalog, structured.nextActionId))
    : fallbackNextAction;

  return {
    answer: structured?.answer ?? (completion.answer.trim() || fallbackAnswer),
    provider: completion.provider,
    model: completion.model,
    memberSuggestionMessage: null,
    memberSuggestions: [],
    memberSuggestionStatus: "not_requested",
    sourceContextIncluded,
    sourcesUsed: sourceContext.sourcesUsed,
    connectionSuggestionCount: 0,
    connectionSuggestions: [],
    mode,
    requiresConsultantReview: Boolean(structured?.requiresConsultantReview) || mode === "escalation",
    nextAction: validatedAction,
  };
}
