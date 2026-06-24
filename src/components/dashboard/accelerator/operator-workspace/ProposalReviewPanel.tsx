"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { PathwaiButton, PathwaiButtonRow, PathwaiFrame, PathwaiTag } from "@/components/pathwai";
import type { OperatorWorkspaceFounderDetail } from "@/lib/accelerator/operator-workspace";
import { pathwaiStyle } from "@/lib/design-system/pathwai/style";
import { pathwaiTypographyTokens as T } from "@/lib/design-system/typography/tokens";
import { resolvePortfolioProposalApprovalRequirement } from "@/lib/accelerator/trust-policy";
import { formatTimestamp } from "./format";
import { OperatorWorkspaceCardButton, OperatorWorkspacePanel, OperatorWorkspaceSurfaceHeader, OperatorWorkspaceTextarea } from "./PathwaiOperatorWorkspacePrimitives";

export default function ProposalReviewPanel({ detail }: { detail: OperatorWorkspaceFounderDetail | null }) {
  const router = useRouter();
  const proposals = useMemo(() => detail?.proposals.filter((proposal) => proposal.status === "proposed" || proposal.status === "edited") ?? [], [detail?.proposals]);
  const [selectedProposalId, setSelectedProposalId] = useState<string | null>(proposals[0]?.id ?? null);
  const [draftValues, setDraftValues] = useState<Record<string, string>>({});
  const [submittingAction, setSubmittingAction] = useState<"approve" | "reject" | "save_edit" | "defer" | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  useEffect(() => {
    const fallbackProposalId = proposals[0]?.id ?? null;
    if (!selectedProposalId || !proposals.some((proposal) => proposal.id === selectedProposalId)) setSelectedProposalId(fallbackProposalId);
  }, [proposals, selectedProposalId]);

  useEffect(() => {
    setStatusMessage(null);
    setDraftValues({});
  }, [selectedProposalId]);

  const selectedProposal = proposals.find((proposal) => proposal.id === selectedProposalId) ?? proposals[0] ?? null;
  const approvalRequirement = selectedProposal ? resolvePortfolioProposalApprovalRequirement(selectedProposal) : null;
  const canOperatorApprove = approvalRequirement !== "founder_review_required" && approvalRequirement !== "dual_review_required" && approvalRequirement !== "forbidden";

  async function submitAction(action: "approve" | "reject" | "save_edit" | "defer") {
    if (!detail || !selectedProposal) return;
    setSubmittingAction(action);
    setStatusMessage(null);
    try {
      const response = await fetch(`/api/accelerator/portals/${detail.portalId}/proposals/review`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          proposalId: selectedProposal.id,
          changes: selectedProposal.changes.map((change) => ({ draftKey: change.draftKey, canonicalPath: change.canonicalPath, proposedValue: draftValues[`${change.draftKey}:${change.canonicalPath}`] ?? change.proposedValue })),
        }),
      });
      const payload = await response.json().catch(() => null) as { error?: string } | null;
      if (!response.ok) throw new Error(payload?.error ?? "Failed to review proposal.");
      setStatusMessage(action === "approve" ? "Proposal approved. Refreshing workspace..." : action === "reject" ? "Proposal rejected. Refreshing workspace..." : action === "save_edit" ? "Proposal edits saved. Refreshing workspace..." : "Proposal deferred for later follow-up.");
      router.refresh();
    } catch (error) {
      setStatusMessage(error instanceof Error ? error.message : "Failed to review proposal.");
    } finally {
      setSubmittingAction(null);
    }
  }

  if (!detail || proposals.length === 0 || !selectedProposal) {
    return <OperatorWorkspacePanel padding="18px"><OperatorWorkspaceSurfaceHeader label="Pending proposal review" detail="Select a founder with active proposals to review them here." /></OperatorWorkspacePanel>;
  }

  return (
    <OperatorWorkspacePanel padding="18px">
      <OperatorWorkspaceSurfaceHeader label="Pending proposal review" detail="Operator review stays explicit and flows through the shared portfolio/controller mutation path." />
      <div style={{ display: "grid", gap: 10 }}>
        {proposals.map((proposal) => (
          <OperatorWorkspaceCardButton key={proposal.id} selected={proposal.id === selectedProposal.id} onClick={() => setSelectedProposalId(proposal.id)}>
            <div style={{ display: "grid", gap: 8 }}>
              <div style={{ color: pathwaiStyle.palette.text, ...T.cardTitle, fontSize: 18 }}>{proposal.summary}</div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                <PathwaiTag tone="neutral">{proposal.widgetIds.join(", ")}</PathwaiTag>
                <PathwaiTag tone="neutral">{formatTimestamp(proposal.createdAt)}</PathwaiTag>
              </div>
            </div>
          </OperatorWorkspaceCardButton>
        ))}
      </div>

      <PathwaiFrame tone="soft" style={{ padding: "16px", display: "grid", gap: 12 }}>
        <div style={{ color: pathwaiStyle.palette.textMuted, ...T.cardBody }}>{selectedProposal.summary}</div>
        <div style={{ display: "grid", gap: 12 }}>
          {selectedProposal.changes.map((change) => {
            const key = `${change.draftKey}:${change.canonicalPath}`;
            return (
              <PathwaiFrame key={key} tone="surface" style={{ padding: "14px", display: "grid", gap: 8 }}>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                  <PathwaiTag tone="neutral">{change.widgetId ?? "portfolio"}</PathwaiTag>
                  <PathwaiTag tone="neutral">{change.canonicalPath}</PathwaiTag>
                </div>
                <div style={{ color: pathwaiStyle.palette.textMuted, ...T.cardBody }}>Before: {change.previousValue ?? "Empty"}</div>
                <label style={{ display: "grid", gap: 6 }}>
                  <span style={{ color: pathwaiStyle.palette.textSoft, ...T.monoLabel }}>Proposed value</span>
                  <OperatorWorkspaceTextarea value={draftValues[key] ?? change.proposedValue ?? ""} onChange={(event) => setDraftValues((current) => ({ ...current, [key]: event.target.value }))} style={{ minHeight: 84 }} />
                </label>
              </PathwaiFrame>
            );
          })}
        </div>
      </PathwaiFrame>

      <PathwaiButtonRow gap={8}>
        {[
          ...(canOperatorApprove ? [{ id: "approve" as const, label: "Approve", colorway: "dark" as const }] : []),
          { id: "reject" as const, label: "Reject", colorway: "surface" as const },
          { id: "save_edit" as const, label: "Save edit", colorway: "accent" as const },
          { id: "defer" as const, label: "Defer", colorway: "surface" as const },
        ].map((action) => <PathwaiButton key={action.id} colorway={action.colorway} size="compact" onClick={() => void submitAction(action.id)} disabled={Boolean(submittingAction)}>{submittingAction === action.id ? "Working..." : action.label}</PathwaiButton>)}
      </PathwaiButtonRow>

      {!canOperatorApprove ? <StatusFrame tone="warningSoft" message="This proposal now requires founder confirmation before it can be published." /> : null}
      {statusMessage ? <StatusFrame tone="accentSoft" message={statusMessage} /> : null}
    </OperatorWorkspacePanel>
  );
}

function StatusFrame({ message, tone }: { message: string; tone: "accentSoft" | "warningSoft" }) {
  return <PathwaiFrame tone={tone} style={{ padding: "14px" }}><div style={{ color: pathwaiStyle.palette.textMuted, ...T.cardBody }}>{message}</div></PathwaiFrame>;
}
