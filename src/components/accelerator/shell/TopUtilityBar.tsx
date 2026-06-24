"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { PathwaiButton, PathwaiButtonRow, PathwaiFrame, PathwaiKicker, PathwaiTag } from "@/components/pathwai";
import { buildTenantPortalPath } from "@/lib/accelerator/portal-routes";
import type { PortfolioContextSubmissionKind } from "@/lib/accelerator/portfolio";
import { selectPrimaryJourneyAudit } from "@/lib/accelerator/system-connection";
import type { PortalControllerContext } from "@/lib/controller/types";
import {
  bfnFounderPortalCssVariables,
  bfnPathwaiStyle,
} from "@/lib/design-system/pathwai/bfn";
import { pathwaiTypographyTokens as T } from "@/lib/design-system/typography/tokens";
import { useFounderPortalEditing } from "./FounderPortalEditingContext";
import { DiscordAgentDropdown } from "./DiscordAgentDropdown";
import { FounderProposalReviewCard } from "./FounderProposalReviewCard";
import {
  WidgetEditorActions,
  WidgetEditorField,
  WidgetEditorInput,
  WidgetEditorSelect,
  WidgetEditorTextarea,
} from "./FounderWidgetEditorPrimitives";
import { usePortalControllerDispatch } from "./usePortalControllerDispatch";

const CONTEXT_KIND_OPTIONS: Array<{
  value: PortfolioContextSubmissionKind;
  label: string;
}> = [
  { value: "text", label: "Text" },
  { value: "document", label: "Document" },
  { value: "context", label: "Context" },
  { value: "update", label: "Update" },
];

function buildContextPlaceholder(kind: PortfolioContextSubmissionKind) {
  switch (kind) {
    case "document":
      return "Example: This deck explains our provider pilot outcomes, revised pricing model, and the customer proof points I want reflected in the portfolio.";
    case "context":
      return "Example: This background helps explain why I am selectively raising from values-aligned health operators, but it should not all become founder-facing copy.";
    case "update":
      return "Example: We signed two pilot partners, clarified our ICP, and now need investor intros focused on women’s health distribution.";
    default:
      return "Example: We just signed two pilot partners, refined our B2B pricing, and I need stronger investor narrative around why this model scales.";
  }
}

function buildContextHint(kind: PortfolioContextSubmissionKind) {
  switch (kind) {
    case "document":
      return "Use this for decks, resumes, awards, articles, or source material. Add notes below, a file reference, or both.";
    case "context":
      return "Use this for reasoning context that may inform AI suggestions without needing to publish every detail directly.";
    case "update":
      return "Use this for traction, milestones, positioning changes, or new asks that should improve your live networking profile.";
    default:
      return "Use this for candidate founder-facing copy, networking asks, or profile improvements.";
  }
}

function buildContextAgentDescription(variant: string | null) {
  if (variant === "traction_story") {
    return "Add traction, proof, positioning changes, or new asks. AI turns that context into a reviewable proposal before anything visible changes.";
  }

  return "Add context about traction, positioning, strengths, growth areas, or networking needs. AI turns that input into a reviewable proposal before anything visible changes.";
}

function buildAssignedMentorsHref(controllerContext?: PortalControllerContext | null) {
  const portalSlug = controllerContext?.portalSlug?.trim();
  if (!portalSlug) return null;
  return buildTenantPortalPath({
    slug: portalSlug,
    token: controllerContext?.token ?? null,
    invite: controllerContext?.invite ?? null,
    suffix: "mentors",
  });
}

