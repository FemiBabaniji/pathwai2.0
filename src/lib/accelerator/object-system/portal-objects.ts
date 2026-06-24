import { hashAcceleratorPrimitiveValue } from "@/lib/accelerator/primitives/stable-hash";
import type { AcceleratorExternalAuthorityRef, AcceleratorSourceEvent, AcceleratorSourceKind } from "./source-events";

export const ACCELERATOR_PORTAL_OBJECT_SCHEMA = "accelerator.portal_object";
export const ACCELERATOR_PORTAL_OBJECT_VERSION = 1;

export const ACCELERATOR_PORTAL_OBJECT_CLASSES = [
  "member",
  "honoree_member",
  "client",
  "company",
  "event",
  "speaker_profile",
  "task",
  "announcement",
  "nomination",
  "request",
  "document",
  "media_asset",
  "document_asset",
  "evidence",
  "sponsor_client",
] as const;

export const ACCELERATOR_PORTAL_OBJECT_LIFECYCLE_STATES = [
  "candidate",
  "active",
  "needs_review",
  "merged",
  "archived",
] as const;

export const ACCELERATOR_OBJECT_IDENTITY_KINDS = [
  "airtable_record_id",
  "email",
  "domain",
  "mipad_honoree_id",
  "event_slug",
  "speaker_profile_id",
  "nomination_id",
  "sponsor_client_id",
  "portal_participant_id",
  "document_content_hash",
  "questionnaire_response_id",
  "external_webhook_id",
] as const;

export const ACCELERATOR_PORTAL_OBJECT_EVENT_TYPES = [
  "instantiated",
  "patched",
  "merged",
  "linked",
  "archived",
] as const;

export type AcceleratorPortalObjectClass = typeof ACCELERATOR_PORTAL_OBJECT_CLASSES[number];
export type AcceleratorPortalObjectLifecycleState = typeof ACCELERATOR_PORTAL_OBJECT_LIFECYCLE_STATES[number];
export type AcceleratorObjectIdentityKind = typeof ACCELERATOR_OBJECT_IDENTITY_KINDS[number];
export type AcceleratorPortalObjectEventType = typeof ACCELERATOR_PORTAL_OBJECT_EVENT_TYPES[number];

export type AcceleratorObjectSourceIdentity = {
  identityKind: AcceleratorObjectIdentityKind;
  sourceKind: AcceleratorSourceKind;
  sourceEventId: string;
  externalId: string | null;
  value: string;
  confidence: "exact" | "candidate" | "weak";
};

export type AcceleratorPortalObject = {
  schema: typeof ACCELERATOR_PORTAL_OBJECT_SCHEMA;
  versionSchema: typeof ACCELERATOR_PORTAL_OBJECT_VERSION;
  objectId: string;
  tenantId: string;
  portalId: string | null;
  dataPlaneId?: string | null;
  runtimeScopeId?: string | null;
  objectClass: AcceleratorPortalObjectClass;
  lifecycleState: AcceleratorPortalObjectLifecycleState;
  sourceIdentities: readonly AcceleratorObjectSourceIdentity[];
  externalAuthorityRef?: AcceleratorExternalAuthorityRef | null;
  canonicalFields: Record<string, unknown>;
  derivedFields: Record<string, unknown>;
  version: number;
  headHash: string;
};

export type AcceleratorPortalObjectEvent = {
  objectEventId: string;
  eventType: AcceleratorPortalObjectEventType;
  tenantId: string;
  portalId: string | null;
  dataPlaneId?: string | null;
  runtimeScopeId?: string | null;
  objectId: string;
  objectClass: AcceleratorPortalObjectClass;
  sourceEventId: string;
  primitiveRunId: string | null;
  releaseId: string;
  previousHeadHash: string | null;
  nextHeadHash: string;
  occurredAt: string;
  patch: Record<string, unknown>;
};

