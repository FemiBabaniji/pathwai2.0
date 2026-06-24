import type { SupabaseClient } from "@supabase/supabase-js";
import type { AcceleratorDataPack, AcceleratorContextLedgerEntry } from "@/lib/accelerator/packet/types";
import {
  ACCELERATOR_PORTAL_OBJECT_LIFECYCLE_STATES,
  ACCELERATOR_PORTAL_OBJECT_SCHEMA,
  ACCELERATOR_PORTAL_OBJECT_VERSION,
  type AcceleratorObjectProjectionRecord,
  type AcceleratorObjectSourceIdentity,
  type AcceleratorPortalObject,
  type AcceleratorPortalObjectEvent,
  type AcceleratorPortalObjectLifecycleState,
  type AcceleratorSourceEvent,
} from "@/lib/accelerator/object-system";
import { hashAcceleratorPrimitiveValue } from "@/lib/accelerator/primitives";
import type {
  AcceleratorPortalAppArtifactRecord,
  AcceleratorPortalInstance,
  AcceleratorReleaseGraph,
  AcceleratorRuntimeStateTransition,
  AcceleratorSharedWidgetSyncJobRecord,
  AcceleratorProjectionOutboxItem,
} from "@/lib/accelerator/state-engine";
import { createSupabaseAcceleratorStateEngineStore } from "@/lib/accelerator/state-engine/supabase-store";
import { toPortalInstance, type JsonRecord } from "@/lib/accelerator/state-engine/supabase-store-mappers";
import { buildPortalAssistantChunkSourceContext } from "@/lib/portal-ai/core/source-context";
import type {
  BlockPocketMcpPortalContext,
  BlockPocketMcpPortalScope,
} from "./block-pocket-mcp-primitives";

type DurablePortalMcpSnapshot = {
  portalInstance: AcceleratorPortalInstance;
  releaseGraph: AcceleratorReleaseGraph | null;
  sourceEvents: readonly AcceleratorSourceEvent[];
  objects: readonly AcceleratorPortalObject[];
  objectEvents: readonly AcceleratorPortalObjectEvent[];
  projectionOutbox: readonly AcceleratorProjectionOutboxItem[];
  projections: readonly AcceleratorObjectProjectionRecord[];
  transitions: readonly AcceleratorRuntimeStateTransition[];
  appArtifacts: readonly AcceleratorPortalAppArtifactRecord[];
  sharedWidgetSyncJobs: readonly AcceleratorSharedWidgetSyncJobRecord[];
};

type SourceContextMatch = {
  label: string;
  fileRef: string;
  sourceKind: "text";
  content: string;
  contentOrigin: "external";
  uploadedAt: string | null;
  actorType: "system";
  contextId: string;
  chunkId: string;
  chunkIndex: number;
  documentClassification: null;
};

type ReleaseScopedObjectSnapshot = Pick<
  AcceleratorPortalObject,
  "lifecycleState" | "sourceIdentities" | "canonicalFields" | "derivedFields" | "version"
>;

export function createDurableBlockPocketMcpPortalLoader(db: SupabaseClient) {
  return (scope: BlockPocketMcpPortalScope) => loadDurableBlockPocketMcpPortalContext(db, scope);
}

export async function loadDurableBlockPocketMcpPortalContext(
  db: SupabaseClient,
  scope: BlockPocketMcpPortalScope,
): Promise<BlockPocketMcpPortalContext> {
  const snapshot = await loadDurablePortalMcpSnapshot(db, scope);
  if (!hasContextRows(snapshot)) {
    throw new Error("Durable MCP portal context requires release-scoped source events, object events, succeeded projections, and non-empty object fields.");
  }

  return {
    dataPack: buildDataPackFromDurableSnapshot(scope, snapshot),
    sourceContext: buildSourceContextFromDurableSnapshot(scope, snapshot),
  };
}

