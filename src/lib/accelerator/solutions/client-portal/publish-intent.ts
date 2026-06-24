import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import {
  buildTenantPortalAppEntrypoint,
  buildTenantPortalReleaseIdentityHashes,
} from "@/lib/accelerator/app-runtime";
import { publishPortalBlueprint } from "@/lib/accelerator/portal-builder";
import {
  hashAcceleratorPrimitiveValue,
  stableAcceleratorStringify,
} from "@/lib/accelerator/primitives/stable-hash";
import type {
  AcceleratorConnectorBindingInput,
  PortalInstanceAccessPolicy,
} from "@/lib/accelerator/state-engine";
import { bindAndValidatePublishDraft } from "./publisher-preflight";
import type { ClientPortalSolutionDraft } from "./types";

export const CLIENT_PORTAL_PUBLISH_INTENT_SCHEMA = "accelerator.super_admin.client_portal_publish_intent";
export const CLIENT_PORTAL_PUBLISH_INTENT_VERSION = 1;
export const CLIENT_PORTAL_PUBLISH_INTENT_TTL_MS = 10 * 60 * 1000;

export type ClientPortalPublishIntentEvidence = {
  schema: "accelerator.super_admin.client_portal_publish_intent_evidence";
  version: 1;
  tenant: {
    tenantId: string;
    tenantSlug: string;
    tenantName: string | null;
  };
  operator: {
    platformAdminUserId: string;
    email: string | null;
    provider: string | null;
    writeUserId: string | null;
    sessionFingerprint: string;
  };
  solution: {
    solutionId: string;
    solutionSlug: string;
    title: string;
    currentStatus: string;
    expectedUpdatedAt: string | null;
  };
  portal: {
    portalId: string;
    name: string | null;
    slug: string | null;
  };
  release: {
    releaseId: string;
    publishedAt: string;
    expectedDraftStatus: "published";
    expectedRuntimeState: "published";
    generatedAppUrl: string;
    generatedAppUrlScope: "release_scoped_preflight";
    releaseInputHash: string;
    releaseProvenanceHash: string;
    blueprintHash: string;
  };
  access: {
    mode: PortalInstanceAccessPolicy["mode"];
    selectedUserCount: number;
    selectedUserIdsHash: string | null;
    communitySelfServeConfirmed: boolean;
    grantedTenantRole: "viewer" | null;
    requiredRelationship: {
      relation: PortalInstanceAccessPolicy["requiredRelationship"]["relation"];
      objectType: PortalInstanceAccessPolicy["requiredRelationship"]["objectType"];
      objectId: string;
    };
    selfJoinScope: "disabled" | "authenticated_release_url_activation";
    tenantAdmission: {
      activationCreatesTenantMembership: boolean;
      existingTenantMembershipRequiredBeforeActivation: boolean;
      domainAllowlistEnforced: boolean;
      operatorApprovalRequired: boolean;
    };
    accessPolicyHash: string | null;
  };
  connectorReadiness: {
    bindingCount: number;
    connectorBindingHash: string | null;
    bindings: readonly {
      bindingId: string;
      sourceKind: string;
      displayName: string;
      connectionState: string;
      primitiveRoute: string;
    }[];
  };
};

export type SignedClientPortalPublishIntent = {
  schema: typeof CLIENT_PORTAL_PUBLISH_INTENT_SCHEMA;
  version: typeof CLIENT_PORTAL_PUBLISH_INTENT_VERSION;
  intentId: string;
  createdAt: string;
  expiresAt: string;
  evidenceHash: string;
  evidence: ClientPortalPublishIntentEvidence;
  confirmation: {
    requiredPhrase: string;
  };
  signature: string;
};

export function requireClientPortalPublishIntentSecret(env: NodeJS.ProcessEnv = process.env) {
  const secret = env.ACCELERATOR_PUBLISH_INTENT_SECRET;
  if (!secret || secret.trim().length < 32) {
    throw new Error("ACCELERATOR_PUBLISH_INTENT_SECRET must be configured with at least 32 characters before Super Admin publish intents can be signed.");
  }
  return secret;
}