export type AcceleratorPortalObjectIdentityResolution =
  | { status: "exact"; object: AcceleratorPortalObject; matchedIdentities: readonly AcceleratorObjectSourceIdentity[] }
  | { status: "candidate"; object: AcceleratorPortalObject; matchedIdentities: readonly AcceleratorObjectSourceIdentity[] }
  | { status: "conflict"; candidates: readonly AcceleratorPortalObject[]; matchedIdentities: readonly AcceleratorObjectSourceIdentity[] }
  | { status: "review_required"; reason: string; matchedIdentities: readonly AcceleratorObjectSourceIdentity[] };

export function deriveAcceleratorObjectSourceIdentities(
  sourceEvent: AcceleratorSourceEvent,
): AcceleratorObjectSourceIdentity[] {
  const payload = sourceEvent.normalizedPayload;
  const storesOnlyRefs = sourceEvent.payloadStoragePolicy === "hash_ref_only";
  const identities = [
    readIdentity(sourceEvent, "airtable_record_id", sourceEvent.sourceKind === "airtable" ? sourceEvent.externalId : null),
    readIdentity(sourceEvent, "email", storesOnlyRefs ? payload.emailHash : payload.email),
    readIdentity(sourceEvent, "domain", storesOnlyRefs ? payload.domainHash : payload.domain),
    readIdentity(sourceEvent, "mipad_honoree_id", payload.mipadHonoreeId),
    readIdentity(sourceEvent, "event_slug", payload.eventSlug),
    readIdentity(sourceEvent, "speaker_profile_id", payload.speakerProfileId),
    readIdentity(sourceEvent, "nomination_id", payload.nominationId),
    readIdentity(sourceEvent, "sponsor_client_id", payload.sponsorClientId),
    readIdentity(sourceEvent, "portal_participant_id", payload.portalParticipantId),
    readIdentity(sourceEvent, "document_content_hash", payload.documentContentHash),
    readIdentity(sourceEvent, "questionnaire_response_id", payload.questionnaireResponseId),
    readIdentity(sourceEvent, "external_webhook_id", payload.externalWebhookId),
  ];

  return identities.filter((identity): identity is AcceleratorObjectSourceIdentity => Boolean(identity));
}

export function buildAcceleratorPortalObjectCandidate(args: {
  sourceEvent: AcceleratorSourceEvent;
  objectClass: AcceleratorPortalObjectClass;
  canonicalFields?: Record<string, unknown>;
  derivedFields?: Record<string, unknown>;
}): AcceleratorPortalObject {
  const sourceIdentities = deriveAcceleratorObjectSourceIdentities(args.sourceEvent);
  const canonicalFields = args.canonicalFields ?? buildDefaultCanonicalFields(args.sourceEvent);
  const objectId = buildAcceleratorPortalObjectId({
    tenantId: args.sourceEvent.tenantId,
    portalId: args.sourceEvent.portalId,
    dataPlaneId: args.sourceEvent.dataPlaneId ?? null,
    runtimeScopeId: args.sourceEvent.runtimeScopeId ?? null,
    objectClass: args.objectClass,
    sourceIdentities,
    fallbackSourceEventId: args.sourceEvent.sourceEventId,
  });

  return withPortalObjectHeadHash({
    schema: ACCELERATOR_PORTAL_OBJECT_SCHEMA,
    versionSchema: ACCELERATOR_PORTAL_OBJECT_VERSION,
    objectId,
    tenantId: args.sourceEvent.tenantId,
    portalId: args.sourceEvent.portalId,
    dataPlaneId: args.sourceEvent.dataPlaneId ?? null,
    runtimeScopeId: args.sourceEvent.runtimeScopeId ?? null,
    objectClass: args.objectClass,
    lifecycleState: "candidate",
    sourceIdentities,
    externalAuthorityRef: args.sourceEvent.externalAuthorityRef ?? null,
    canonicalFields,
    derivedFields: args.derivedFields ?? {},
    version: 1,
    headHash: "",
  });
}