async function loadDurablePortalMcpSnapshot(
  db: SupabaseClient,
  scope: BlockPocketMcpPortalScope,
): Promise<DurablePortalMcpSnapshot> {
  const portalInstance = await readPublishedPortalInstance(db, scope);
  if (!portalInstance) {
    throw new Error("Durable MCP portal context was not found for the requested tenant, portal, and release.");
  }

  const store = createSupabaseAcceleratorStateEngineStore(db);
  const storeScope = {
    tenantId: scope.tenantId,
    portalId: scope.portalId,
    releaseId: scope.releaseId,
  };
  const releaseGraph = await store.readReleaseGraph(scope.releaseId, storeScope);
  if (releaseGraph && (releaseGraph.tenantId !== scope.tenantId || releaseGraph.portalId !== scope.portalId)) {
    throw new Error("Durable MCP release graph scope does not match the requested tenant and portal.");
  }

  const [
    objectEvents,
    projectionOutbox,
    projections,
    transitions,
    appArtifacts,
    sharedWidgetSyncJobs,
  ] = await Promise.all([
    store.listPortalObjectEvents(storeScope),
    store.listProjectionOutboxItems(storeScope),
    store.listObjectProjections(storeScope),
    store.listRuntimeTransitions(storeScope),
    store.listPortalAppArtifacts(storeScope),
    store.listSharedWidgetSyncJobs(storeScope),
  ]);
  const sourceEvents = await Promise.all(releaseScopedSourceEventIds({
    objectEvents,
    projectionOutbox,
    projections,
    transitions,
  }).map((sourceEventId) => store.readSourceEvent(sourceEventId, storeScope))).then((events) => (
    events.filter((event): event is AcceleratorSourceEvent => (
      Boolean(event)
      && event?.tenantId === scope.tenantId
      && event?.portalId === scope.portalId
    ))
  ));
  const rawObjects = await Promise.all(releaseScopedObjectIds({
    objectEvents,
    projectionOutbox,
    projections,
    transitions,
  }).map((objectId) => store.readPortalObject(objectId, storeScope))).then((records) => (
    records.filter((object): object is AcceleratorPortalObject => (
      Boolean(object)
      && object?.tenantId === scope.tenantId
      && object?.portalId === scope.portalId
    ))
  ));
  const eventsByObjectId = groupObjectEventsByObjectId(objectEvents);
  const objects = rawObjects.map((object) => reconstructReleaseScopedObject(object, eventsByObjectId.get(object.objectId) ?? []))
    .filter((object): object is AcceleratorPortalObject => Boolean(object));

  return {
    portalInstance,
    releaseGraph,
    sourceEvents,
    objects,
    objectEvents,
    projectionOutbox,
    projections,
    transitions,
    appArtifacts,
    sharedWidgetSyncJobs,
  };
}

async function readPublishedPortalInstance(
  db: SupabaseClient,
  scope: BlockPocketMcpPortalScope,
) {
  const { data, error } = await db.from("accelerator_portal_instances")
    .select("*")
    .eq("tenant_id", scope.tenantId)
    .eq("portal_id", scope.portalId)
    .eq("blueprint_release_id", scope.releaseId)
    .eq("runtime_state", "published")
    .maybeSingle();

  if (error) throw new Error(readErrorMessage(error));
  return data ? toPortalInstance(data as JsonRecord) : null;
}

function hasContextRows(snapshot: DurablePortalMcpSnapshot) {
  return snapshot.sourceEvents.length > 0
    && snapshot.objects.some(hasNonEmptyObjectFields)
    && snapshot.objectEvents.length > 0
    && snapshot.projections.some((projection) => projection.status === "succeeded");
}

function releaseScopedSourceEventIds(args: {
  objectEvents: readonly AcceleratorPortalObjectEvent[];
  projectionOutbox: readonly AcceleratorProjectionOutboxItem[];
  projections: readonly AcceleratorObjectProjectionRecord[];
  transitions: readonly AcceleratorRuntimeStateTransition[];
}) {
  return uniqueStrings([
    ...args.objectEvents.map((event) => event.sourceEventId),
    ...args.projectionOutbox.map((item) => item.sourceEventId),
    ...args.projections.map((projection) => projection.sourceEventId),
    ...args.transitions.map((transition) => transition.sourceEventId),
  ]);
}

function releaseScopedObjectIds(args: {
  objectEvents: readonly AcceleratorPortalObjectEvent[];
  projectionOutbox: readonly AcceleratorProjectionOutboxItem[];
  projections: readonly AcceleratorObjectProjectionRecord[];
  transitions: readonly AcceleratorRuntimeStateTransition[];
}) {
  return uniqueStrings([
    ...args.objectEvents.map((event) => event.objectId),
    ...args.projectionOutbox.map((item) => item.objectId),
    ...args.projections.map((projection) => projection.objectId),
    ...args.transitions.map((transition) => transition.objectId),
  ]);
}

