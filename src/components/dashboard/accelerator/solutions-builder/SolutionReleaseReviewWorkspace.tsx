"use client";

import { ArrowLeft, FileSignature, PlusCircle, Rocket, Shield } from "lucide-react";
import { useMemo, useState } from "react";
import {
  AcceleratorWorkspaceActionButton,
  AcceleratorWorkspaceActionLink,
  AcceleratorWorkspaceBuilderHeader,
  AcceleratorWorkspaceCommunitySelfServeIntentControl,
  AcceleratorWorkspaceNotice,
  AcceleratorWorkspacePublishIntentEvidenceSurface,
  AcceleratorWorkspaceReleaseProvisioningSurface,
  AcceleratorWorkspaceReleaseReviewSurface,
  AcceleratorWorkspaceStatusPill,
  type AcceleratorWorkspacePublishIntentFact,
} from "@/components/dashboard/accelerator/ui/AcceleratorWorkspacePrimitives";
import { buildSolutionPortalBlockDesignerState } from "@/lib/accelerator/workspace-pages/solution-design-model";
import { buildSolutionReleaseReviewState } from "@/lib/accelerator/workspace-pages/solution-release-model";
import type { AcceleratorSolutionDesignWorkspacePageData } from "@/lib/accelerator/workspace-pages/solutions-client-contracts";
import {
  buildCreatePortalRequestBody,
  buildPublishIntentRequestBody,
  buildPublishReleaseRequestBody,
  buildReleaseProvisioningModelFromResult,
  type CreatePortalResult,
  type PublishReleaseIntent,
  readSelectedReleaseUserIds,
  readProvisioningResult,
  type PublishReleaseProvisioningResult,
} from "./SolutionReleaseProvisioning";

export {
  buildCreatePortalRequestBody,
  buildPublishIntentRequestBody,
  buildPublishReleaseRequestBody,
  buildReleaseProvisioningModelFromResult,
  readSelectedReleaseUserIds,
  type CreatePortalResult,
  type PublishReleaseIntent,
  type PublishReleaseProvisioningResult,
} from "./SolutionReleaseProvisioning";

type ReadyDesignData = AcceleratorSolutionDesignWorkspacePageData & {
  builder: NonNullable<AcceleratorSolutionDesignWorkspacePageData["builder"]>;
  solution: NonNullable<AcceleratorSolutionDesignWorkspacePageData["solution"]>;
};