export function buildClientPortalPublishIntentEvidence(args: {
  accessPolicy: PortalInstanceAccessPolicy;
  connectorBindings: readonly AcceleratorConnectorBindingInput[];
  draft: ClientPortalSolutionDraft;
  operator: {
    platformAdminUserId: string;
    email?: string | null;
    provider?: string | null;
    sessionFingerprint: string;
    writeUserId?: string | null;
  };
  origin: string;
  portal: Record<string, unknown>;
  publishedAt: string;
  tenant: {
    id: string;
    slug: string;
    name?: string | null;
  };
}): ClientPortalPublishIntentEvidence {
  const portalId = readRequiredString(args.portal.id, "portal id");
  const releaseProvenanceHash = buildClientPortalPublishReleaseProvenanceHash({
    draft: args.draft,
    operator: args.operator,
    portalId,
    publishedAt: args.publishedAt,
    tenant: args.tenant,
  });
  const preflight = buildClientPortalPublishReleasePreflight({
    accessPolicy: args.accessPolicy,
    connectorBindings: args.connectorBindings,
    draft: args.draft,
    portalId,
    publishedAt: args.publishedAt,
    releaseProvenanceHash,
  });
  const selectedUserIds = [...(args.accessPolicy.selectedUserIds ?? [])].sort();

  return {
    schema: "accelerator.super_admin.client_portal_publish_intent_evidence",
    version: 1,
    tenant: {
      tenantId: args.tenant.id,
      tenantSlug: args.tenant.slug,
      tenantName: args.tenant.name ?? null,
    },
    operator: {
      platformAdminUserId: args.operator.platformAdminUserId,
      email: args.operator.email ?? null,
      provider: args.operator.provider ?? null,
      sessionFingerprint: args.operator.sessionFingerprint,
      writeUserId: args.operator.writeUserId ?? null,
    },
    solution: {
      solutionId: args.draft.solutionId,
      solutionSlug: args.draft.solutionSlug,
      title: args.draft.title,
      currentStatus: args.draft.status,
      expectedUpdatedAt: args.draft.updatedAt ?? null,
    },
    portal: {
      portalId,
      name: readString(args.portal.name),
      slug: readString(args.portal.slug),
    },
    release: {
      releaseId: preflight.releaseId,
      publishedAt: args.publishedAt,
      expectedDraftStatus: "published",
      expectedRuntimeState: "published",
      generatedAppUrl: `${args.origin}${buildTenantPortalAppEntrypoint({ portalId, releaseId: preflight.releaseId })}`,
      generatedAppUrlScope: "release_scoped_preflight",
      releaseInputHash: preflight.releaseInputHash,
      releaseProvenanceHash,
      blueprintHash: preflight.blueprintHash,
    },
    access: {
      mode: args.accessPolicy.mode,
      selectedUserCount: selectedUserIds.length,
      selectedUserIdsHash: selectedUserIds.length > 0 ? hashAcceleratorPrimitiveValue(selectedUserIds) : null,
      communitySelfServeConfirmed: args.accessPolicy.mode === "tenant_members",
      grantedTenantRole: args.accessPolicy.mode === "tenant_members" ? "viewer" : null,
      requiredRelationship: {
        relation: args.accessPolicy.requiredRelationship.relation,
        objectType: args.accessPolicy.requiredRelationship.objectType,
        objectId: portalId,
      },
      selfJoinScope: args.accessPolicy.mode === "tenant_members"
        ? "authenticated_release_url_activation"
        : "disabled",
      tenantAdmission: {
        activationCreatesTenantMembership: args.accessPolicy.mode === "tenant_members",
        existingTenantMembershipRequiredBeforeActivation: args.accessPolicy.mode !== "tenant_members",
        domainAllowlistEnforced: false,
        operatorApprovalRequired: false,
      },
      accessPolicyHash: preflight.accessPolicyHash,
    },
    connectorReadiness: {
      bindingCount: args.connectorBindings.length,
      connectorBindingHash: preflight.connectorBindingHash,
      bindings: args.connectorBindings.map((binding) => ({
        bindingId: binding.bindingId,
        sourceKind: binding.sourceKind,
        displayName: binding.displayName,
        connectionState: binding.connectionState,
        primitiveRoute: binding.primitiveRoute,
      })).sort((a, b) => a.bindingId.localeCompare(b.bindingId)),
    },
  };
}

