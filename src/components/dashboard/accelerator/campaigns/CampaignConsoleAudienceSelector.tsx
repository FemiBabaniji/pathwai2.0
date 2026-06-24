"use client";

import { PathwaiButton, PathwaiFrame } from "@/components/pathwai";
import { pathwaiStyle } from "@/lib/design-system/pathwai/style";
import { pathwaiTypographyTokens as T } from "@/lib/design-system/typography/tokens";
import type { CampaignConsoleComposerPanelProps } from "./campaign-console-composer-shared";

export default function CampaignConsoleAudienceSelector(args: {
  activePreset: CampaignConsoleComposerPanelProps["activePreset"];
  deliveryChannel: CampaignConsoleComposerPanelProps["deliveryChannel"];
  onResetTargets: () => void;
  onTogglePortal: CampaignConsoleComposerPanelProps["onTogglePortal"];
  portalOptions: CampaignConsoleComposerPanelProps["portalOptions"];
  purpose: CampaignConsoleComposerPanelProps["purpose"];
  selectedPortalIds: CampaignConsoleComposerPanelProps["selectedPortalIds"];
}) {
  return (
    <div style={{ display: "grid", gap: 12 }}>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
        <div style={{ color: pathwaiStyle.palette.text, ...T.cardTitle, fontSize: 18 }}>
          Select founder portals
        </div>
        {args.activePreset ? (
          <PathwaiButton colorway="surface" size="compact" onClick={args.onResetTargets}>
            Use preset targets
          </PathwaiButton>
        ) : null}
      </div>

      <div
        style={{
          maxHeight: 280,
          overflow: "auto",
          display: "grid",
          gap: 8,
          paddingRight: 4,
        }}
      >
        {args.portalOptions.map((option) => {
          const checked = args.selectedPortalIds.includes(option.portalId);

          return (
            <label key={option.portalId} style={{ cursor: "pointer" }}>
              <PathwaiFrame
                tone={checked ? "accentSoft" : "soft"}
                style={{
                  padding: "12px 14px",
                  display: "flex",
                  alignItems: "flex-start",
                  gap: 10,
                }}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => args.onTogglePortal(option.portalId, checked)}
                />
                <div style={{ display: "grid", gap: 4 }}>
                  <div style={{ color: pathwaiStyle.palette.text, ...T.cardBody, fontWeight: 500 }}>
                    {option.startupName}
                  </div>
                  <div style={{ color: pathwaiStyle.palette.textMuted, ...T.cardBody }}>
                    {[option.founderName, option.founderEmail].filter(Boolean).join(" · ") || option.portalSlug}
                  </div>
                  {args.deliveryChannel === "discord" ? (
                    <div style={{ color: pathwaiStyle.palette.textSoft, ...T.cardBody }}>
                      {option.discordDeliveryByPurpose[args.purpose]?.deliverable
                        ? "Discord delivery ready for this founder."
                        : option.discordDeliveryByPurpose[args.purpose]?.reason
                          ?? "Discord delivery is not available for this founder yet."}
                    </div>
                  ) : null}
                </div>
              </PathwaiFrame>
            </label>
          );
        })}
      </div>
    </div>
  );
}