export function TopUtilityBar({
  backLabel,
  backHref,
  founderName,
  startupName,
  controllerContext,
  layoutMode = "full",
}: {
  backLabel: string;
  backHref: string;
  founderName?: string;
  startupName?: string;
  controllerContext?: PortalControllerContext | null;
  layoutMode?: "full" | "notice-only";
}) {
  const { statusMessage } = usePortalControllerDispatch(controllerContext);
  const founderEditing = useFounderPortalEditing();
  const primaryJourney = founderEditing.connection
    ? selectPrimaryJourneyAudit(founderEditing.connection.audits)
    : null;
  const contextAgentEnabled = founderEditing.isFeatureEnabled("founder_context_agent");
  const contextPromptVariant = founderEditing.getExperimentVariant("context_refresh_prompt");
  const [noteOpen, setNoteOpen] = useState(false);
  const [contextKind, setContextKind] = useState<PortfolioContextSubmissionKind>("text");
  const [contextText, setContextText] = useState("");
  const [contextFileRef, setContextFileRef] = useState("");
  const [dismissedLockedNoticeReason, setDismissedLockedNoticeReason] = useState<string | null>(null);
  const theme = bfnPathwaiStyle;
  const assignedMentorsHref = buildAssignedMentorsHref(controllerContext);

  if (!founderEditing.canEdit && !founderEditing.reason) {
    return null;
  }

  if (
    !founderEditing.canEdit
    && founderEditing.reason
    && dismissedLockedNoticeReason !== founderEditing.reason
  ) {
    return (
      <div className="pointer-events-none fixed right-4 top-[72px] z-[45] max-w-[340px] sm:right-6">
        <PathwaiFrame
          tone="surface"
          theme={theme}
          style={{
            ...bfnFounderPortalCssVariables,
            pointerEvents: "auto",
            padding: "14px 16px",
            border: `1px solid ${theme.border.subtle}`,
            borderRadius: 20,
            background: theme.palette.surface,
            backdropFilter: "blur(12px)",
          }}
        >
          <div className="mb-3 flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <PathwaiKicker
                label="Founder editing"
                theme={theme}
                detail={founderEditing.reason}
                detailStyle={{ color: theme.palette.textMuted, ...T.cardBody, lineHeight: 1.58 }}
              />
            </div>

            <button
              type="button"
              onClick={() => setDismissedLockedNoticeReason(founderEditing.reason)}
              aria-label="Dismiss founder editing notice"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition hover:bg-[#F3F4F6]"
              style={{
                border: `1px solid ${theme.border.subtle}`,
                color: theme.palette.textMuted,
                background: theme.palette.surface,
              }}
            >
              <X size={14} />
            </button>
          </div>
          {statusMessage ? (
            <div style={{ marginTop: 10, color: theme.palette.textMuted, ...T.cardBody }} aria-live="polite">
              {statusMessage}
            </div>
          ) : null}
        </PathwaiFrame>
      </div>
    );
  }

  if (layoutMode === "notice-only") {
    return null;
  }

  return (
    <PathwaiFrame
      tone="surface"
      theme={theme}
      style={{
        padding: "18px 20px",
        display: "grid",
        gap: 16,
        background: theme.palette.surface,
        border: `1px solid ${theme.border.subtle}`,
        borderRadius: 20,
        backdropFilter: "blur(16px)",
      }}
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div style={{ display: "grid", gap: 10 }}>
          <div className="flex flex-wrap items-center gap-3">
            <div style={{ color: theme.palette.textSoft, ...T.monoLabel }}>
              Live founder portfolio
            </div>
            {backHref ? (
              <PathwaiButton
                href={backHref}
                colorway="surface"
                size="compact"
                theme={theme}
                style={{
                  minHeight: 34,
                  borderRadius: 999,
                  padding: "8px 12px",
                }}
              >
                {backLabel}
              </PathwaiButton>
            ) : null}
          </div>

          <div>
            <div
              style={{
                color: theme.palette.text,
                fontFamily: "var(--font-inter)",
                fontSize: "clamp(24px, 3vw, 34px)",
                fontWeight: 600,
                lineHeight: 1.08,
                letterSpacing: "-0.03em",
              }}
            >
              {founderName ?? "Founder"}
            </div>
            <div
              style={{
                marginTop: 6,
                color: theme.palette.textMuted,
                fontFamily: "var(--font-inter)",
                fontSize: 14,
                fontWeight: 400,
                lineHeight: "var(--leading-body)",
              }}
            >
              {startupName ?? "Startup"} · Edit the live page inline without changing the widget pipeline underneath it.
            </div>
          </div>
        </div>

        <div style={{ display: "grid", gap: 10, justifyItems: "start" }} className="lg:justify-items-end">
          <PathwaiButtonRow align="flex-end" gap={8}>
            {founderEditing.canEdit ? (
              <DiscordAgentDropdown
                compact
                triggerLabel="Discord agent"
                triggerClassName="inline-flex min-h-[38px] items-center gap-2 rounded-full border border-[#D5D0C5] bg-white px-4 py-2 text-[11px] font-semibold text-[#181714] shadow-[0_12px_24px_rgba(24,23,20,0.08)]"
              />
            ) : null}
            {founderEditing.canEdit && contextAgentEnabled ? (
              <PathwaiButton
                colorway={noteOpen ? "dark" : "surface"}
                size="compact"
                theme={theme}
                onClick={() => setNoteOpen((current) => !current)}
                style={{
                  minHeight: 38,
                  borderRadius: 999,
                }}
              >
                {noteOpen ? "Hide context agent" : "Context agent"}
              </PathwaiButton>
            ) : null}
            {founderEditing.canEdit && assignedMentorsHref ? (
              <PathwaiButton
                href={assignedMentorsHref}
                colorway="surface"
                size="compact"
                theme={theme}
                style={{
                  minHeight: 38,
                  borderRadius: 999,
                }}
              >
                Assigned mentors
              </PathwaiButton>
            ) : null}
            {founderEditing.latestChanges.length > 0 ? (
              <PathwaiTag tone="neutral" theme={theme}>
                Latest update
              </PathwaiTag>
            ) : null}
          </PathwaiButtonRow>

          {founderEditing.latestChanges.length > 0 ? (
            <div style={{ color: theme.palette.textMuted, ...T.cardBody, maxWidth: 420 }}>
              {founderEditing.latestChanges[0]}
            </div>
          ) : null}
        </div>
      </div>

      {noteOpen && founderEditing.canEdit ? (
        <PathwaiFrame
          tone="muted"
          theme={theme}
          style={{
            padding: "16px 18px",
            display: "grid",
            gap: 14,
            background: theme.palette.surfaceSoft,
            border: `1px solid ${theme.border.subtle}`,
            borderRadius: 16,
          }}
        >
          <PathwaiKicker
            label="Contextualization agent"
            theme={theme}
            detail={buildContextAgentDescription(contextPromptVariant)}
            detailStyle={{ color: theme.palette.textMuted, ...T.cardBody, lineHeight: 1.62 }}
          />
          <div>
            <WidgetEditorField label="Input type" hint={buildContextHint(contextKind)}>
              <WidgetEditorSelect
                value={contextKind}
                onChange={(event) => setContextKind(event.target.value as PortfolioContextSubmissionKind)}
              >
                {CONTEXT_KIND_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </WidgetEditorSelect>
            </WidgetEditorField>
          </div>
          {contextKind === "document" ? (
            <div>
              <WidgetEditorField
                label="Document reference"
                hint="Paste a file URL, storage reference, or document identifier if you have one."
              >
                <WidgetEditorInput
                  value={contextFileRef}
                  onChange={(event) => setContextFileRef(event.target.value)}
                  placeholder="Example: https://drive.google.com/... or storage://founder-updates/pilot-deck.pdf"
                />
              </WidgetEditorField>
            </div>
          ) : null}
          <div>
            <WidgetEditorTextarea
              value={contextText}
              onChange={(event) => setContextText(event.target.value)}
              placeholder={buildContextPlaceholder(contextKind)}
            />
          </div>
          <WidgetEditorActions
            saving={founderEditing.aiPending}
            saveLabel="Generate proposal"
            onSave={() => {
              void founderEditing.submitContext({
                kind: contextKind,
                text: contextText,
                fileRef: contextKind === "document" ? contextFileRef : null,
                successMessage: "AI proposal ready for review.",
              }).then((proposal) => {
                if (!proposal) return;
                setContextText("");
                setContextFileRef("");
                setContextKind("text");
              });
            }}
          />
        </PathwaiFrame>
      ) : null}

      {founderEditing.canEdit && !contextAgentEnabled ? (
        <PathwaiFrame tone="muted" theme={theme} style={{ padding: "14px 16px", background: "rgba(248, 244, 237, 0.9)" }}>
          <div style={{ color: theme.palette.textMuted, ...T.cardBody, lineHeight: 1.6 }}>
            The contextualization agent is not enabled for this tenant yet. Inline widget edits are still available.
          </div>
        </PathwaiFrame>
      ) : null}

      {founderEditing.connection && (primaryJourney?.nextStep || founderEditing.connection.refreshPending || founderEditing.connection.zeroMatchState) ? (
        <PathwaiFrame tone="accentSoft" theme={theme} style={{ padding: "14px 16px", display: "grid", gap: 8 }}>
          <div style={{ color: theme.palette.textSoft, ...T.monoLabel }}>
            Journey status
          </div>
          <div style={{ color: theme.palette.textMuted, ...T.cardBody, lineHeight: 1.6 }}>
            {primaryJourney?.nextStep
              ?? (founderEditing.connection.refreshPending
                ? "Your latest confirmed profile change is still syncing into tenant matching and recommendations."
                : founderEditing.connection.zeroMatchState
                  ? "Add a little more discovery signal so the tenant controller can find stronger founder matches."
                  : null)}
          </div>
        </PathwaiFrame>
      ) : null}

      {founderEditing.pendingProposal ? <FounderProposalReviewCard /> : null}

      {founderEditing.statusMessage || statusMessage ? (
        <div style={{ color: theme.palette.textMuted, ...T.cardBody }} aria-live="polite">
          {founderEditing.statusMessage ?? statusMessage}
        </div>
      ) : null}
    </PathwaiFrame>
  );
}