function uniqueStrings(values: readonly (string | null | undefined)[]) {
  return [...new Set(values.filter((value): value is string => (
    typeof value === "string" && value.trim().length > 0
  )))];
}

function hasNonEmptyObjectFields(object: AcceleratorPortalObject) {
  return [...Object.values(object.canonicalFields), ...Object.values(object.derivedFields)].some((value) => (
    value != null
    && (typeof value !== "string" || value.trim().length > 0)
    && (!Array.isArray(value) || value.length > 0)
  ));
}

function groupObjectEventsByObjectId(events: readonly AcceleratorPortalObjectEvent[]) {
  const grouped = new Map<string, AcceleratorPortalObjectEvent[]>();
  for (const event of events) {
    const entries = grouped.get(event.objectId) ?? [];
    entries.push(event);
    grouped.set(event.objectId, entries);
  }
  for (const entries of grouped.values()) {
    entries.sort((left, right) => left.occurredAt.localeCompare(right.occurredAt));
  }
  return grouped;
}

function reconstructReleaseScopedObject(
  object: AcceleratorPortalObject,
  objectEvents: readonly AcceleratorPortalObjectEvent[],
): AcceleratorPortalObject | null {
  const latest = objectEvents.at(-1);
  if (!latest) return null;
  if (object.headHash === latest.nextHeadHash) {
    return objectMatchesReleaseEvent(object, latest) ? object : null;
  }

  const snapshot = readObjectEventSnapshot(latest);
  if (!snapshot) return null;

  return {
    schema: ACCELERATOR_PORTAL_OBJECT_SCHEMA,
    versionSchema: ACCELERATOR_PORTAL_OBJECT_VERSION,
    objectId: latest.objectId,
    tenantId: latest.tenantId,
    portalId: latest.portalId,
    objectClass: latest.objectClass,
    lifecycleState: snapshot.lifecycleState,
    sourceIdentities: snapshot.sourceIdentities,
    canonicalFields: snapshot.canonicalFields,
    derivedFields: snapshot.derivedFields,
    version: snapshot.version,
    headHash: latest.nextHeadHash,
  };
}

function objectMatchesReleaseEvent(
  object: AcceleratorPortalObject,
  event: AcceleratorPortalObjectEvent,
) {
  return object.objectId === event.objectId
    && object.tenantId === event.tenantId
    && (object.portalId ?? null) === (event.portalId ?? null)
    && object.objectClass === event.objectClass;
}

function readObjectEventSnapshot(event: AcceleratorPortalObjectEvent): ReleaseScopedObjectSnapshot | null {
  const snapshot = asOptionalRecord(event.patch.objectSnapshot);
  if (!snapshot) return null;
  if (snapshot.schema !== ACCELERATOR_PORTAL_OBJECT_SCHEMA) return null;
  if (snapshot.versionSchema !== ACCELERATOR_PORTAL_OBJECT_VERSION) return null;
  if (snapshot.objectId !== event.objectId) return null;
  if (snapshot.tenantId !== event.tenantId) return null;
  if ((snapshot.portalId ?? null) !== (event.portalId ?? null)) return null;
  if (snapshot.objectClass !== event.objectClass) return null;
  if (snapshot.headHash !== event.nextHeadHash) return null;

  const lifecycleState = readObjectLifecycleState(snapshot.lifecycleState);
  const sourceIdentities = readObjectSourceIdentities(snapshot.sourceIdentities);
  const canonicalFields = asOptionalRecord(snapshot.canonicalFields);
  const derivedFields = asOptionalRecord(snapshot.derivedFields);
  const version = readPositiveInteger(snapshot.version);
  if (!lifecycleState || !sourceIdentities || !canonicalFields || !derivedFields || !version) return null;

  return {
    lifecycleState,
    sourceIdentities,
    canonicalFields,
    derivedFields,
    version,
  };
}

