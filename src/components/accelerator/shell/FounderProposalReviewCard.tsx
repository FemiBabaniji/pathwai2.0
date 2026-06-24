"use client";

import { useMemo, useState } from "react";
import { Check, ChevronDown, ChevronRight } from "lucide-react";
import { InlineDots } from "@/components/accelerator/loading";
import { cn } from "@/lib/utils";
import {
  summarizeFounderWidgetLabel,
  type FounderEditableWidgetId,
} from "@/lib/accelerator/founder-profile-draft";
import {
  resolvePortfolioProposalEvidence,
} from "@/lib/accelerator/portfolio/proposal-evidence";
import { truncatePortfolioCopy } from "@/lib/accelerator/portfolio/schema";
import {
  WidgetEditorField,
  WidgetEditorTextarea,
} from "./FounderWidgetEditorPrimitives";
import { useFounderPortalEditing } from "./FounderPortalEditingContext";

type DraftProposalChange = {
  draftKey: string;
  canonicalPath: string;
  proposedValue: string | null;
};

type ProposalWidgetGroup = {
  widgetId: FounderEditableWidgetId;
  label: string;
  changeIndexes: number[];
};

const FIELD_LABEL_OVERRIDES: Record<string, string> = {
  foundername: "Founder name",
  founderrole: "Founder role",
  founderlocation: "Location",
  founderimageurl: "Profile image",
  founderidentitygradientkey: "Identity style",
  founderphone: "Phone",
  founderlink: "Founder link",
  founderemail: "Email",
  founderbio: "Founder bio",
  startupname: "Startup name",
  startuplogourl: "Startup logo",
  startupstage: "Stage",
  revenuestatus: "Revenue status",
  startuponeliner: "One-liner",
  startupwebsite: "Website",
  startupbusinessmodel: "Business model",
  startupindustries: "Industries",
  startuplinkedin: "LinkedIn",
  startupinstagram: "Instagram",
  startuptwitter: "Twitter",
  pitchsummary: "Pitch summary",
  strengths: "Strengths",
  growthareas: "Growth areas",
  opentoselections: "Open To",
  supportareas: "Support areas",
  supportquestions: "Support questions",
  mentorexpertise: "Mentor expertise",
  qualitiessought: "Qualities sought",
  qualitiescontext: "Qualities context",
  personaldevelopmentgoals: "Development goals",
  programgoals: "Program goals",
  programmilestones: "Milestones",
  scheduleurl: "Schedule link",
};

function buildDraftChanges(
  proposal: NonNullable<ReturnType<typeof useFounderPortalEditing>["pendingProposal"]>,
) {
  return proposal.changes.map((change) => ({
    draftKey: change.draftKey,
    canonicalPath: change.canonicalPath,
    proposedValue: change.proposedValue ?? "",
  }));
}

function hasUnsavedEdits(
  proposal: NonNullable<ReturnType<typeof useFounderPortalEditing>["pendingProposal"]>,
  draftChanges: readonly DraftProposalChange[],
) {
  if (proposal.changes.length !== draftChanges.length) return true;

  return draftChanges.some((change, index) => {
    const current = proposal.changes[index];
    return current?.draftKey !== change.draftKey
      || current?.canonicalPath !== change.canonicalPath
      || (current?.proposedValue ?? "") !== (change.proposedValue ?? "");
  });
}

function asRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
}

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function readStringArray(value: unknown) {
  return Array.isArray(value)
    ? value.filter((entry): entry is string => typeof entry === "string" && entry.trim().length > 0)
    : [];
}

function readConfidence(value: unknown) {
  if (typeof value !== "number" || !Number.isFinite(value)) return null;
  return Math.max(0, Math.min(1, value > 1 && value <= 100 ? value / 100 : value));
}

function formatStatus(status: string) {
  switch (status) {
    case "edited":
      return "edited";
    case "confirmed":
      return "confirmed";
    case "rejected":
      return "dismissed";
    case "reverted":
      return "reverted";
    default:
      return "proposed";
  }
}

