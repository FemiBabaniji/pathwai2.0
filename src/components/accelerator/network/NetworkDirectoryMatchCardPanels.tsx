"use client";

import type { ReactNode } from "react";
import { Globe, Link2 } from "lucide-react";
import { PathwaiButton, PathwaiButtonRow, PathwaiFrame, PathwaiTag } from "@/components/pathwai";
import type { AcceleratorNetworkDirectoryLink, AcceleratorNetworkDirectoryProfile } from "@/lib/accelerator/network-directory/types";
import { pathwaiTypographyTokens as T } from "@/lib/design-system/typography/tokens";
import type { NetworkDirectoryBranding } from "./directory-branding";

export function SignalPanel(args: {
  aiHighlight: NetworkDirectoryBranding["aiHighlight"];
  icon: ReactNode;
  items: string[];
  label: string;
  theme: NetworkDirectoryBranding["theme"];
}) {
  return (
    <PathwaiFrame theme={args.theme} tone="surface" style={{ background: args.aiHighlight.accentSoft, borderColor: args.aiHighlight.accentBorder, padding: "14px", display: "grid", gap: 10 }}>
      <div style={{ display: "inline-flex", alignItems: "center", gap: 8, color: args.aiHighlight.accent, ...T.monoLabel }}>
        {args.icon}
        {args.label}
      </div>
      <div style={{ display: "grid", gap: 8 }}>
        {args.items.map((item) => (
          <PathwaiFrame key={item} theme={args.theme} tone="surface" style={{ padding: "12px 14px", color: args.theme.palette.textMuted, ...T.cardBody }}>
            {item}
          </PathwaiFrame>
        ))}
      </div>
    </PathwaiFrame>
  );
}

export function TagPanel(args: {
  icon: ReactNode;
  items: string[];
  label: string;
  theme: NetworkDirectoryBranding["theme"];
  tone: "accent" | "neutral";
}) {
  return (
    <PathwaiFrame theme={args.theme} tone="soft" style={{ padding: "14px", display: "grid", gap: 10 }}>
      <div style={{ display: "inline-flex", alignItems: "center", gap: 8, color: args.theme.palette.textSoft, ...T.monoLabel }}>
        {args.icon}
        {args.label}
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
        {args.items.map((item) => (
          <PathwaiTag key={item} tone={args.tone} theme={args.theme}>
            {item}
          </PathwaiTag>
        ))}
      </div>
    </PathwaiFrame>
  );
}

export function ProfileLinks(args: {
  profile: AcceleratorNetworkDirectoryProfile;
  theme: NetworkDirectoryBranding["theme"];
}) {
  if (args.profile.links.length === 0) return null;
  return (
    <PathwaiFrame theme={args.theme} tone="soft" style={{ padding: "14px", display: "grid", gap: 10 }}>
      <div style={{ color: args.theme.palette.textSoft, ...T.monoLabel }}>Profile links</div>
      <PathwaiButtonRow gap={10}>
        {args.profile.links.map((link) => (
          <ProfileLinkButton key={`${args.profile.id}-${link.kind}-${link.href}`} link={link} theme={args.theme} />
        ))}
      </PathwaiButtonRow>
    </PathwaiFrame>
  );
}

function ProfileLinkButton(args: {
  link: AcceleratorNetworkDirectoryLink;
  theme: NetworkDirectoryBranding["theme"];
}) {
  return (
    <PathwaiButton href={args.link.href} target="_blank" rel="noreferrer" colorway="surface" size="compact" theme={args.theme} leading={args.link.kind === "website" ? <Globe size={14} /> : <Link2 size={14} />}>
      {args.link.label}
    </PathwaiButton>
  );
}