function readObjectLifecycleState(value: unknown): AcceleratorPortalObjectLifecycleState | null {
  return typeof value === "string"
    && ACCELERATOR_PORTAL_OBJECT_LIFECYCLE_STATES.includes(value as AcceleratorPortalObjectLifecycleState)
    ? value as AcceleratorPortalObjectLifecycleState
    : null;
}

function readObjectSourceIdentities(value: unknown): readonly AcceleratorObjectSourceIdentity[] | null {
  if (!Array.isArray(value)) return null;
  return value.every(isObjectSourceIdentity) ? value : null;
}

function isObjectSourceIdentity(value: unknown): value is AcceleratorObjectSourceIdentity {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const identity = value as Record<string, unknown>;
  return typeof identity.identityKind === "string"
    && typeof identity.sourceKind === "string"
    && typeof identity.sourceEventId === "string"
    && (identity.externalId === null || typeof identity.externalId === "string")
    && typeof identity.value === "string"
    && (identity.confidence === "exact" || identity.confidence === "candidate" || identity.confidence === "weak");
}

function readPositiveInteger(value: unknown) {
  return typeof value === "number" && Number.isInteger(value) && value > 0 ? value : null;
}

function asOptionalRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
}

function buildDataPackFromDurableSnapshot(
  scope: BlockPocketMcpPortalScope,
  snapshot: DurablePortalMcpSnapshot,
): AcceleratorDataPack {
  const primaryObject = selectPrimaryObject(snapshot.objects);
  const fields = sanitizeAiContextFields({
    ...(primaryObject?.canonicalFields ?? {}),
    ...(primaryObject?.derivedFields ?? {}),
  }).fields;
  const startupName = readFirstString(
    fields.displayName,
    fields.companyName,
    fields.company,
    fields.name,
    fields.title,
    snapshot.portalInstance.appRuntime?.solutionSlug,
    scope.portalId,
  ) ?? scope.portalId;
  const tenantName = readFirstString(
    snapshot.portalInstance.appRuntime?.hierarchy.appId,
    snapshot.releaseGraph?.nodes.find((node) => node.nodeType === "solution_release")?.metadata?.tenantName,
    scope.tenantId,
  );

  return {
    founder: {
      name: primaryObject?.objectClass === "member" || primaryObject?.objectClass === "honoree_member"
        ? readFirstString(fields.displayName, fields.name)
        : null,
      role: readFirstString(fields.role, fields.title),
      email: readFirstString(fields.email),
      phone: readFirstString(fields.phone),
      bio: readFirstString(fields.bio, fields.summary),
      experience: [],
      education: [],
      location: readFirstString(fields.location),
      link: readFirstString(fields.website, fields.link),
      imageUrl: readFirstString(fields.imageUrl, fields.avatarUrl),
      identityGradientKey: null,
    },
    startup: {
      name: startupName,
      companyName: readFirstString(fields.companyName, fields.company),
      oneLiner: readFirstString(fields.oneLiner, fields.tagline),
      overview: readFirstString(fields.overview, fields.summary),
      problem: readFirstString(fields.problem),
      solution: readFirstString(fields.solution),
      market: readFirstString(fields.market),
      stage: readFirstString(fields.stage),
      location: readFirstString(fields.location),
      founded: readFirstString(fields.founded),
      teamSize: readFirstString(fields.teamSize),
      website: readFirstString(fields.website),
      demoUrl: readFirstString(fields.demoUrl),
      logoUrl: readFirstString(fields.logoUrl),
      vision: readFirstString(fields.vision),
      businessModel: readFirstString(fields.businessModel),
      industries: readStringArray(fields.industries),
      socialHandles: readStringArray(fields.socialHandles),
      incorporated: readFirstString(fields.incorporated),
      externalFunding: readFirstString(fields.externalFunding),
    },
    pitch: {
      summary: readFirstString(fields.pitchSummary, fields.pitch, fields.summary),
      ask: readFirstString(fields.ask),
      deckSummary: readFirstString(fields.deckSummary),
    },
    traction: { summary: readFirstString(fields.tractionSummary), revenueStatus: readFirstString(fields.revenueStatus), metrics: [] },
    program: { cohort: readFirstString(fields.cohort), goals: readStringArray(fields.goals), milestones: readStringArray(fields.milestones), challenges: readFirstString(fields.challenges), successDefinition: readFirstString(fields.successDefinition), expectations: readFirstString(fields.expectations) },
    networking: {
      openTo: readStringArray(fields.openTo),
      supportAreas: readStringArray(fields.supportAreas),
      supportQuestions: readStringArray(fields.supportQuestions),
      biggestHurdle: readFirstString(fields.biggestHurdle),
      mentorExpertise: readStringArray(fields.mentorExpertise),
      learningPreference: readFirstString(fields.learningPreference),
      resourceGaps: readFirstString(fields.resourceGaps),
      strengths: readStringArray(fields.strengths),
      growthAreas: readStringArray(fields.growthAreas),
      expertiseOffered: readStringArray(fields.expertiseOffered),
      peerTopics: readStringArray(fields.peerTopics),
      giveHelpStyle: readFirstString(fields.giveHelpStyle),
      qualitiesSought: readStringArray(fields.qualitiesSought),
      qualitiesContext: readFirstString(fields.qualitiesContext),
      workingStyle: readFirstString(fields.workingStyle),
      personalDevelopmentGoals: readStringArray(fields.personalDevelopmentGoals),
      feedbackApproach: readFirstString(fields.feedbackApproach),
      currentTools: readStringArray(fields.currentTools),
    },
    team: { founders: [], members: [], advisors: [] },
    documents: {
      deck: null,
      resources: buildDocumentResources(snapshot),
    },
    fleet: {
      id: scope.tenantId,
      slug: scope.portalId,
      name: tenantName,
      cohort: readFirstString(fields.cohort),
      program: readFirstString(fields.program),
    },
    branding: { tenantName, accentColor: readFirstString(fields.accentColor), logoUrl: readFirstString(fields.logoUrl) },
    questionnaires: { drafts: [], responses: [] },
    contextLedger: buildContextLedger(scope, snapshot),
    conflictMarkers: [],
  };
}

