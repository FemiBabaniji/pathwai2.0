"use client";

import {
  PathwaiFrame,
  PathwaiSectionHeader,
} from "@/components/pathwai";
import { PathwaiDashboardCardButton } from "@/components/dashboard/accelerator/PathwaiAcceleratorDashboardPrimitives";
import { useBreakpoint } from "@/hooks/useBreakpoint";
import type {
  FounderCampaignConsoleData,
  FounderCampaignConsolePreset,
} from "@/lib/accelerator/notifications/build-founder-campaign-console-data";
import { pathwaiStyle } from "@/lib/design-system/pathwai/style";
import { pathwaiTypographyTokens as T } from "@/lib/design-system/typography/tokens";
import { buildAudienceLabel } from "./format";

export function CampaignConsoleHeader(args: {
  onSelectPreset: (purpose: FounderCampaignConsolePreset["purpose"]) => void;
  presentation: "standalone" | "embedded";
  seed: FounderCampaignConsoleData;
  selectedPurpose: FounderCampaignConsolePreset["purpose"];
}) {
  const breakpoint = useBreakpoint();
  const isMobile = breakpoint === "xs" || breakpoint === "sm";

  return (
    <PathwaiFrame
      tone="surface"
      style={{
        padding: args.presentation === "standalone" ? "24px" : "20px",
        display: "grid",
        gap: 20,
      }}
    >
      <PathwaiSectionHeader
        eyebrow={args.presentation === "standalone" ? "Founder campaign console" : "Campaign studio"}
        title={args.presentation === "standalone" ? args.seed.tenantName : "Send founder outreach from the workspace"}
        body="Operator notifications stay explicit, auditable, and purpose-bound. Use the shared tenant-controller outputs to send portal-ready follow-ups, sparse-profile nudges, and founder update requests without hidden messaging paths."
        bodyMaxWidth={520}
        titleSize={args.presentation === "standalone" ? "clamp(28px, 3vw, 40px)" : "clamp(24px, 2.4vw, 30px)"}
      />

      <div
        style={{
          display: "grid",
          gap: 12,
          gridTemplateColumns: isMobile ? "1fr" : "repeat(2, minmax(0, 1fr))",
        }}
      >
        {args.seed.presets.map((preset) => (
          <PathwaiDashboardCardButton
            key={preset.purpose}
            onClick={() => args.onSelectPreset(preset.purpose)}
            selected={preset.purpose === args.selectedPurpose}
            style={{ display: "grid", gap: 10 }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "flex-start", flexWrap: "wrap" }}>
              <div style={{ color: pathwaiStyle.palette.text, ...T.cardTitle, fontSize: 19 }}>
                {preset.title}
              </div>
              <div style={{ color: pathwaiStyle.palette.textSoft, ...T.monoLabel }}>
                {preset.targetCount} targets
              </div>
            </div>

            <div style={{ color: pathwaiStyle.palette.textMuted, ...T.cardBody }}>
              {preset.description}
            </div>

            <div style={{ color: pathwaiStyle.palette.textSoft, ...T.monoLabel }}>
              {buildAudienceLabel(preset.audience)}
            </div>
          </PathwaiDashboardCardButton>
        ))}
      </div>
    </PathwaiFrame>
  );
}