export function buildClientPortalPublishReleasePreflight(args: {
  accessPolicy: PortalInstanceAccessPolicy;
  connectorBindings: readonly AcceleratorConnectorBindingInput[];
  draft: ClientPortalSolutionDraft;
  portalId: string;
  publishedAt: string;
  releaseProvenanceHash?: string | null;
}) {
  const { boundDraft, sourceIntakePlan } = bindAndValidatePublishDraft({
    connectorBindings: args.connectorBindings,
    draft: args.draft,
    portalId: args.portalId,
    publishedAt: args.publishedAt,
  });
  const releaseHashes = buildTenantPortalReleaseIdentityHashes({
    accessPolicy: args.accessPolicy,
    connectorBindings: boundDraft.connectorBindings,
    sourceIntakePlan,
  });
  const published = publishPortalBlueprint({
    blueprint: boundDraft.blueprint,
    sourceMappings: boundDraft.sourceMappings,
    functionBindings: boundDraft.functionBindings,
    ...releaseHashes,
    publishedAt: args.publishedAt,
    releaseProvenanceHash: args.releaseProvenanceHash ?? null,
  });
  return {
    ...releaseHashes,
    releaseId: published.release.releaseId,
    releaseInputHash: published.release.releaseInputHash,
    blueprintHash: published.release.blueprintHash,
    releaseProvenanceHash: published.release.releaseProvenanceHash,
  };
}

export function buildClientPortalPublishReleaseProvenanceHash(args: {
  draft: ClientPortalSolutionDraft;
  operator: {
    platformAdminUserId: string;
    writeUserId?: string | null;
  };
  portalId: string;
  publishedAt: string;
  tenant: {
    id: string;
    slug: string;
  };
}) {
  return hashAcceleratorPrimitiveValue({
    schema: "accelerator.super_admin.client_portal_publish_release_provenance",
    version: 1,
    tenantId: args.tenant.id,
    tenantSlug: args.tenant.slug,
    portalId: args.portalId,
    solutionId: args.draft.solutionId,
    solutionSlug: args.draft.solutionSlug,
    platformAdminUserId: args.operator.platformAdminUserId,
    writeUserId: args.operator.writeUserId ?? null,
    publishedAt: args.publishedAt,
  });
}

export function signClientPortalPublishIntent(args: {
  evidence: ClientPortalPublishIntentEvidence;
  secret: string;
  now?: () => Date;
  ttlMs?: number;
}): SignedClientPortalPublishIntent {
  const now = args.now?.() ?? new Date();
  const expiresAt = new Date(now.getTime() + (args.ttlMs ?? CLIENT_PORTAL_PUBLISH_INTENT_TTL_MS));
  const unsigned: Omit<SignedClientPortalPublishIntent, "signature"> = {
    schema: CLIENT_PORTAL_PUBLISH_INTENT_SCHEMA,
    version: CLIENT_PORTAL_PUBLISH_INTENT_VERSION,
    intentId: `publish_intent_${randomUUID()}`,
    createdAt: now.toISOString(),
    expiresAt: expiresAt.toISOString(),
    evidenceHash: hashAcceleratorPrimitiveValue(args.evidence),
    evidence: args.evidence,
    confirmation: {
      requiredPhrase: buildPublishIntentConfirmationPhrase(args.evidence),
    },
  };
  return {
    ...unsigned,
    signature: signIntentEnvelope(unsigned, args.secret),
  };
}

