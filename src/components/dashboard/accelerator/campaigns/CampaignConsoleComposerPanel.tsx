"use client";

import {
  PathwaiButton,
  PathwaiButtonRow,
} from "@/components/pathwai";
import {
  PathwaiDashboardInput,
  PathwaiDashboardPanel,
  PathwaiDashboardSelect,
  PathwaiDashboardSurfaceHeader,
  PathwaiDashboardTextarea,
} from "@/components/dashboard/accelerator/PathwaiAcceleratorDashboardPrimitives";
import { useBreakpoint } from "@/hooks/useBreakpoint";
import { pathwaiStyle } from "@/lib/design-system/pathwai/style";
import { pathwaiTypographyTokens as T } from "@/lib/design-system/typography/tokens";
import {
  buildCampaignActionLabel,
  buildCampaignReadyMessage,
  buildDeliveryChannelLabel,
} from "./format";
import CampaignConsoleAudienceSelector from "./CampaignConsoleAudienceSelector";
import CampaignConsoleQuestionnaireBuilder from "./CampaignConsoleQuestionnaireBuilder";
import {
  CampaignField,
  type CampaignConsoleComposerPanelProps,
  type CampaignConsoleQuestionnaireProps,
} from "./campaign-console-composer-shared";

type Props = CampaignConsoleComposerPanelProps & CampaignConsoleQuestionnaireProps;

export function CampaignConsoleComposerPanel(args: Props) {
  const breakpoint = useBreakpoint();
  const isMobile = breakpoint === "xs" || breakpoint === "sm";
  const showQuestionnaireBuilder = args.purpose === "update_request";

  return (
    <PathwaiDashboardPanel padding="20px" style={{ gap: 18 }}>
      <PathwaiDashboardSurfaceHeader
        label="Compose campaign"
        detail="Start from a recommended campaign type, then adjust the audience, copy, and send mode before dispatching the audited event flow."
      />

      <div
        style={{
          display: "grid",
          gap: 12,
          gridTemplateColumns: isMobile ? "1fr" : "repeat(3, minmax(0, 1fr))",
        }}
      >
        <CampaignField label="Purpose">
          <PathwaiDashboardSelect
            value={args.purpose}
            onChange={(event) => args.onPurposeChange(event.target.value as Props["purpose"])}
          >
            <option value="portal_ready">Portal-ready</option>
            <option value="stale_profile_nudge">Sparse-profile nudge</option>
            <option value="context_refresh">Context refresh</option>
            <option value="update_request">Bulk update request</option>
          </PathwaiDashboardSelect>
        </CampaignField>

        <CampaignField label="Audience">
          <PathwaiDashboardSelect
            value={args.audience}
            onChange={(event) => args.onAudienceChange(event.target.value as Props["audience"])}
          >
            <option value="all_founders">All founders</option>
            <option value="segment">Suggested segment</option>
            <option value="specific_portals">Specific founders</option>
          </PathwaiDashboardSelect>
        </CampaignField>

        <CampaignField label="Action">
          <PathwaiDashboardSelect
            value={args.action}
            onChange={(event) => args.onActionChange(event.target.value as Props["action"])}
          >
            <option value="create">Create draft</option>
            <option value="schedule">Schedule</option>
            <option value="send">Send now</option>
          </PathwaiDashboardSelect>
        </CampaignField>
      </div>

      <CampaignField label="Delivery channel">
        <PathwaiDashboardSelect
          value={args.deliveryChannel}
          onChange={(event) => args.onDeliveryChannelChange(event.target.value as Props["deliveryChannel"])}
        >
          {(args.activePreset?.supportedDeliveryChannels ?? ["email"]).map((channel) => (
            <option key={channel} value={channel}>
              {buildDeliveryChannelLabel(channel)}
            </option>
          ))}
        </PathwaiDashboardSelect>
      </CampaignField>

      {args.deliveryChannel === "discord" ? (
        <div style={{ color: pathwaiStyle.palette.textMuted, ...T.cardBody }}>
          Discord is only available when the founder portal has a published Discord agent, update requests are enabled, and a Discord member is mapped to that portal.
        </div>
      ) : null}

      {args.action === "schedule" ? (
        <CampaignField label="Scheduled send time">
          <PathwaiDashboardInput
            type="datetime-local"
            value={args.scheduledAt}
            onChange={(event) => args.onScheduledAtChange(event.target.value)}
          />
        </CampaignField>
      ) : null}

      <CampaignField label="Subject">
        <PathwaiDashboardInput
          value={args.subject}
          onChange={(event) => args.onSubjectChange(event.target.value)}
        />
      </CampaignField>

      <CampaignField label="Body">
        <PathwaiDashboardTextarea
          value={args.body}
          onChange={(event) => args.onBodyChange(event.target.value)}
          style={{ minHeight: 132 }}
        />
      </CampaignField>

      {showQuestionnaireBuilder ? (
        <CampaignConsoleQuestionnaireBuilder
          isMobile={isMobile}
          questionnaire={args.questionnaire}
          onQuestionnaireChange={args.onQuestionnaireChange}
        />
      ) : null}

      {args.audience === "specific_portals" ? (
        <CampaignConsoleAudienceSelector
          activePreset={args.activePreset}
          deliveryChannel={args.deliveryChannel}
          onResetTargets={args.onResetTargets}
          onTogglePortal={args.onTogglePortal}
          portalOptions={args.portalOptions}
          purpose={args.purpose}
          selectedPortalIds={args.selectedPortalIds}
        />
      ) : null}

      <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
        <div style={{ color: pathwaiStyle.palette.textMuted, ...T.cardBody }}>
          {args.statusMessage ?? buildCampaignReadyMessage(args.action, args.purpose, args.deliveryChannel)}
        </div>

        <PathwaiButtonRow gap={10}>
          <PathwaiButton
            colorway="dark"
            size="compact"
            disabled={args.submitting || (args.audience === "specific_portals" && args.selectedPortalIds.length === 0)}
            onClick={args.onSubmit}
            style={{
              opacity: args.submitting ? 0.75 : 1,
              cursor: args.submitting ? "wait" : "pointer",
            }}
          >
            {args.submitting ? "Working..." : buildCampaignActionLabel(args.action)}
          </PathwaiButton>
        </PathwaiButtonRow>
      </div>
    </PathwaiDashboardPanel>
  );
}