function humanizeCanonicalPath(canonicalPath: string) {
  const lastSegment = canonicalPath.split(".").filter(Boolean).pop() ?? canonicalPath;
  const normalizedKey = lastSegment.replace(/[^a-z0-9]/gi, "").toLowerCase();
  const override = FIELD_LABEL_OVERRIDES[normalizedKey];
  if (override) return override;

  const spaced = lastSegment
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[_-]+/g, " ")
    .trim();
  if (!spaced) return "Field";

  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

function buildCollapsedPreview(values: ReadonlyArray<string>) {
  const compact = values.map((value) => value.trim()).filter(Boolean);
  if (compact.length === 0) return "No visible field changes yet.";
  if (compact.length === 1) return compact[0] as string;
  return `${compact[0]} and ${compact.length - 1} more`;
}

function buildValuePreview(value: string | null | undefined, fallback: string) {
  const trimmed = (value ?? "").trim();
  if (!trimmed) return fallback;
  return truncatePortfolioCopy(trimmed, 220);
}

function buildEvidencePreview(args: {
  excerpt: string | null;
  supportingNote: string | null;
  title: string | null;
}) {
  const source = args.supportingNote ?? args.excerpt ?? args.title;
  return source ? truncatePortfolioCopy(source, 220) : null;
}

function buildConfidenceLabel(confidence: number | null) {
  if (confidence === null) return null;
  if (confidence >= 0.82) return "High confidence";
  if (confidence >= 0.66) return "Clear signal";
  return "Needs a quick look";
}

function buildDigestSummary(proposal: NonNullable<ReturnType<typeof useFounderPortalEditing>["pendingProposal"]>) {
  const metadata = asRecord(proposal.metadata);
  return readString(metadata.digestSummary) ?? proposal.activitySummary ?? null;
}

function buildExtractedFacts(proposal: NonNullable<ReturnType<typeof useFounderPortalEditing>["pendingProposal"]>) {
  const metadata = asRecord(proposal.metadata);
  return readStringArray(metadata.extractedFacts).slice(0, 3);
}

function buildTargetRationale(proposal: NonNullable<ReturnType<typeof useFounderPortalEditing>["pendingProposal"]>) {
  const metadata = asRecord(proposal.metadata);
  return readString(metadata.targetWidgetRationale);
}

function buildProposalConfidence(proposal: NonNullable<ReturnType<typeof useFounderPortalEditing>["pendingProposal"]>) {
  const metadata = asRecord(proposal.metadata);
  return readConfidence(metadata.confidence);
}

export function FounderProposalReviewCard() {
  const founderEditing = useFounderPortalEditing();
  const proposal = founderEditing.pendingProposal;
  const sourceSubmission = founderEditing.pendingContextSubmission;
  if (!proposal) return null;

  return (
    <FounderProposalReviewCardContent
      key={proposal.id}
      founderEditing={founderEditing}
      proposal={proposal}
      sourceSubmission={sourceSubmission && proposal.sourceSubmissionId === sourceSubmission.id ? sourceSubmission : null}
    />
  );
}