export function verifyClientPortalPublishIntent(args: {
  expectedEvidence: ClientPortalPublishIntentEvidence;
  intent: unknown;
  secret: string;
  confirmationPhrase?: string | null;
  now?: () => Date;
}): SignedClientPortalPublishIntent {
  const intent = readSignedClientPortalPublishIntent(args.intent);
  if (!intent) {
    throw new Error("A signed publishIntent is required before Super Admin publish can create portal/runtime state.");
  }
  if (intent.evidenceHash !== hashAcceleratorPrimitiveValue(intent.evidence)) {
    throw new Error("Signed publish intent evidence hash does not match its embedded evidence.");
  }
  if (intent.evidenceHash !== hashAcceleratorPrimitiveValue(args.expectedEvidence)) {
    throw new Error("Signed publish intent does not match the current tenant, portal, release, connector, access, or draft version evidence.");
  }
  const expiresAt = Date.parse(intent.expiresAt);
  const now = args.now?.().getTime() ?? Date.now();
  if (!Number.isFinite(expiresAt) || expiresAt <= now) {
    throw new Error("Signed publish intent has expired. Prepare a fresh production publish intent.");
  }
  const unsigned: Omit<SignedClientPortalPublishIntent, "signature"> = {
    schema: intent.schema,
    version: intent.version,
    intentId: intent.intentId,
    createdAt: intent.createdAt,
    expiresAt: intent.expiresAt,
    evidenceHash: intent.evidenceHash,
    evidence: intent.evidence,
    confirmation: intent.confirmation,
  };
  if (!safeEqualHex(intent.signature, signIntentEnvelope(unsigned, args.secret))) {
    throw new Error("Signed publish intent signature is invalid.");
  }
  const phrase = typeof args.confirmationPhrase === "string" ? args.confirmationPhrase.trim() : "";
  if (phrase !== intent.confirmation.requiredPhrase) {
    throw new Error("Publish confirmation phrase does not match the signed intent.");
  }
  return intent;
}

export function readSignedClientPortalPublishIntent(value: unknown): SignedClientPortalPublishIntent | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const record = value as Partial<SignedClientPortalPublishIntent>;
  if (record.schema !== CLIENT_PORTAL_PUBLISH_INTENT_SCHEMA) return null;
  if (record.version !== CLIENT_PORTAL_PUBLISH_INTENT_VERSION) return null;
  if (typeof record.intentId !== "string") return null;
  if (typeof record.createdAt !== "string") return null;
  if (typeof record.expiresAt !== "string") return null;
  if (typeof record.evidenceHash !== "string") return null;
  if (!record.evidence || typeof record.evidence !== "object" || Array.isArray(record.evidence)) return null;
  const evidence = record.evidence as Partial<ClientPortalPublishIntentEvidence>;
  if (!evidence.operator || typeof evidence.operator !== "object") return null;
  if (typeof evidence.operator.sessionFingerprint !== "string") return null;
  if (!evidence.release || typeof evidence.release !== "object") return null;
  if (typeof evidence.release.releaseId !== "string") return null;
  if (typeof evidence.release.publishedAt !== "string") return null;
  if (typeof evidence.release.releaseProvenanceHash !== "string") return null;
  if (typeof evidence.release.generatedAppUrl !== "string") return null;
  if (evidence.release.generatedAppUrlScope !== "release_scoped_preflight") return null;
  if (!record.confirmation || typeof record.confirmation.requiredPhrase !== "string") return null;
  if (typeof record.signature !== "string") return null;
  return record as SignedClientPortalPublishIntent;
}

function buildPublishIntentConfirmationPhrase(evidence: ClientPortalPublishIntentEvidence) {
  return `PUBLISH ${evidence.tenant.tenantSlug}/${evidence.solution.solutionSlug} TO ${evidence.release.generatedAppUrl} RELEASE ${evidence.release.releaseId} AT ${evidence.release.publishedAt} EVIDENCE ${hashAcceleratorPrimitiveValue(evidence)}`;
}

function signIntentEnvelope(value: Omit<SignedClientPortalPublishIntent, "signature">, secret: string) {
  return createHmac("sha256", secret).update(stableAcceleratorStringify(value)).digest("hex");
}

function safeEqualHex(left: string, right: string) {
  if (!/^[a-f0-9]+$/i.test(left) || !/^[a-f0-9]+$/i.test(right)) return false;
  const leftBuffer = Buffer.from(left, "hex");
  const rightBuffer = Buffer.from(right, "hex");
  return leftBuffer.length === rightBuffer.length && timingSafeEqual(leftBuffer, rightBuffer);
}

function readRequiredString(value: unknown, label: string) {
  const stringValue = readString(value);
  if (!stringValue) throw new Error(`Missing ${label}.`);
  return stringValue;
}

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}