export function resolveAcceleratorPortalObjectIdentity(args: {
  sourceEvent: AcceleratorSourceEvent;
  objectClass: AcceleratorPortalObjectClass;
  candidates: readonly AcceleratorPortalObject[];
}): AcceleratorPortalObjectIdentityResolution {
  const identities = deriveAcceleratorObjectSourceIdentities(args.sourceEvent);
  if (identities.length === 0) {
    return { status: "review_required", reason: "No stable source identities were present.", matchedIdentities: [] };
  }

  const matches = args.candidates.filter((candidate) => {
    return candidate.objectClass === args.objectClass && hasSharedObjectIdentity(candidate, identities);
  });
  if (matches.length === 1) return { status: "exact", object: matches[0], matchedIdentities: identities };
  if (matches.length > 1) return { status: "conflict", candidates: matches, matchedIdentities: identities };

  return {
    status: "candidate",
    object: buildAcceleratorPortalObjectCandidate({ sourceEvent: args.sourceEvent, objectClass: args.objectClass }),
    matchedIdentities: identities,
  };
}

export function patchAcceleratorPortalObject(args: {
  object: AcceleratorPortalObject;
  sourceEventId: string;
  primitiveRunId?: string | null;
  releaseId: string;
  patch: Record<string, unknown>;
  lifecycleState?: AcceleratorPortalObjectLifecycleState;
  occurredAt?: string | null;
}) {
  const nextObject = withPortalObjectHeadHash({
    ...args.object,
    lifecycleState: args.lifecycleState ?? args.object.lifecycleState,
    canonicalFields: { ...args.object.canonicalFields, ...args.patch },
    version: args.object.version + 1,
  });

  return {
    object: nextObject,
    event: buildAcceleratorPortalObjectEvent({
      eventType: "patched",
      previousObject: args.object,
      nextObject,
      sourceEventId: args.sourceEventId,
      primitiveRunId: args.primitiveRunId ?? null,
      releaseId: args.releaseId,
      patch: args.patch,
      occurredAt: args.occurredAt ?? null,
    }),
  };
}

export function buildAcceleratorPortalObjectEvent(args: {
  eventType: AcceleratorPortalObjectEventType;
  previousObject?: AcceleratorPortalObject | null;
  nextObject: AcceleratorPortalObject;
  sourceEventId: string;
  primitiveRunId?: string | null;
  releaseId: string;
  patch?: Record<string, unknown>;
  occurredAt?: string | null;
}): AcceleratorPortalObjectEvent {
  const occurredAt = args.occurredAt ?? new Date().toISOString();
  const previousHeadHash = args.previousObject?.headHash ?? null;
  const eventHash = hashAcceleratorPrimitiveValue({
    eventType: args.eventType,
    objectId: args.nextObject.objectId,
    sourceEventId: args.sourceEventId,
    primitiveRunId: args.primitiveRunId ?? null,
    releaseId: args.releaseId,
    previousHeadHash,
    nextHeadHash: args.nextObject.headHash,
  });

  return {
    objectEventId: `object_event_${eventHash.slice(0, 32)}`,
    eventType: args.eventType,
    tenantId: args.nextObject.tenantId,
    portalId: args.nextObject.portalId,
    dataPlaneId: args.nextObject.dataPlaneId ?? null,
    runtimeScopeId: args.nextObject.runtimeScopeId ?? null,
    objectId: args.nextObject.objectId,
    objectClass: args.nextObject.objectClass,
    sourceEventId: args.sourceEventId,
    primitiveRunId: args.primitiveRunId ?? null,
    releaseId: args.releaseId,
    previousHeadHash,
    nextHeadHash: args.nextObject.headHash,
    occurredAt,
    patch: buildAcceleratorPortalObjectEventPatch(args.nextObject, args.patch ?? {}),
  };
}

