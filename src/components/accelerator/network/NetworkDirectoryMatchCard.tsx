"use client";

import { Compass, Handshake, Sparkles } from "lucide-react";
import { PathwaiFrame, PathwaiKicker, PathwaiTag } from "@/components/pathwai";
import { PathwaiDashboardMetaGrid } from "@/components/dashboard/accelerator/PathwaiAcceleratorDashboardPrimitives";
import { useBreakpoint } from "@/hooks/useBreakpoint";
import type { AcceleratorNetworkDirectoryMatch } from "@/lib/accelerator/network-directory/types";
import { pathwaiTypographyTokens as T } from "@/lib/design-system/typography/tokens";
import type { NetworkDirectoryBranding } from "./directory-branding";
import {
  buildFocusTags,
  buildFounderInitials,
  buildHeadline,
  buildMatchAngleLabel,
  buildMatchScoreLabel,
  buildMatchTone,
  buildProfileLocationTone,
  formatDirectoryTimestamp,
} from "./format";
import { ProfileLinks, SignalPanel, TagPanel } from "./NetworkDirectoryMatchCardPanels";

export function NetworkDirectoryMatchCard(args: {
  branding: NetworkDirectoryBranding;
  match: AcceleratorNetworkDirectoryMatch;
}) {
  const breakpoint = useBreakpoint();
  const isMobile = breakpoint === "xs" || breakpoint === "sm";
  const theme = args.branding.theme;
  const { match } = args;
  const { profile } = match;
  const focusTags = buildFocusTags(profile);

  return (
    <PathwaiFrame theme={theme} tone="surface" style={{ padding: "20px", display: "grid", gap: 18 }}>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 16, alignItems: "flex-start", flexWrap: "wrap" }}>
        <div style={{ display: "grid", gap: 12, minWidth: 0 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
            <div style={{ width: 44, height: 44, display: "grid", placeItems: "center", border: `1px solid ${theme.border.subtle}`, background: theme.palette.plumSoft, color: theme.palette.text, ...T.cardTitle, fontSize: 16 }}>
              {buildFounderInitials(profile.founderName)}
            </div>
            <div style={{ display: "grid", gap: 4 }}>
              <div style={{ color: theme.palette.text, ...T.cardTitle }}>{profile.founderName}</div>
              <div style={{ color: theme.palette.textMuted, ...T.cardBody }}>
                {[profile.founderRole, profile.startupName].filter(Boolean).join(" · ")}
              </div>
            </div>
          </div>

          <div style={{ color: theme.palette.textMuted, ...T.sectionBody, maxWidth: 760 }}>
            {buildHeadline(profile, args.branding.defaultHeadline)}
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {profile.stage ? <PathwaiTag tone="accent" theme={theme}>{profile.stage}</PathwaiTag> : null}
            {profile.cohort ? <PathwaiTag tone="warning" theme={theme}>{profile.cohort}</PathwaiTag> : null}
            {profile.founderLocation ? <PathwaiTag tone={buildProfileLocationTone()} theme={theme}>{profile.founderLocation}</PathwaiTag> : null}
          </div>
        </div>

        <PathwaiTag tone={buildMatchTone(match.inferenceMode)} theme={theme}>
          {buildMatchScoreLabel(match)}
        </PathwaiTag>
      </div>

      {match.relationshipSummary ? (
        <PathwaiFrame theme={theme} tone="surface" style={{ background: args.branding.aiHighlight.accentSoft, borderColor: args.branding.aiHighlight.accentBorder, padding: "14px", display: "grid", gap: 10 }}>
          <PathwaiKicker label={buildMatchAngleLabel(match.inferenceMode)} theme={theme} labelStyle={{ color: args.branding.aiHighlight.accent, ...T.monoLabel }} />
          <div style={{ color: theme.palette.textMuted, ...T.cardBody }}>{match.relationshipSummary}</div>
        </PathwaiFrame>
      ) : null}

      <div style={{ display: "grid", gap: 14, gridTemplateColumns: isMobile ? "1fr" : "minmax(0, 1.2fr) minmax(260px, 0.8fr)" }}>
        <div style={{ display: "grid", gap: 14, minWidth: 0 }}>
          {match.reasons.length > 0 ? (
            <SignalPanel icon={<Sparkles size={14} />} label="Why this match" items={match.reasons.slice(0, 3)} aiHighlight={args.branding.aiHighlight} theme={theme} />
          ) : null}
          {profile.founderBio ? (
            <PathwaiFrame theme={theme} tone="soft" style={{ padding: "14px", color: theme.palette.textMuted, ...T.cardBody }}>
              {profile.founderBio}
            </PathwaiFrame>
          ) : null}
        </div>

        <div style={{ display: "grid", gap: 14, minWidth: 0 }}>
          {profile.industries.length > 0 ? (
            <TagPanel icon={<Compass size={14} />} label="Industry" items={profile.industries.slice(0, 4)} theme={theme} tone="accent" />
          ) : null}
          {focusTags.length > 0 ? (
            <TagPanel icon={<Handshake size={14} />} label="Networking signals" items={focusTags} theme={theme} tone="neutral" />
          ) : null}
          <ProfileLinks profile={profile} theme={theme} />
        </div>
      </div>

      <PathwaiDashboardMetaGrid
        theme={theme}
        items={[
          { label: "Published", value: profile.publishedAt ? "Live" : "Draft" },
          { label: "Updated", value: formatDirectoryTimestamp(profile.updatedAt) },
          { label: "Match mode", value: match.inferenceMode },
          { label: "Confidence", value: match.confidence !== null && match.confidence !== undefined ? `${Math.round(match.confidence * 100)}%` : "Unspecified" },
        ]}
      />
    </PathwaiFrame>
  );
}