export function SolutionReleaseReviewWorkspace({ data }: { data: ReadyDesignData }) {
  const [solution, setSolution] = useState(data.solution);
  const [busy, setBusy] = useState(false);
  const [communitySelfServeConfirmed, setCommunitySelfServeConfirmed] = useState(false);
  const [publishIntent, setPublishIntent] = useState<PublishReleaseIntent | null>(null);
  const [confirmationPhrase, setConfirmationPhrase] = useState("");
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [provisioningResult, setProvisioningResult] = useState<PublishReleaseProvisioningResult | null>(null);
  const builder = useMemo(() => buildSolutionPortalBlockDesignerState({
    solution,
    tenantName: data.tenantName,
    widgets: data.availableWidgets,
  }), [data.availableWidgets, data.tenantName, solution]);
  const releaseReview = useMemo(() => buildSolutionReleaseReviewState({
    builder,
    solution,
  }), [builder, solution]);
  const requiresCommunityConfirmation = readSelectedReleaseUserIds(solution.metadata).length === 0;
  const confirmationMatches = Boolean(publishIntent && confirmationPhrase.trim() === publishIntent.confirmation.requiredPhrase);

  async function createPortal() {
    if (solution.portalId) {
      setStatusMessage("This solution already has a bound portal.");
      return;
    }
    setBusy(true);
    setPublishIntent(null);
    setConfirmationPhrase("");
    setProvisioningResult(null);
    setStatusMessage("Creating and binding tenant portal...");
    try {
      const response = await fetch(`${data.backend.apiBasePath}/${encodeURIComponent(solution.solutionSlug)}/portal`, {
        body: JSON.stringify(buildCreatePortalRequestBody({ solution, tenantSlug: data.tenantSlug })),
        headers: { "Content-Type": "application/json" },
        method: "POST",
      });
      const payload = await response.json() as { error?: string } & Partial<CreatePortalResult>;
      if (!response.ok || !payload.solution) throw new Error(payload.error ?? "Failed to create tenant portal.");
      setSolution(payload.solution);
      setStatusMessage("Tenant portal created and bound. Prepare the signed publish intent next.");
    } catch (error) {
      setStatusMessage(error instanceof Error ? error.message : "Failed to create tenant portal.");
    } finally {
      setBusy(false);
    }
  }

  async function preparePublishIntent() {
    if (!releaseReview.publishable) {
      setStatusMessage(`Release is blocked: ${releaseReview.blockingReasons.join(" ")}`);
      return;
    }
    setBusy(true);
    setPublishIntent(null);
    setConfirmationPhrase("");
    setProvisioningResult(null);
    setStatusMessage("Preparing signed production publish intent...");
    try {
      const response = await fetch(`${data.backend.apiBasePath}/${encodeURIComponent(solution.solutionSlug)}/publish-intent`, {
        body: JSON.stringify(buildPublishIntentRequestBody({
          communitySelfServeConfirmed,
          solution,
          tenantSlug: data.tenantSlug,
        })),
        headers: { "Content-Type": "application/json" },
        method: "POST",
      });
      const payload = await response.json() as {
        error?: string;
        publishIntent?: PublishReleaseIntent;
        solution?: typeof solution;
      };
      if (!response.ok || !payload.publishIntent) throw new Error(payload.error ?? "Failed to prepare publish intent.");
      if (payload.solution) setSolution(payload.solution);
      setPublishIntent(payload.publishIntent);
      setStatusMessage("Signed production publish intent prepared. Review the evidence before publishing.");
    } catch (error) {
      setStatusMessage(error instanceof Error ? error.message : "Failed to prepare publish intent.");
    } finally {
      setBusy(false);
    }
  }

  async function publishRelease() {
    if (!releaseReview.publishable) {
      setStatusMessage(`Release is blocked: ${releaseReview.blockingReasons.join(" ")}`);
      return;
    }
    if (!publishIntent || !confirmationMatches) {
      setStatusMessage("Prepare the signed publish intent and enter the matching confirmation phrase before publishing.");
      return;
    }
    setBusy(true);
    setStatusMessage("Publishing through signed accelerator.solution.publish_release intent...");
    try {
      const response = await fetch(`${data.backend.apiBasePath}/${encodeURIComponent(solution.solutionSlug)}/publish`, {
        body: JSON.stringify(buildPublishReleaseRequestBody({
          communitySelfServeConfirmed,
          confirmationPhrase,
          publishIntent,
          solution,
          tenantSlug: data.tenantSlug,
        })),
        headers: { "Content-Type": "application/json" },
        method: "POST",
      });
      const payload = await response.json() as {
        error?: string;
        solution?: typeof solution;
      } & Partial<PublishReleaseProvisioningResult>;
      if (!response.ok || !payload.solution) throw new Error(payload.error ?? "Failed to publish release.");
      setSolution(payload.solution);
      const nextProvisioningResult = readProvisioningResult(payload);
      setProvisioningResult(nextProvisioningResult);
      setPublishIntent(null);
      setConfirmationPhrase("");
      setStatusMessage(nextProvisioningResult
        ? "Release published through Temporal. Generated app, artifact, access, and sync outputs returned."
        : "Release published, but the provisioning response did not include app outputs.");
    } catch (error) {
      setProvisioningResult(null);
      setStatusMessage(error instanceof Error ? error.message : "Failed to publish release.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <AcceleratorWorkspaceBuilderHeader
        actions={(
          <>
            <AcceleratorWorkspaceActionLink href={data.stageHrefs.contracts} size="page">
              <ArrowLeft size={20} />
              Back to contracts
            </AcceleratorWorkspaceActionLink>
            <AcceleratorWorkspaceActionButton
              disabled={busy || Boolean(solution.portalId)}
              onClick={createPortal}
              size="page"
              variant="secondary"
            >
              <PlusCircle size={20} />
              Create portal
            </AcceleratorWorkspaceActionButton>
            <AcceleratorWorkspaceActionButton
              disabled={busy || !releaseReview.publishable || (requiresCommunityConfirmation && !communitySelfServeConfirmed)}
              onClick={preparePublishIntent}
              size="page"
              variant={publishIntent ? "secondary" : "primary"}
            >
              <FileSignature size={20} />
              Prepare signed intent
            </AcceleratorWorkspaceActionButton>
            <AcceleratorWorkspaceActionButton
              disabled={busy || !releaseReview.publishable || !confirmationMatches}
              onClick={publishRelease}
              size="page"
              variant="primary"
            >
              <Rocket size={20} />
              Publish release v1
            </AcceleratorWorkspaceActionButton>
          </>
        )}
        breadcrumbs={["Solutions"]}
        scopeIcon={<Shield size={16} />}
        scopeLabel="Superadmin"
        status={<AcceleratorWorkspaceStatusPill size="table">{statusLabel(solution.status)} {"->"} v1</AcceleratorWorkspaceStatusPill>}
        title={solution.title}
      />
      <AcceleratorWorkspaceCommunitySelfServeIntentControl
        checked={communitySelfServeConfirmed}
        onCheckedChange={setCommunitySelfServeConfirmed}
      >
        Enable community self-serve access: any authenticated user with this release-scoped app URL can activate
        viewer tenant membership and a can_read portal_object relationship for this portal. No domain allowlist or
        operator approval gate is enforced by this release.
      </AcceleratorWorkspaceCommunitySelfServeIntentControl>
      {publishIntent ? (
        <PublishIntentPanel
          confirmationPhrase={confirmationPhrase}
          intent={publishIntent}
          setConfirmationPhrase={setConfirmationPhrase}
        />
      ) : null}
      <AcceleratorWorkspaceReleaseReviewSurface model={releaseReview} />
      {!releaseReview.publishable ? (
        <AcceleratorWorkspaceNotice>
          Release blocked: {releaseReview.blockingReasons.join(" ")}
        </AcceleratorWorkspaceNotice>
      ) : null}
      {provisioningResult ? <ProvisioningResultPanel result={provisioningResult} /> : null}
      {statusMessage ? <AcceleratorWorkspaceNotice>{statusMessage}</AcceleratorWorkspaceNotice> : null}
    </>
  );
}

function statusLabel(status: string) {
  return status.charAt(0).toUpperCase() + status.slice(1);
}

function PublishIntentPanel({
  confirmationPhrase,
  intent,
  setConfirmationPhrase,
}: {
  confirmationPhrase: string;
  intent: PublishReleaseIntent;
  setConfirmationPhrase: (value: string) => void;
}) {
  return (
    <AcceleratorWorkspacePublishIntentEvidenceSurface
      confirmationPhrase={confirmationPhrase}
      connectorFacts={buildPublishIntentConnectorFacts(intent)}
      facts={buildPublishIntentFacts(intent)}
      onConfirmationPhraseChange={setConfirmationPhrase}
      requiredPhrase={intent.confirmation.requiredPhrase}
    />
  );
}

function buildPublishIntentFacts(intent: PublishReleaseIntent): AcceleratorWorkspacePublishIntentFact[] {
  return [
    { label: "Tenant", value: `${intent.evidence.tenant.tenantName ?? intent.evidence.tenant.tenantSlug} / ${intent.evidence.tenant.tenantSlug} / ${intent.evidence.tenant.tenantId}` },
    { label: "Operator", value: `${intent.evidence.operator.email ?? intent.evidence.operator.platformAdminUserId} / ${intent.evidence.operator.platformAdminUserId}` },
    { label: "Session fingerprint", value: intent.evidence.operator.sessionFingerprint },
    { label: "Portal", value: `${intent.evidence.portal.name ?? intent.evidence.portal.portalId} / ${intent.evidence.portal.portalId}` },
    { label: "Release diff", value: `${intent.evidence.solution.currentStatus} -> ${intent.evidence.release.expectedDraftStatus}` },
    { label: "Expected runtime", value: intent.evidence.release.expectedRuntimeState },
    { label: "Release ID", value: intent.evidence.release.releaseId },
    { label: "Published at", value: intent.evidence.release.publishedAt },
    { label: "Release input hash", value: intent.evidence.release.releaseInputHash },
    { label: "Blueprint hash", value: intent.evidence.release.blueprintHash },
    { label: "Access mode", value: `${intent.evidence.access.mode} / ${intent.evidence.access.selectedUserCount} selected users / selected hash ${intent.evidence.access.selectedUserIdsHash ?? "none"}` },
    { label: "Granted tenant role", value: intent.evidence.access.grantedTenantRole ?? "none" },
    { label: "Required relationship", value: formatRelationship(intent) },
    { label: "Self-join scope", value: intent.evidence.access.selfJoinScope ?? "disabled" },
    { label: "Tenant admission", value: formatTenantAdmission(intent) },
    { label: "Access policy hash", value: intent.evidence.access.accessPolicyHash ?? "none" },
    { label: "Connector binding hash", value: intent.evidence.connectorReadiness.connectorBindingHash ?? "no hash" },
    { label: "App entrypoint", value: intent.evidence.release.generatedAppUrl },
    { label: "Release URL scope", value: intent.evidence.release.generatedAppUrlScope },
    { label: "Evidence hash", value: intent.evidenceHash },
    { label: "Expires at", value: intent.expiresAt },
    { label: "Intent ID", value: intent.intentId },
    { label: "Signature", value: intent.signature },
  ];
}

function buildPublishIntentConnectorFacts(intent: PublishReleaseIntent): AcceleratorWorkspacePublishIntentFact[] {
  return intent.evidence.connectorReadiness.bindings.map((binding) => ({
    label: binding.displayName,
    value: `${binding.bindingId} / ${binding.sourceKind} / ${binding.connectionState} / ${binding.primitiveRoute}`,
  }));
}

function formatRelationship(intent: PublishReleaseIntent) {
  const relationship = intent.evidence.access.requiredRelationship;
  if (!relationship) return "none";
  return `${relationship.relation} ${relationship.objectType}:${relationship.objectId}`;
}

function formatTenantAdmission(intent: PublishReleaseIntent) {
  const admission = intent.evidence.access.tenantAdmission;
  if (!admission) return "not specified";
  return [
    `createsTenantMembership=${String(admission.activationCreatesTenantMembership)}`,
    `requiresExistingTenantMembership=${String(admission.existingTenantMembershipRequiredBeforeActivation)}`,
    `domainAllowlist=${String(admission.domainAllowlistEnforced)}`,
    `operatorApproval=${String(admission.operatorApprovalRequired)}`,
  ].join(" / ");
}

function ProvisioningResultPanel({ result }: { result: PublishReleaseProvisioningResult }) {
  return (
    <AcceleratorWorkspaceReleaseProvisioningSurface model={buildReleaseProvisioningModelFromResult(result)} />
  );
}