function FounderProposalReviewCardContent({
  founderEditing,
  proposal,
  sourceSubmission,
}: {
  founderEditing: ReturnType<typeof useFounderPortalEditing>;
  proposal: NonNullable<ReturnType<typeof useFounderPortalEditing>["pendingProposal"]>;
  sourceSubmission: ReturnType<typeof useFounderPortalEditing>["pendingContextSubmission"] | null;
}) {
  const proposalReviewV2Enabled = founderEditing.isFeatureEnabled("proposal_review_v2");
  const confirmVariant = founderEditing.getExperimentVariant("proposal_confirm_cta");
  const [editing, setEditing] = useState(proposal.status === "edited");
  const [draftChanges, setDraftChanges] = useState<DraftProposalChange[]>(() => buildDraftChanges(proposal));
  const [selectedWidgetIds, setSelectedWidgetIds] = useState<FounderEditableWidgetId[]>(() => [...proposal.widgetIds]);
  const [expandedWidgetIds, setExpandedWidgetIds] = useState<FounderEditableWidgetId[]>(() => (
    proposal.status === "edited" ? [...proposal.widgetIds] : proposal.widgetIds.slice(0, 1)
  ));
  const widgetLabels = useMemo(() => (
    proposal?.widgetIds.map((widgetId) => summarizeFounderWidgetLabel(widgetId)) ?? []
  ), [proposal]);
  const evidence = useMemo(() => (
    proposal ? resolvePortfolioProposalEvidence({
      proposal,
      submission: sourceSubmission,
    }) : null
  ), [proposal, sourceSubmission]);
  const widgetGroups = useMemo(() => {
    if (!proposal) return [] as ProposalWidgetGroup[];

    const groups = new Map<FounderEditableWidgetId, ProposalWidgetGroup>();
    proposal.changes.forEach((change, index) => {
      if (!change.widgetId) return;
      const existing = groups.get(change.widgetId);
      if (existing) {
        existing.changeIndexes.push(index);
        return;
      }

      groups.set(change.widgetId, {
        widgetId: change.widgetId,
        label: summarizeFounderWidgetLabel(change.widgetId),
        changeIndexes: [index],
      });
    });

    return proposal.widgetIds
      .map((widgetId) => groups.get(widgetId))
      .filter((group): group is ProposalWidgetGroup => Boolean(group));
  }, [proposal]);

  const digestSummary = buildDigestSummary(proposal);
  const extractedFacts = buildExtractedFacts(proposal);
  const targetRationale = buildTargetRationale(proposal);
  const confidenceLabel = buildConfidenceLabel(buildProposalConfidence(proposal));
  const evidencePreview = evidence ? buildEvidencePreview({
    excerpt: evidence.excerpt,
    supportingNote: evidence.supportingNote,
    title: evidence.title,
  }) : null;

  const unsavedEdits = hasUnsavedEdits(proposal, draftChanges);
  const isConfirmed = proposal.status === "confirmed";
  const supportsPartialApproval = proposal.widgetIds.length > 1
    && proposal.changes.length > 0
    && proposal.changes.every((change) => Boolean(change.widgetId));
  const confirmableWidgetIds = supportsPartialApproval
    ? selectedWidgetIds.filter((widgetId) => proposal.widgetIds.includes(widgetId))
    : proposal.widgetIds;
  const confirmLabel = !proposalReviewV2Enabled
    ? "Confirm"
    : confirmVariant === "publish_changes"
      ? "Publish changes"
      : "Confirm profile update";
  const confirmActionLabel = supportsPartialApproval
    && confirmableWidgetIds.length > 0
    && confirmableWidgetIds.length < proposal.widgetIds.length
    ? `Confirm ${confirmableWidgetIds.length} widget${confirmableWidgetIds.length === 1 ? "" : "s"}`
    : confirmLabel;

  return (
    <div className="rounded-[10px] border border-[rgba(27,27,24,0.08)] bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <div className="text-[10.5px] font-medium uppercase tracking-[0.04em] text-[#87857C]">
              Ready to review
            </div>
            <div className="rounded-full border border-[rgba(27,27,24,0.08)] bg-[#F6F5F2] px-2.5 py-1 text-[11px] font-medium text-[#1B1B18]">
              {formatStatus(proposal.status)}
            </div>
            {confidenceLabel ? (
              <div className="rounded-full border border-[rgba(27,27,24,0.08)] bg-white px-2.5 py-1 text-[11px] font-medium text-[#87857C]">
                {confidenceLabel}
              </div>
            ) : null}
          </div>

          <div className="mt-2 text-[18px] font-medium tracking-[-0.02em] text-[#1B1B18]">
            {proposal.summary}
          </div>

          {(digestSummary || widgetLabels.length > 0) ? (
            <div className="mt-2 text-[13px] leading-6 text-[#87857C]">
              {digestSummary ?? (widgetLabels.length > 0
                ? `Prepared for ${widgetLabels.join(", ")}.`
                : "Prepared for review.")}
            </div>
          ) : null}
        </div>

        {proposal.changes.length > 0 ? (
          <div className="rounded-full border border-[rgba(27,27,24,0.08)] bg-[#F6F5F2] px-3 py-1.5 text-[12px] font-medium text-[#1B1B18]">
            {proposal.changes.length} change{proposal.changes.length === 1 ? "" : "s"}
          </div>
        ) : null}
      </div>

      <div className="mt-4 space-y-3">
        {evidence ? (
          <div className="rounded-[8px] border border-[rgba(27,27,24,0.08)] bg-[#FBFBFA] px-4 py-4">
            <div className="text-[10.5px] font-medium uppercase tracking-[0.04em] text-[#87857C]">
              Source evidence
            </div>

            <div className="mt-2 flex flex-wrap items-center gap-2">
              <div className="rounded-full border border-[rgba(27,27,24,0.08)] bg-white px-2.5 py-1 text-[11px] font-medium text-[#1B1B18]">
                {evidence.label}
              </div>
              {evidence.documentClassificationLabel ? (
                <div className="rounded-full border border-[rgba(27,27,24,0.08)] bg-white px-2.5 py-1 text-[11px] font-medium text-[#8E5A12]">
                  {evidence.documentClassificationLabel}
                </div>
              ) : null}
              {evidence.fileRef ? (
                <a
                  href={evidence.fileRef}
                  target="_blank"
                  rel="noreferrer"
                  className="text-[11px] font-medium text-[#1B1B18] underline-offset-2 hover:underline"
                >
                  Open source
                </a>
              ) : null}
            </div>

            {evidence.title ? (
              <div className="mt-3 text-[14px] font-medium tracking-[-0.01em] text-[#1B1B18]">
                {evidence.title}
              </div>
            ) : null}

            {evidence.excerpt ? (
              <div className="mt-2 text-[13px] leading-6 text-[#46443E]">
                {evidence.excerpt}
              </div>
            ) : null}

            {evidence.supportingNote ? (
              <div className="mt-2 text-[12px] leading-5 text-[#87857C]">
                <span className="font-medium text-[#1B1B18]">Founder note:</span> {evidence.supportingNote}
              </div>
            ) : null}

            {evidence.extracted ? (
              <div className="mt-2 text-[11px] leading-5 text-[#87857C]">
                AI used extracted source material from this submission.
              </div>
            ) : null}

            {!evidence.excerpt && !evidence.supportingNote && evidencePreview ? (
              <div className="mt-2 text-[13px] leading-6 text-[#46443E]">
                {evidencePreview}
              </div>
            ) : null}
          </div>
        ) : null}

        {(extractedFacts.length > 0 || targetRationale) ? (
          <div className="rounded-[8px] border border-[rgba(27,27,24,0.08)] bg-white px-4 py-4">
            <div className="text-[10.5px] font-medium uppercase tracking-[0.04em] text-[#87857C]">
              Pathwai understood
            </div>

            {extractedFacts.length > 0 ? (
              <div className="mt-3 flex flex-wrap gap-2">
                {extractedFacts.map((fact) => (
                  <div
                    key={fact}
                    className="rounded-full border border-[rgba(27,27,24,0.08)] bg-[#F6F5F2] px-3 py-1.5 text-[11px] font-medium text-[#46443E]"
                  >
                    {truncatePortfolioCopy(fact, 84)}
                  </div>
                ))}
              </div>
            ) : null}

            {targetRationale ? (
              <div className="mt-3 text-[13px] leading-6 text-[#87857C]">
                {targetRationale}
              </div>
            ) : null}
          </div>
        ) : null}
      </div>

      {proposal.changes.length > 0 ? (
        <div className="mt-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-[10.5px] font-medium uppercase tracking-[0.04em] text-[#87857C]">
              Suggested changes
            </div>
            {supportsPartialApproval ? (
              <div className="text-[11px] text-[#87857C]">
                Choose what goes live.
              </div>
            ) : null}
          </div>

          {widgetGroups.length > 0 ? widgetGroups.map((group, groupIndex) => {
            const expanded = editing
              || widgetGroups.length === 1
              || expandedWidgetIds.includes(group.widgetId);
            const included = selectedWidgetIds.includes(group.widgetId);
            const changeLabels = group.changeIndexes.map((index) => {
              const change = proposal.changes[index];
              return change ? humanizeCanonicalPath(change.canonicalPath) : "";
            });

            return (
              <div
                key={group.widgetId}
                className="overflow-hidden rounded-[8px] border border-[rgba(27,27,24,0.08)] bg-[#FBFBFA]"
              >
                <div className="flex items-start justify-between gap-3 px-4 py-4">
                  <button
                    type="button"
                    onClick={() => setExpandedWidgetIds((current) => (
                      current.includes(group.widgetId)
                        ? current.filter((widgetId) => widgetId !== group.widgetId)
                        : [...current, group.widgetId]
                    ))}
                    className="flex min-w-0 flex-1 items-start gap-3 text-left"
                    aria-expanded={expanded}
                  >
                    <div className="mt-0.5 text-[#8A847C]">
                      {expanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                    </div>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <div className="text-[14px] font-medium tracking-[-0.02em] text-[#1B1B18]">
                          {group.label}
                        </div>
                        {groupIndex === 0 ? (
                          <div className="rounded-full border border-[rgba(27,27,24,0.08)] bg-white px-2.5 py-1 text-[11px] font-medium text-[#87857C]">
                            Primary
                          </div>
                        ) : null}
                        <div className="rounded-full border border-[rgba(27,27,24,0.08)] bg-white px-2.5 py-1 text-[11px] font-medium text-[#87857C]">
                          {group.changeIndexes.length} change{group.changeIndexes.length === 1 ? "" : "s"}
                        </div>
                      </div>

                      {!expanded ? (
                        <div className="mt-1 text-[12.5px] leading-5 text-[#87857C]">
                          {buildCollapsedPreview(changeLabels)}
                        </div>
                      ) : null}
                    </div>
                  </button>

                  {supportsPartialApproval ? (
                    <label
                      className={cn(
                        "inline-flex cursor-pointer items-center gap-2 rounded-full border px-3 py-2 text-sm font-semibold transition",
                        included
                          ? "border-[#111215] bg-[#F3F1EB] text-[#111215]"
                          : "border-[#D8D7D1] bg-white text-[#6E6A64] hover:border-[#BDB9B1] hover:text-[#111215]",
                      )}
                    >
                      <input
                        type="checkbox"
                        aria-label={`Confirm ${group.label}`}
                        checked={included}
                        onChange={() => setSelectedWidgetIds((current) => (
                          included
                            ? current.filter((widgetId) => widgetId !== group.widgetId)
                            : [...current, group.widgetId].filter((widgetId, index, collection) => (
                                collection.indexOf(widgetId) === index
                              ))
                        ))}
                        className="sr-only"
                      />
                      {included ? <Check size={14} /> : null}
                      <span>{included ? "Included" : "Skip"}</span>
                    </label>
                  ) : null}
                </div>

                {expanded ? (
                  <div className="border-t border-[#ECEDE8] px-4 py-4">
                    <div className="space-y-3">
                      {group.changeIndexes.map((index) => {
                        const change = proposal.changes[index];
                        if (!change) return null;

                        return (
                          <div
                            key={`${change.draftKey}:${change.canonicalPath}`}
                            className="rounded-[8px] border border-[rgba(27,27,24,0.08)] bg-white px-4 py-4"
                          >
                            <div className="text-[10.5px] font-medium uppercase tracking-[0.04em] text-[#87857C]">
                              {humanizeCanonicalPath(change.canonicalPath)}
                            </div>

                            {editing && !isConfirmed ? (
                              <div className="mt-3">
                                <WidgetEditorField label="Draft value">
                                  <WidgetEditorTextarea
                                    value={draftChanges[index]?.proposedValue ?? ""}
                                    onChange={(event) => {
                                      const nextValue = event.target.value;
                                      setDraftChanges((current) => current.map((item, currentIndex) => (
                                        currentIndex === index
                                          ? {
                                              ...item,
                                              proposedValue: nextValue,
                                            }
                                          : item
                                      )));
                                    }}
                                    className="min-h-[112px]"
                                  />
                                </WidgetEditorField>
                              </div>
                            ) : (
                              <div className="mt-3 grid gap-3 md:grid-cols-2">
                                <div className="rounded-[8px] border border-[rgba(27,27,24,0.08)] bg-[#FBFBFA] px-3 py-3">
                                  <div className="text-[10.5px] font-medium uppercase tracking-[0.04em] text-[#87857C]">
                                    Current
                                  </div>
                                  <div className="mt-2 whitespace-pre-line text-[12.5px] leading-6 text-[#87857C]">
                                    {buildValuePreview(change.previousValue, "No published value yet.")}
                                  </div>
                                </div>

                                <div className="rounded-[8px] border border-[rgba(27,27,24,0.08)] bg-white px-3 py-3">
                                  <div className="text-[10.5px] font-medium uppercase tracking-[0.04em] text-[#87857C]">
                                    Draft
                                  </div>
                                  <div className="mt-2 whitespace-pre-line text-[12.5px] leading-6 text-[#1B1B18]">
                                    {buildValuePreview(change.proposedValue, "Clear this field.")}
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ) : null}
              </div>
            );
          }) : proposal.changes.map((change, index) => (
            <div
              key={`${change.draftKey}:${change.canonicalPath}`}
              className="rounded-[8px] border border-[rgba(27,27,24,0.08)] bg-[#FBFBFA] px-4 py-4"
            >
              <div className="text-[10.5px] font-medium uppercase tracking-[0.04em] text-[#87857C]">
                {humanizeCanonicalPath(change.canonicalPath)}
              </div>

              {editing && !isConfirmed ? (
                <div className="mt-3">
                  <WidgetEditorField label="Draft value">
                    <WidgetEditorTextarea
                      value={draftChanges[index]?.proposedValue ?? ""}
                      onChange={(event) => {
                        const nextValue = event.target.value;
                        setDraftChanges((current) => current.map((item, currentIndex) => (
                          currentIndex === index
                            ? {
                                ...item,
                                proposedValue: nextValue,
                              }
                            : item
                        )));
                      }}
                      className="min-h-[112px]"
                    />
                  </WidgetEditorField>
                </div>
              ) : (
                <div className="mt-3 grid gap-3 md:grid-cols-2">
                  <div className="rounded-[8px] border border-[rgba(27,27,24,0.08)] bg-[#FBFBFA] px-3 py-3">
                    <div className="text-[10.5px] font-medium uppercase tracking-[0.04em] text-[#87857C]">
                      Current
                    </div>
                    <div className="mt-2 whitespace-pre-line text-[12.5px] leading-6 text-[#87857C]">
                      {buildValuePreview(change.previousValue, "No published value yet.")}
                    </div>
                  </div>

                  <div className="rounded-[8px] border border-[rgba(27,27,24,0.08)] bg-white px-3 py-3">
                    <div className="text-[10.5px] font-medium uppercase tracking-[0.04em] text-[#87857C]">
                      Draft
                    </div>
                    <div className="mt-2 whitespace-pre-line text-[12.5px] leading-6 text-[#1B1B18]">
                      {buildValuePreview(change.proposedValue, "Clear this field.")}
                    </div>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      ) : (
        <div className="mt-4 rounded-[8px] border border-[rgba(27,27,24,0.08)] bg-[#FBFBFA] px-4 py-4 text-[13px] leading-6 text-[#87857C]">
          No founder-visible field changes yet. You can still confirm this note to keep the update summary on record.
        </div>
      )}

      {isConfirmed ? (
        <div className="mt-5 flex flex-wrap items-center justify-end gap-2">
          <button
            type="button"
            className="rounded-full border border-[rgba(27,27,24,0.14)] bg-white px-4 py-2.5 text-[12px] font-medium text-[#87857C] transition hover:border-[rgba(27,27,24,0.22)] hover:text-[#1B1B18]"
            onClick={() => founderEditing.clearPendingProposal()}
          >
            Close
          </button>
          <button
            type="button"
            className="rounded-full bg-[#1B1B18] px-4 py-2.5 text-[12px] font-medium text-white transition hover:bg-black disabled:opacity-70"
            disabled={founderEditing.aiPending}
            onClick={() => {
              void founderEditing.reviewProposal({
                proposalId: proposal.id,
                action: "revert",
              });
            }}
          >
            {founderEditing.aiPending ? <InlineDots label="Saving" className="text-white" /> : "Revert"}
          </button>
        </div>
      ) : (
        <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              className="rounded-full border border-[rgba(27,27,24,0.14)] bg-white px-4 py-2.5 text-[12px] font-medium text-[#87857C] transition hover:border-[rgba(27,27,24,0.22)] hover:text-[#1B1B18]"
              onClick={() => {
                setDraftChanges(buildDraftChanges(proposal));
                setEditing(false);
                setExpandedWidgetIds(proposal.widgetIds.slice(0, 1));
              }}
            >
              Undo
            </button>

            <button
              type="button"
              className="rounded-full border border-[rgba(27,27,24,0.14)] bg-white px-4 py-2.5 text-[12px] font-medium text-[#1B1B18] transition hover:border-[rgba(27,27,24,0.22)]"
              onClick={() => {
                if (editing && unsavedEdits) {
                  void founderEditing.reviewProposal({
                    proposalId: proposal.id,
                    action: "save_edit",
                    changes: draftChanges,
                  }).then(() => setEditing(false));
                  return;
                }

                if (!editing) {
                  setExpandedWidgetIds([...proposal.widgetIds]);
                }
                setEditing((current) => !current);
              }}
            >
              {editing && unsavedEdits ? "Save edit" : editing ? "Done editing" : "Edit"}
            </button>

            <button
              type="button"
              className="rounded-full border border-[#E6D3D0] bg-white px-4 py-2.5 text-[12px] font-medium text-[#8B4E48] transition hover:border-[#D0A59F] hover:text-[#743D38]"
              onClick={() => {
                void founderEditing.reviewProposal({
                  proposalId: proposal.id,
                  action: "reject",
                });
              }}
            >
              Dismiss
            </button>
          </div>

          <button
            type="button"
            className="rounded-full bg-[#1B1B18] px-5 py-2.5 text-[12.5px] font-medium text-white shadow-[0_14px_32px_rgba(17,18,21,0.16)] transition hover:bg-black disabled:cursor-not-allowed disabled:opacity-45"
            disabled={founderEditing.aiPending || (supportsPartialApproval && confirmableWidgetIds.length === 0)}
            onClick={() => {
              void founderEditing.reviewProposal({
                proposalId: proposal.id,
                action: "confirm",
                selectedWidgetIds: supportsPartialApproval ? [...confirmableWidgetIds] : undefined,
                changes: draftChanges,
              });
            }}
          >
            {founderEditing.aiPending ? <InlineDots label="Saving" className="text-white" /> : confirmActionLabel}
          </button>
        </div>
      )}
    </div>
  );
}