function buildSourceContextFromDurableSnapshot(
  scope: BlockPocketMcpPortalScope,
  snapshot: DurablePortalMcpSnapshot,
) {
  const matches = buildSourceContextMatches(scope, snapshot);
  return buildPortalAssistantChunkSourceContext({
    matches,
    sourceLabelPrefix: "Durable portal row",
    contentLabel: "Row context",
    includeClassification: false,
    maxLength: 20000,
  });
}

function buildSourceContextMatches(
  scope: BlockPocketMcpPortalScope,
  snapshot: DurablePortalMcpSnapshot,
): SourceContextMatch[] {
  let index = 0;
  const makeMatch = (args: {
    label: string;
    ref: string;
    content: unknown;
    uploadedAt?: string | null;
  }): SourceContextMatch => {
    index += 1;
    return {
      label: args.label,
      fileRef: args.ref,
      sourceKind: "text",
      content: stringifyCompact(args.content, 1400),
      contentOrigin: "external",
      uploadedAt: args.uploadedAt ?? null,
      actorType: "system",
      contextId: `${scope.tenantId}:${scope.portalId}:${scope.releaseId}`,
      chunkId: `${scope.releaseId}:${index}`,
      chunkIndex: index,
      documentClassification: null,
    };
  };

  return [
    makeMatch({
      label: "Published portal runtime",
      ref: `portal-instance:${snapshot.portalInstance.portalInstanceId}`,
      uploadedAt: snapshot.portalInstance.instantiatedAt,
      content: {
        portalInstanceId: snapshot.portalInstance.portalInstanceId,
        runtimeState: snapshot.portalInstance.runtimeState,
        accessMode: snapshot.portalInstance.accessPolicy.mode,
        selectedUserCount: snapshot.portalInstance.selectedUserCount,
        appId: snapshot.portalInstance.appRuntime?.appId ?? null,
        solutionSlug: snapshot.portalInstance.solutionSlug,
        releaseId: snapshot.portalInstance.blueprintReleaseId,
      },
    }),
    snapshot.releaseGraph ? makeMatch({
      label: "Release graph",
      ref: `release-graph:${snapshot.releaseGraph.releaseGraphId}`,
      uploadedAt: snapshot.releaseGraph.boundAt,
      content: sanitizeReleaseGraphForAi(snapshot.releaseGraph),
    }) : null,
    ...snapshot.sourceEvents.map((event) => makeMatch({
      label: `${event.sourceKind} source event ${event.sourceEventId}`,
      ref: `source-event:${event.sourceEventId}`,
      uploadedAt: event.occurredAt,
      content: sanitizeSourceEventForAi(event),
    })),
    ...snapshot.objects.map((object) => makeMatch({
      label: `${object.objectClass} object ${object.objectId}`,
      ref: `portal-object:${object.objectId}`,
      content: sanitizePortalObjectForAi(object),
    })),
    ...snapshot.objectEvents.map((event) => makeMatch({
      label: `${event.eventType} object event ${event.objectEventId}`,
      ref: `object-event:${event.objectEventId}`,
      uploadedAt: event.occurredAt,
      content: sanitizeObjectEventForAi(event),
    })),
    ...snapshot.projections.map((projection) => makeMatch({
      label: `${projection.channel} projection ${projection.projectionId}`,
      ref: `projection:${projection.projectionId}`,
      uploadedAt: projection.freshnessAt,
      content: sanitizeProjectionForAi(projection),
    })),
    ...snapshot.appArtifacts.map((artifact) => makeMatch({
      label: `Portal app artifact ${artifact.artifactId}`,
      ref: `portal-app-artifact:${artifact.artifactId}`,
      uploadedAt: artifact.createdAt,
      content: {
        artifactId: artifact.artifactId,
        packageId: artifact.packageId,
        archiveKind: artifact.archiveKind,
        archiveSha256: artifact.archiveSha256,
        rollbackPointer: artifact.rollbackPointer,
        files: artifact.files.map((file) => ({
          path: typeof file.path === "string" ? file.path : null,
          role: typeof file.role === "string" ? file.role : null,
        })),
      },
    })),
  ].filter((match): match is SourceContextMatch => Boolean(match)).slice(0, 40);
}

