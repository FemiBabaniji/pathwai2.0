import type { AcceleratorSolutionEditorPayload } from "@/lib/accelerator/workspace-pages/solutions-client-contracts";

export type PublishReleaseProvisioningResult = {
  generatedAppUrl: string;
  generatedAppHref: string;
  tenantPortal: {
    portalId: string;
    name: string | null;
    slug: string | null;
    phase: string | null;
    url: string | null;
  } | null;
  portalInstance: {
    portalInstanceId: string;
    portalId: string;
    runtimeState: string;
    selectedUserCount: number;
    blueprintReleaseId: string;
  } | null;
  portalApp: {
    appId: string;
    blueprintReleaseId: string;
    selectedUserCount: number;
    setupPrimitive: string | null;
    ingestionPrimitive: string | null;
  } | null;
  temporal: {
    workflowId: string;
    runId: string | null;
    workflowType: string;
    taskQueue: string;
    started?: boolean;
    attached?: boolean;
    attachedExecution?: unknown;
  };
  dataSources: readonly {
    mappingId: string;
    sourceKind: string;
    displayName: string;
    connectionState: string;
    widgetRequirementCount: number;
    [key: string]: unknown;
  }[];
  packageArtifact: {
    artifactId: string;
    objectStoreKey: string;
    objectStoreUri: string;
    archiveSha256: string;
    archiveMediaType: string;
    archiveByteLength: number;
    storageProvider: string;
    storageStatus: string;
  } | null;
  memberAccess: {
    mode: string;
    productionReady: boolean;
    invitationCount: number;
    membershipCount: number;
    relationshipTupleCount: number;
    skippedCount: number;
    failedCount: number;
    jobResults?: readonly {
      accessJobId?: string;
      jobKind?: string;
      targetUserId?: string;
      status?: string;
      reason?: string | null;
    }[];
  } | null;
  sharedWidgetSync: {
    status: string;
    result?: { queuedWidgetCount?: number; queuedAt?: string } | null;
    persistedCounts: {
      artifacts: number;
      memberAccessJobs: number;
      sharedWidgetSyncJobs: number;
    } | null;
    jobs: readonly unknown[] | { count?: number };
  } | null;
  negationAudit: {
    productionReady: boolean;
    blockingWeaknesses: readonly { id: string; weakness: string }[];
  } | null;
};

export type PublishReleaseIntent = {
  schema: "accelerator.super_admin.client_portal_publish_intent";
  version: 1;
  intentId: string;
  createdAt: string;
  expiresAt: string;
  evidenceHash: string;
  evidence: {
    tenant: { tenantId: string; tenantSlug: string; tenantName: string | null };
    operator: { platformAdminUserId: string; email: string | null; provider: string | null; sessionFingerprint: string; writeUserId: string | null };
    solution: { solutionId: string; solutionSlug: string; title: string; currentStatus: string; expectedUpdatedAt: string | null };
    portal: { portalId: string; name: string | null; slug: string | null };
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
      mode: string;
      selectedUserCount: number;
      selectedUserIdsHash: string | null;
      communitySelfServeConfirmed: boolean;
      grantedTenantRole?: "viewer" | null;
      requiredRelationship?: { relation: string; objectType: string; objectId: string };
      selfJoinScope?: "disabled" | "authenticated_release_url_activation";
      tenantAdmission?: {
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
      bindings: readonly { bindingId: string; sourceKind: string; displayName: string; connectionState: string; primitiveRoute: string }[];
    };
  };
  confirmation: { requiredPhrase: string };
  signature: string;
};

export type CreatePortalResult = {
  solution: AcceleratorSolutionEditorPayload;
  tenantPortal: {
    portalId: string;
    name: string | null;
    slug: string | null;
    phase: string | null;
  } | null;
};
