"use client";

import { pathwaiTypographyTokens as T } from "@/lib/design-system/typography/tokens";
import {
  PathwaiFrame,
  PathwaiSectionHeader,
  PathwaiStatsStrip,
  PathwaiTag,
} from "@/components/pathwai";
import type { NetworkDirectoryBranding } from "./directory-branding";

export function NetworkDirectoryHeader(args: {
  branding: NetworkDirectoryBranding;
  hostname: string;
  stats: Array<{ label: string; value: string }>;
  tenantName: string;
}) {
  const theme = args.branding.theme;

  return (
    <div style={{ display: "grid", gap: 12 }}>
      {args.branding.ribbonLabel ? (
        <PathwaiFrame
          tone="dark"
          theme={theme}
          style={{
            padding: "14px 18px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
            flexWrap: "wrap",
          }}
        >
          <div style={{ display: "grid", gap: 4 }}>
            <div style={{ color: "rgba(255,255,255,0.68)", ...T.monoLabel }}>
              {args.branding.ribbonLabel}
            </div>
            <div style={{ color: "#FFFFFF", ...T.cardTitle }}>
              {args.branding.ribbonDetail}
            </div>
          </div>
          <PathwaiTag tone="neutral" theme={theme} style={{ color: "#FFFFFF", borderColor: "rgba(255,255,255,0.16)", background: "rgba(255,255,255,0.08)" }}>
            {args.tenantName}
          </PathwaiTag>
        </PathwaiFrame>
      ) : null}

      <PathwaiFrame
        tone="surface"
        theme={theme}
        style={{
          padding: "24px",
          display: "grid",
          gap: 20,
        }}
      >
        <div style={{ display: "grid", gap: 16 }}>
          {args.branding.logoSrc ? (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 16,
                flexWrap: "wrap",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap" }}>
                <img
                  src={args.branding.logoSrc}
                  alt={args.branding.logoAlt ?? args.tenantName}
                  style={{ width: 156, height: "auto", display: "block" }}
                />
                <div
                  style={{
                    padding: "9px 12px",
                    borderRadius: 999,
                    border: `1px solid ${theme.border.subtle}`,
                    background: theme.palette.surfaceSoft,
                    color: theme.palette.textMuted,
                    ...T.pillLabel,
                  }}
                >
                  University of Toronto founder network
                </div>
              </div>

              <PathwaiTag tone="accent" theme={theme}>
                {args.branding.hostnameLabel}
              </PathwaiTag>
            </div>
          ) : null}

          <PathwaiSectionHeader
            eyebrow={args.branding.eyebrow}
            theme={theme}
            title={args.branding.title}
            body={args.branding.body}
            bodyMaxWidth={520}
            titleSize="clamp(28px, 3vw, 40px)"
          />

          <div>
            <PathwaiTag tone="neutral" theme={theme}>{args.hostname}</PathwaiTag>
          </div>
        </div>

        <PathwaiStatsStrip items={args.stats} theme={theme} />
      </PathwaiFrame>
    </div>
  );
}