const AI_CONTEXT_ALLOWED_FIELD_KEYS = new Set([
  "accentColor",
  "ask",
  "bio",
  "businessModel",
  "challenges",
  "cohort",
  "company",
  "companyName",
  "currentTools",
  "deckSummary",
  "demoUrl",
  "displayName",
  "documentIndexed",
  "expertiseOffered",
  "expectations",
  "feedbackApproach",
  "founded",
  "giveHelpStyle",
  "goals",
  "growthAreas",
  "imageUrl",
  "industries",
  "learningPreference",
  "link",
  "location",
  "logoUrl",
  "market",
  "mentorExpertise",
  "milestones",
  "name",
  "oneLiner",
  "openTo",
  "overview",
  "peerTopics",
  "personalDevelopmentGoals",
  "pitch",
  "pitchSummary",
  "problem",
  "program",
  "qualitiesContext",
  "qualitiesSought",
  "resourceGaps",
  "revenueStatus",
  "role",
  "solution",
  "stage",
  "strengths",
  "successDefinition",
  "summary",
  "supportAreas",
  "supportQuestions",
  "tagline",
  "teamSize",
  "title",
  "tractionSummary",
  "vision",
  "website",
  "workingStyle",
]);

function sanitizeReleaseGraphForAi(graph: AcceleratorReleaseGraph) {
  return {
    releaseGraphId: graph.releaseGraphId,
    releaseId: graph.releaseId,
    portalId: graph.portalId,
    tenantId: graph.tenantId,
    boundAt: graph.boundAt,
    nodeCount: graph.nodes.length,
    nodeTypes: uniqueStrings(graph.nodes.map((node) => node.nodeType)),
  };
}

function sanitizeSourceEventForAi(event: AcceleratorSourceEvent) {
  const sanitizedPayload = sanitizeAiContextFields(event.normalizedPayload);
  return {
    sourceEventId: event.sourceEventId,
    tenantId: event.tenantId,
    portalId: event.portalId,
    sourceKind: event.sourceKind,
    sourceConnectorId: event.sourceConnectorId,
    sourceConnectorVersion: event.sourceConnectorVersion,
    occurredAt: event.occurredAt,
    acceptedAt: event.acceptedAt,
    payloadHash: event.payloadHash,
    normalizedPayload: sanitizedPayload.fields,
    redactedFieldKeys: sanitizedPayload.redactedFieldKeys,
    omittedFieldKeys: sanitizedPayload.omittedFieldKeys,
  };
}

