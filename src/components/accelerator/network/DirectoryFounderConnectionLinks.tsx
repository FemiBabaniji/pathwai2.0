"use client";

import { CalendarDays, Globe2, Link2 } from "lucide-react";
import {
  FACEBOOK_ICON,
  GITHUB_ICON,
  INSTAGRAM_ICON,
  LINKEDIN_ICON,
  THREADS_ICON,
  X_ICON,
  YOUTUBE_ICON,
  type BrandIconGlyph,
} from "@/lib/brand-icons";
import type {
  AcceleratorNetworkDirectoryLink,
  AcceleratorNetworkDirectoryLinkKind,
} from "@/lib/accelerator/network-directory/types";

export function DirectoryFounderConnectionLinks({
  links,
}: {
  links: readonly AcceleratorNetworkDirectoryLink[];
}) {
  if (links.length === 0) {
    return (
      <div className="mt-5 rounded-[6px] border border-dashed border-[rgba(27,27,24,0.14)] bg-white px-4 py-3">
        <div className="text-[11px] font-semibold uppercase tracking-[0.05em] text-[#87857C]">Connection links</div>
        <div className="mt-1 text-[13px] text-[#6F6C63]">No public social links published yet.</div>
      </div>
    );
  }

  return (
    <div className="mt-5 rounded-[8px] border border-[rgba(27,27,24,0.1)] bg-white p-4 shadow-[0_1px_0_rgba(27,27,24,0.03)]">
      <div className="mb-3 flex items-center justify-between gap-3">
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-[0.05em] text-[#87857C]">Connection links</div>
          <div className="mt-1 text-[13px] text-[#46443E]">Open the founder or company surface directly.</div>
        </div>
        <span className="rounded-[4px] bg-[#F1F0EC] px-2 py-1 font-mono text-[11px] text-[#6F6C63]">{links.length}</span>
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        {links.map((link) => (
          <ConnectionLinkCard key={`${link.kind}:${link.href}`} link={link} />
        ))}
      </div>
    </div>
  );
}

function ConnectionLinkCard({ link }: { link: AcceleratorNetworkDirectoryLink }) {
  return (
    <a
      href={link.href}
      rel="noreferrer"
      target="_blank"
      className="group flex min-w-0 items-center gap-3 rounded-[7px] border border-[rgba(27,27,24,0.1)] bg-[#FBFBFA] px-3 py-3 text-[#1B1B18] transition hover:border-[rgba(27,27,24,0.18)] hover:bg-white"
    >
      <ConnectionLinkIcon kind={link.kind} />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[13px] font-semibold">{formatConnectionLabel(link)}</span>
        <span className="block truncate text-[11px] text-[#87857C]">{formatConnectionHref(link.href)}</span>
      </span>
      <Link2 className="h-3.5 w-3.5 shrink-0 text-[#B6B3A8] transition group-hover:text-[#46443E]" />
    </a>
  );
}

function ConnectionLinkIcon({ kind }: { kind: AcceleratorNetworkDirectoryLinkKind }) {
  const icon = readBrandIcon(kind);
  if (icon) {
    return (
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[7px] bg-white ring-1 ring-[rgba(27,27,24,0.08)]">
        <svg aria-hidden="true" className="h-[18px] w-[18px]" fill={`#${icon.hex}`} role="img" viewBox="0 0 24 24">
          <path d={icon.path} />
        </svg>
      </span>
    );
  }

  const fallbackIcon = kind === "schedule"
    ? <CalendarDays className="h-[18px] w-[18px]" />
    : kind === "website"
      ? <Globe2 className="h-[18px] w-[18px]" />
      : <Link2 className="h-[18px] w-[18px]" />;
  return (
    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[7px] bg-[#F1F0EC] text-[#46443E]">
      {fallbackIcon}
    </span>
  );
}

function readBrandIcon(kind: AcceleratorNetworkDirectoryLinkKind): BrandIconGlyph | null {
  switch (kind) {
    case "facebook":
      return FACEBOOK_ICON;
    case "github":
      return GITHUB_ICON;
    case "instagram":
      return INSTAGRAM_ICON;
    case "linkedin":
      return LINKEDIN_ICON;
    case "threads":
      return THREADS_ICON;
    case "twitter":
    case "x":
      return X_ICON;
    case "youtube":
      return YOUTUBE_ICON;
    default:
      return null;
  }
}

function formatConnectionLabel(link: AcceleratorNetworkDirectoryLink) {
  if (link.kind === "twitter" || link.kind === "x") return "X";
  return link.label;
}

function formatConnectionHref(href: string) {
  try {
    const url = new URL(href);
    return url.hostname.replace(/^www\./, "");
  } catch {
    return href.replace(/^https?:\/\//, "");
  }
}

export function readWorkspaceConnectionLinks(links: readonly AcceleratorNetworkDirectoryLink[]) {
  const rank: Record<AcceleratorNetworkDirectoryLinkKind, number> = {
    linkedin: 0,
    x: 1,
    twitter: 1,
    instagram: 2,
    threads: 3,
    github: 4,
    youtube: 5,
    facebook: 6,
    website: 7,
    founder: 8,
    demo: 9,
    schedule: 10,
    link: 11,
  };
  return [...links]
    .filter((link) => link.href.trim().length > 0)
    .sort((left, right) => rank[left.kind] - rank[right.kind])
    .slice(0, 6);
}