function buildAcceleratorPortalObjectEventPatch(
  nextObject: AcceleratorPortalObject,
  patch: Record<string, unknown>,
) {
  return {
    ...patch,
    objectSnapshot: {
      schema: nextObject.schema,
      versionSchema: nextObject.versionSchema,
      objectId: nextObject.objectId,
      tenantId: nextObject.tenantId,
      portalId: nextObject.portalId,
      dataPlaneId: nextObject.dataPlaneId ?? null,
      runtimeScopeId: nextObject.runtimeScopeId ?? null,
      objectClass: nextObject.objectClass,
      lifecycleState: nextObject.lifecycleState,
      sourceIdentities: nextObject.sourceIdentities,
      externalAuthorityRef: nextObject.externalAuthorityRef ?? null,
      canonicalFields: nextObject.canonicalFields,
      derivedFields: nextObject.derivedFields,
      version: nextObject.version,
      headHash: nextObject.headHash,
    },
  };
}

function readIdentity(
  sourceEvent: AcceleratorSourceEvent,
  identityKind: AcceleratorObjectIdentityKind,
  value: unknown,
): AcceleratorObjectSourceIdentity | null {
  if (typeof value !== "string" || value.trim().length === 0) return null;
  return {
    identityKind,
    sourceKind: sourceEvent.sourceKind,
    sourceEventId: sourceEvent.sourceEventId,
    externalId: sourceEvent.externalId,
    value: value.trim().toLowerCase(),
    confidence: identityKind === "domain" ? "candidate" : "exact",
  };
}

function hasSharedObjectIdentity(
  object: AcceleratorPortalObject,
  identities: readonly AcceleratorObjectSourceIdentity[],
) {
  return object.sourceIdentities.some((candidateIdentity) => {
    return identities.some((identity) => {
      return identity.identityKind === candidateIdentity.identityKind && identity.value === candidateIdentity.value;
    });
  });
}

function buildDefaultCanonicalFields(sourceEvent: AcceleratorSourceEvent) {
  return {
    name: sourceEvent.normalizedPayload.name ?? null,
    email: sourceEvent.normalizedPayload.email ?? null,
    company: sourceEvent.normalizedPayload.company ?? null,
    sourceEventId: sourceEvent.sourceEventId,
  };
}

function buildAcceleratorPortalObjectId(args: {
  tenantId: string;
  portalId: string | null;
  dataPlaneId: string | null;
  runtimeScopeId: string | null;
  objectClass: AcceleratorPortalObjectClass;
  sourceIdentities: readonly AcceleratorObjectSourceIdentity[];
  fallbackSourceEventId: string;
}) {
  const stableIdentity = args.sourceIdentities.find((identity) => identity.confidence === "exact") ?? null;
  const hash = hashAcceleratorPrimitiveValue({
    tenantId: args.tenantId,
    portalId: args.portalId,
    dataPlaneId: args.dataPlaneId,
    runtimeScopeId: args.runtimeScopeId,
    objectClass: args.objectClass,
    identityKind: stableIdentity?.identityKind ?? "source_event",
    identityValue: stableIdentity?.value ?? args.fallbackSourceEventId,
  });
  return `portal_object_${hash.slice(0, 32)}`;
}

function withPortalObjectHeadHash(object: AcceleratorPortalObject): AcceleratorPortalObject {
  return {
    ...object,
    headHash: hashAcceleratorPrimitiveValue({
      objectId: object.objectId,
      tenantId: object.tenantId,
      portalId: object.portalId,
      dataPlaneId: object.dataPlaneId ?? null,
      runtimeScopeId: object.runtimeScopeId ?? null,
      objectClass: object.objectClass,
      lifecycleState: object.lifecycleState,
      sourceIdentities: object.sourceIdentities,
      externalAuthorityRef: object.externalAuthorityRef ?? null,
      canonicalFields: object.canonicalFields,
      derivedFields: object.derivedFields,
      version: object.version,
    }),
  };
}