function sanitizePortalObjectForAi(object: AcceleratorPortalObject) {
  const canonical = sanitizeAiContextFields(object.canonicalFields);
  const derived = sanitizeAiContextFields(object.derivedFields);
  return {
    objectId: object.objectId,
    tenantId: object.tenantId,
    portalId: object.portalId,
    objectClass: object.objectClass,
    lifecycleState: object.lifecycleState,
    version: object.version,
    headHash: object.headHash,
    canonicalFields: canonical.fields,
    derivedFields: derived.fields,
    fieldDisclosure: "allowlisted_non_secret_fields",
    redactedFieldKeys: uniqueStrings([...canonical.redactedFieldKeys, ...derived.redactedFieldKeys]),
    omittedFieldKeys: uniqueStrings([...canonical.omittedFieldKeys, ...derived.omittedFieldKeys]),
    sourceIdentityCount: object.sourceIdentities.length,
  };
}

function sanitizeObjectEventForAi(event: AcceleratorPortalObjectEvent) {
  const patchRecord = asOptionalRecord(event.patch) ?? {};
  const canonical = sanitizeAiContextFields(asOptionalRecord(patchRecord.canonicalFields) ?? {});
  const derived = sanitizeAiContextFields(asOptionalRecord(patchRecord.derivedFields) ?? {});
  return {
    objectEventId: event.objectEventId,
    tenantId: event.tenantId,
    portalId: event.portalId,
    objectId: event.objectId,
    objectClass: event.objectClass,
    eventType: event.eventType,
    sourceEventId: event.sourceEventId,
    releaseId: event.releaseId,
    previousHeadHash: event.previousHeadHash,
    nextHeadHash: event.nextHeadHash,
    occurredAt: event.occurredAt,
    patch: {
      canonicalFields: canonical.fields,
      derivedFields: derived.fields,
      redactedFieldKeys: uniqueStrings([...canonical.redactedFieldKeys, ...derived.redactedFieldKeys]),
      omittedFieldKeys: uniqueStrings([...canonical.omittedFieldKeys, ...derived.omittedFieldKeys]),
    },
  };
}

function sanitizeProjectionForAi(projection: AcceleratorObjectProjectionRecord) {
  return {
    projectionId: projection.projectionId,
    tenantId: projection.tenantId,
    portalId: projection.portalId,
    channel: projection.channel,
    sourceEventId: projection.sourceEventId,
    objectId: projection.objectId,
    releaseId: projection.releaseId,
    status: projection.status,
    freshnessAt: projection.freshnessAt,
    staleAt: projection.staleAt,
    failedAt: projection.failedAt,
    staleReason: projection.staleReason,
    outputRef: projection.outputRef,
  };
}

function sanitizeAiContextFields(fields: Record<string, unknown>) {
  const safeFields: Record<string, unknown> = {};
  const redactedFieldKeys: string[] = [];
  const omittedFieldKeys: string[] = [];
  for (const [key, value] of Object.entries(fields)) {
    if (isSensitiveContextKey(key)) {
      redactedFieldKeys.push(key);
      continue;
    }
    if (!AI_CONTEXT_ALLOWED_FIELD_KEYS.has(key)) {
      omittedFieldKeys.push(key);
      continue;
    }
    const sanitized = sanitizeAiContextValue(value);
    if (sanitized !== undefined) safeFields[key] = sanitized;
  }
  return { fields: safeFields, redactedFieldKeys, omittedFieldKeys };
}

function sanitizeAiContextValue(value: unknown): unknown {
  if (typeof value === "string") return value.slice(0, 500);
  if (typeof value === "number" || typeof value === "boolean") return value;
  if (Array.isArray(value)) {
    return value.slice(0, 12)
      .map(sanitizeAiContextValue)
      .filter((entry) => entry !== undefined);
  }
  return undefined;
}

