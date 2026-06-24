"use client";

import { Search, Sparkles, Target } from "lucide-react";
import {
  PathwaiButton,
  PathwaiButtonRow,
  PathwaiTag,
} from "@/components/pathwai";
import {
  PathwaiDashboardInput,
  PathwaiDashboardPanel,
  PathwaiDashboardSurfaceHeader,
} from "@/components/dashboard/accelerator/PathwaiAcceleratorDashboardPrimitives";
import type { AcceleratorNetworkDirectoryProfile } from "@/lib/accelerator/network-directory/types";
import { pathwaiTypographyTokens as T } from "@/lib/design-system/typography/tokens";
import {
  SEARCH_EXAMPLES,
  buildSearchResultsLabel,
  buildStateTagTone,
} from "./format";
import type { NetworkDirectoryBranding } from "./directory-branding";

export function NetworkDirectorySearchPanel(args: {
  branding: NetworkDirectoryBranding;
  inferenceState: "idle" | "loading" | "ai" | "rules";
  onQueryChange: (value: string) => void;
  query: string;
  sourceProfile: AcceleratorNetworkDirectoryProfile | null;
  visibleMatchCount: number;
}) {
  const theme = args.branding.theme;

  return (
    <PathwaiDashboardPanel
      padding="20px"
      theme={theme}
      style={{ gap: 18 }}
    >
      <div
        style={{
          display: "grid",
          gap: 18,
          gridTemplateColumns: "minmax(0, 1fr)",
        }}
      >
        <div style={{ display: "grid", gap: 12 }}>
          <PathwaiDashboardSurfaceHeader
            label="Smart search"
            detail={args.branding.searchDetail}
            theme={theme}
          />

          <label style={{ position: "relative", display: "block" }}>
            <Search
              size={18}
              style={{
                position: "absolute",
                left: 14,
                top: "50%",
                transform: "translateY(-50%)",
                color: theme.palette.textSoft,
                pointerEvents: "none",
              }}
            />
            <PathwaiDashboardInput
              theme={theme}
              value={args.query}
              onChange={(event) => args.onQueryChange(event.target.value)}
              placeholder={args.branding.searchPlaceholder}
              style={{ paddingLeft: 42 }}
            />
          </label>
        </div>

        <PathwaiButtonRow gap={10}>
          {SEARCH_EXAMPLES.map((item) => (
            <PathwaiButton
              key={item}
              colorway="surface"
              size="compact"
              theme={theme}
              onClick={() => args.onQueryChange(item)}
            >
              {item}
            </PathwaiButton>
          ))}
        </PathwaiButtonRow>
      </div>

      <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
        <PathwaiTag tone={buildStateTagTone(args.inferenceState)} theme={theme}>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 6, ...T.pillLabel }}>
            <Sparkles size={14} />
            {buildSearchResultsLabel(args.query, args.visibleMatchCount)}
          </span>
        </PathwaiTag>

        {args.inferenceState === "loading" ? (
          <PathwaiTag tone="accent" theme={theme}>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 6, ...T.pillLabel }}>
              <Sparkles size={14} />
              AI ranking...
            </span>
          </PathwaiTag>
        ) : null}

        {args.inferenceState === "ai" ? (
          <PathwaiTag tone="success" theme={theme}>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 6, ...T.pillLabel }}>
              <Sparkles size={14} />
              AI-ranked
            </span>
          </PathwaiTag>
        ) : null}

        {args.sourceProfile ? (
          <PathwaiTag tone="warning" theme={theme}>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 6, ...T.pillLabel }}>
              <Target size={14} />
              Context from {args.sourceProfile.startupName}
            </span>
          </PathwaiTag>
        ) : null}
      </div>
    </PathwaiDashboardPanel>
  );
}
