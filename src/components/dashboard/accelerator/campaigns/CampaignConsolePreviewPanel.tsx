"use client";

import {
  PathwaiFrame,
  PathwaiTag,
} from "@/components/pathwai";
import {
  PathwaiDashboardEmptyState,
  PathwaiDashboardPanel,
  PathwaiDashboardSurfaceHeader,
} from "@/components/dashboard/accelerator/PathwaiAcceleratorDashboardPrimitives";
import type { FounderCampaignConsolePreset } from "@/lib/accelerator/notifications/build-founder-campaign-console-data";
import type {
  FounderNotificationCampaignAudience,
  FounderNotificationCampaignChannel,
} from "@/lib/accelerator/notifications/founder-campaigns";
import type { FounderQuestionnaireDefinition } from "@/lib/accelerator/portfolio";
import { pathwaiStyle } from "@/lib/design-system/pathwai/style";
import { pathwaiTypographyTokens as T } from "@/lib/design-system/typography/tokens";
import {
  buildDeliveryChannelLabel,
  humanizeCampaignStatus,
} from "./format";
import type { FounderCampaignConsoleResponse } from "./types";

export function CampaignConsolePreviewPanel(args: {
  activePreset: FounderCampaignConsolePreset | null;
  audience: FounderNotificationCampaignAudience;
  deliveryChannel: FounderNotificationCampaignChannel;
  previewTargets: Array<{
    discordDeliverable?: boolean;
    discordValidationReason?: string | null;
    founderEmail: string | null;
    founderName: string | null;
    portalId: string;
    portalSlug: string;
    rationale: string | null;
    startupName: string;
  }>;
  questionnaire: FounderQuestionnaireDefinition | null;
  result: FounderCampaignConsoleResponse | null;
  selectedPortalIds: string[];
}) {
  const detail = args.audience === "specific_portals"
    ? `${args.selectedPortalIds.length} manually selected portal${args.selectedPortalIds.length === 1 ? "" : "s"}.`
    : `${args.activePreset?.targetCount ?? 0} founder portal${args.activePreset?.targetCount === 1 ? "" : "s"} resolved from the shared controller logic.`;

  return (
    <PathwaiDashboardPanel
      padding="20px"
      style={{ gap: 18 }}
    >
      <PathwaiDashboardSurfaceHeader
        label="Current target preview"
        detail={detail}
      />

      {args.previewTargets.length > 0 ? (
        <div style={{ display: "grid", gap: 10 }}>
          {args.questionnaire?.questions.length ? (
            <PathwaiFrame
              tone="soft"
              style={{
                padding: "14px",
                display: "grid",
                gap: 6,
              }}
            >
              <div style={{ color: pathwaiStyle.palette.text, ...T.cardBody, fontWeight: 500 }}>
                Questionnaire attached
              </div>
              <div style={{ color: pathwaiStyle.palette.textMuted, ...T.cardBody }}>
                {args.questionnaire.questions.length} question{args.questionnaire.questions.length === 1 ? "" : "s"} will open in the founder portal request flow.
              </div>
            </PathwaiFrame>
          ) : null}

          {args.previewTargets.map((target) => (
            <PathwaiFrame
              key={target.portalId}
              tone="soft"
              style={{
                padding: "14px",
                display: "grid",
                gap: 6,
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "flex-start", flexWrap: "wrap" }}>
                <div style={{ color: pathwaiStyle.palette.text, ...T.cardBody, fontWeight: 500 }}>
                  {target.startupName}
                </div>
                <PathwaiTag tone="neutral">{target.portalSlug}</PathwaiTag>
              </div>
              <div style={{ color: pathwaiStyle.palette.textMuted, ...T.cardBody }}>
                {[target.founderName, target.founderEmail].filter(Boolean).join(" · ")}
              </div>
              {args.deliveryChannel === "discord" ? (
                <div style={{ color: pathwaiStyle.palette.textSoft, ...T.cardBody }}>
                  {target.discordDeliverable
                    ? "Discord delivery ready for this founder."
                    : target.discordValidationReason ?? "Discord delivery is not available for this founder yet."}
                </div>
              ) : null}
              {target.rationale ? (
                <div style={{ color: pathwaiStyle.palette.textSoft, ...T.cardBody }}>
                  {target.rationale}
                </div>
              ) : null}
            </PathwaiFrame>
          ))}
        </div>
      ) : (
        <PathwaiDashboardEmptyState
          title="No founder portals are selected yet for this campaign."
          body="Pick a segment or manually select founder portals to preview who will receive this outreach."
        />
      )}

      {args.result ? (
        <PathwaiFrame
          tone="successSoft"
          style={{
            padding: "14px",
            display: "grid",
            gap: 8,
          }}
        >
          <div style={{ color: pathwaiStyle.palette.text, ...T.cardTitle, fontSize: 18 }}>
            Campaign recorded
          </div>
          <div style={{ color: pathwaiStyle.palette.textMuted, ...T.cardBody }}>
            {humanizeCampaignStatus(args.result.campaign.status)} · {buildDeliveryChannelLabel(args.result.campaign.deliveryChannel)} · {args.result.targets.length} target portal{args.result.targets.length === 1 ? "" : "s"}
          </div>
          <div style={{ color: pathwaiStyle.palette.textSoft, ...T.cardBody }}>
            Events: {args.result.eventTypes.join(", ")}
          </div>
          {args.result.recipientStates?.length ? (
            <div style={{ display: "grid", gap: 8 }}>
              {args.result.recipientStates.map((state) => (
                <PathwaiFrame
                  key={state.portalId}
                  tone="soft"
                  style={{
                    padding: "12px 14px",
                    display: "grid",
                    gap: 4,
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
                    <div style={{ color: pathwaiStyle.palette.text, ...T.cardBody, fontWeight: 500 }}>
                      {state.startupName}
                    </div>
                    <PathwaiTag tone={state.status === "done" ? "success" : "neutral"}>
                      {state.status}
                    </PathwaiTag>
                  </div>
                  <div style={{ color: pathwaiStyle.palette.textMuted, ...T.cardBody }}>
                    {[state.founderName, state.founderEmail].filter(Boolean).join(" · ")}
                  </div>
                  <div style={{ color: pathwaiStyle.palette.textSoft, ...T.cardBody }}>
                    {state.submissionChannel
                      ? `Latest response: ${state.submissionChannel}${state.submittedAt ? ` · ${state.submittedAt}` : ""}`
                      : "Awaiting founder response."}
                  </div>
                </PathwaiFrame>
              ))}
            </div>
          ) : null}
        </PathwaiFrame>
      ) : null}
    </PathwaiDashboardPanel>
  );
}
