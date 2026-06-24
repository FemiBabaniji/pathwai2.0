"use client";

import { ChevronRight, Sparkles } from "lucide-react";
import type { AcceleratorNetworkDirectoryMatch } from "@/lib/accelerator/network-directory/types";
import {
  formatRelativeTime,
  readMatchReasonSnippet,
  readMobileHeadline,
  readMobileSupportLine,
} from "./directory-page-view-helpers";
import {
  DirectoryFounderAvatar,
  DirectoryIndustryTags,
  DirectoryProfileSubtitle,
  DirectoryReasonBadge,
  DirectoryStageSummary,
} from "./DirectoryProfilePrimitives";

export function DirectoryMobileCards({
  highlightedIds,
  matches,
  onSelect,
  showMatchRank,
}: {
  highlightedIds?: ReadonlySet<string> | null;
  matches: readonly AcceleratorNetworkDirectoryMatch[];
  onSelect: (match: AcceleratorNetworkDirectoryMatch) => void;
  showMatchRank: boolean;
}) {
  return (
    <div className="space-y-2 sm:hidden">
      {matches.map((match) => {
        const profile = match.profile;
        const reasonSnippet = readMatchReasonSnippet(match);
        const matchScore = Math.max(0, Math.min(100, Math.round(match.score * 100)));
        const isHighlighted = highlightedIds?.has(profile.id) ?? false;

        return (
          <button
            key={profile.id}
            type="button"
            onClick={() => onSelect(match)}
            data-export-highlighted={isHighlighted ? "true" : undefined}
            className="w-full rounded-[10px] border border-[rgba(27,27,24,0.08)] bg-white p-[14px] text-left shadow-[0_1px_0_rgba(27,27,24,0.02)] transition active:scale-[0.995]"
            style={{
              background: isHighlighted ? "var(--color-ai-highlight-soft,#F0EDFB)" : "#FFFFFF",
              borderColor: isHighlighted
                ? "var(--color-ai-highlight-border,rgba(91,63,204,0.18))"
                : "rgba(27,27,24,0.08)",
            }}
          >
            <div className="flex items-start gap-3">
              <DirectoryFounderAvatar founderName={profile.founderName} profileId={profile.id} variant="card" />
              <div className="min-w-0 flex-1">
                <div className="flex items-start gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[14px] font-medium tracking-[-0.01em] text-[#1B1B18]">
                      {profile.founderName}
                    </div>
                    <DirectoryProfileSubtitle founderRole={profile.founderRole} startupName={profile.startupName} className="mt-0.5 truncate text-[11.5px] text-[#87857C]" />
                  </div>
                  {showMatchRank ? (
                    <span className="inline-flex shrink-0 items-center gap-[5px] rounded-full px-[8px] py-[4px] text-[11px] font-medium" style={{ background: "linear-gradient(135deg, rgba(91,63,204,0.12), rgba(199,125,255,0.08))", color: "var(--color-ai-highlight-accent, #5B3FCC)" }}>
                      <Sparkles className="h-[10px] w-[10px]" strokeWidth={1.8} />
                      {matchScore}
                    </span>
                  ) : (
                    <span suppressHydrationWarning className="shrink-0 whitespace-nowrap text-[11px] text-[#87857C]">
                      {formatRelativeTime(profile.updatedAt)}
                    </span>
                  )}
                </div>
                <div className="mt-[7px] flex flex-wrap items-center gap-[8px] text-[11.5px] text-[#87857C]">
                  <DirectoryStageSummary profile={profile} variant="card" />
                  <span className="text-[#B6B3A8]">·</span>
                  <span className="truncate">{profile.cohort ?? "Accelerator member"}</span>
                </div>
                <div className="mt-[5px] truncate text-[11.5px] text-[#87857C]">
                  {readMobileHeadline(profile)}
                </div>
                {showMatchRank && reasonSnippet ? (
                  <DirectoryReasonBadge text={reasonSnippet} variant="card" />
                ) : null}
                <div className="mt-3 flex flex-wrap gap-1">
                  <DirectoryIndustryTags industries={profile.industries} limit={2} variant="card" />
                </div>
                {!showMatchRank ? (
                  <div suppressHydrationWarning className="mt-3 text-[13px] text-[#87857C]">
                    Last active {formatRelativeTime(profile.updatedAt)}
                  </div>
                ) : null}
                <div className="mt-3 flex items-center justify-between gap-3">
                  <div className="text-[11.5px] text-[#87857C]">
                    {readMobileSupportLine(profile)}
                  </div>
                  <div className="inline-flex items-center gap-[5px] text-[11.5px] font-medium text-[#46443E]">
                    View
                    <ChevronRight className="h-[13px] w-[13px]" strokeWidth={1.8} />
                  </div>
                </div>
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
}