function buildDocumentResources(snapshot: DurablePortalMcpSnapshot): AcceleratorDataPack["documents"]["resources"] {
  const objectDocuments = snapshot.objects.filter((object) => (
    object.objectClass === "document"
    || object.objectClass === "document_asset"
    || object.objectClass === "media_asset"
    || object.objectClass === "evidence"
  )).map((object) => ({
    label: readFirstString(object.canonicalFields.title, object.canonicalFields.name, object.objectId) ?? object.objectId,
    description: readFirstString(object.canonicalFields.summary, object.derivedFields.summary),
    href: null,
    storagePath: null,
    kind: "document" as const,
    uploadedAt: readFirstString(object.canonicalFields.uploadedAt),
  }));

  const artifactResources = snapshot.appArtifacts.map((artifact) => ({
    label: `Runtime artifact ${artifact.artifactId}`,
    description: `${artifact.archiveKind} ${artifact.archiveSha256}`,
    href: null,
    storagePath: null,
    kind: "resource" as const,
    uploadedAt: artifact.createdAt,
  }));

  return [...objectDocuments, ...artifactResources];
}

function buildContextLedger(
  scope: BlockPocketMcpPortalScope,
  snapshot: DurablePortalMcpSnapshot,
): AcceleratorContextLedgerEntry[] {
  return buildSourceContextMatches(scope, snapshot).slice(0, 24).map((match) => ({
    submissionId: `durable_${hashAcceleratorPrimitiveValue({ ref: match.fileRef }).slice(0, 24)}`,
    proposalId: null,
    createdAt: match.uploadedAt ?? snapshot.portalInstance.instantiatedAt,
    kind: "context",
    visibilityScope: "ai_only",
    proposalStatus: null,
    widgetLabel: "Durable MCP context",
    note: match.label,
    fileRef: match.fileRef,
    proposalSummary: match.content.slice(0, 360),
    proposedFields: [],
    blockStream: {
      version: 1,
      streamKind: "durable_state_row",
      headHash: hashAcceleratorPrimitiveValue(match),
      tokenCount: 1,
      lines: [match.content],
    },
  }));
}

function selectPrimaryObject(objects: readonly AcceleratorPortalObject[]) {
  return objects.find((object) => object.objectClass === "client")
    ?? objects.find((object) => object.objectClass === "company")
    ?? objects.find((object) => object.objectClass === "member")
    ?? objects.find((object) => object.objectClass === "honoree_member")
    ?? objects[0]
    ?? null;
}

function readFirstString(...values: unknown[]) {
  for (const value of values) {
    if (typeof value === "string" && value.trim().length > 0) return value.trim();
    if (typeof value === "number" && Number.isFinite(value)) return String(value);
  }
  return null;
}

function readStringArray(value: unknown) {
  if (!Array.isArray(value)) return [];
  return value
    .map((entry) => readFirstString(entry))
    .filter((entry): entry is string => Boolean(entry));
}

function stringifyCompact(value: unknown, max: number) {
  const text = JSON.stringify(redactSensitiveFields(value), null, 2) ?? "";
  return text.length <= max ? text : `${text.slice(0, max).trimEnd()}...`;
}

function isSensitiveContextKey(key: string) {
  const normalized = key.toLowerCase();
  if (
    normalized.includes("secret")
    || normalized.includes("password")
    || normalized.includes("token")
    || normalized.includes("credential")
    || normalized.includes("apikey")
    || normalized.includes("api_key")
    || normalized.includes("api-key")
    || normalized.includes("email")
    || normalized.includes("phone")
    || normalized.includes("address")
    || normalized.includes("identity")
    || normalized.includes("identities")
    || normalized.includes("authorization")
    || normalized.includes("signature")
  ) {
    return true;
  }
  return /(^|[_\-.])(secret|password|token|credential|api[_-]?key|key|email|phone|address|ssn|sin|dob|birth|external[_-]?id|raw[_-]?payload|identity|identities|authorization|signature)($|[_\-.])/i.test(key)
    || /^(secret|password|token|credential|api[_-]?key|key|email|phone|address|ssn|sin|dob|birth|external[_-]?id|raw[_-]?payload|identity|identities|authorization|signature)$/i.test(key);
}

function redactSensitiveFields(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(redactSensitiveFields);
  if (!value || typeof value !== "object") return value;
  return Object.fromEntries(Object.entries(value as Record<string, unknown>).map(([key, entry]) => {
    if (isSensitiveContextKey(key)) {
      return [key, "[redacted]"];
    }
    return [key, redactSensitiveFields(entry)];
  }));
}

function readErrorMessage(error: unknown) {
  return error && typeof error === "object" && "message" in error && typeof error.message === "string"
    ? error.message
    : "Failed to load durable MCP portal context.";
}
