"use client";

import { ExternalLink, Search, Sparkles } from "lucide-react";
import { useRouter } from "next/navigation";
import { InternalPrefetchAnchor } from "@/components/shared/InternalPrefetchAnchor";
import { prefetchInternalRouteOnce } from "@/lib/navigation/client-route-prefetch";
import type { AcceleratorNetworkDirectoryMatch } from "@/lib/accelerator/network-directory/types";
import { buildProfilePortalHref } from "./directory-page-helpers";
import {
  formatRelativeTime,
  readMatchReasonSnippet,
  readVisibleWebsite,
} from "./directory-page-view-helpers";
import {
  DirectoryFounderAvatar,
  DirectoryIndustryTags,
  DirectoryProfileSubtitle,
  DirectoryReasonBadge,
  DirectoryStageSummary,
} from "./DirectoryProfilePrimitives";

export function DirectoryDesktopTable({
  accessPortalSlug,
  accessToken,
  accessiblePortalSlugs,
  allowCrossPortalNavigation = false,
  highlightedIds,
  inviteToken,
  matches,
  onSelect,
  selectedId,
  scrollBody = false,
  showMatchRank,
}: {
  accessPortalSlug?: string | null;
  accessToken?: string | null;
  accessiblePortalSlugs?: readonly string[] | null;
  allowCrossPortalNavigation?: boolean;
  highlightedIds?: ReadonlySet<string> | null;
  inviteToken?: string | null;
  matches: readonly AcceleratorNetworkDirectoryMatch[];
  onSelect: (match: AcceleratorNetworkDirectoryMatch) => void;
  selectedId: string | null;
  scrollBody?: boolean;
  showMatchRank: boolean;
}) {
  const router = useRouter();
  const columnTemplate =
    "32px minmax(0, 2.4fr) minmax(180px, 1.4fr) minmax(180px, 1.4fr) 96px 60px";
  const containerClassName = scrollBody
    ? "hidden overflow-hidden rounded-[10px] border border-[rgba(27,27,24,0.08)] bg-white sm:block lg:flex lg:min-h-0 lg:flex-1 lg:flex-col"
    : "hidden overflow-hidden rounded-[10px] border border-[rgba(27,27,24,0.08)] bg-white sm:block";
  const bodyClassName = scrollBody ? "lg:h-0 lg:min-h-0 lg:flex-1 lg:overflow-y-auto" : undefined;

  return (
    <div className={containerClassName}>
      <div
        className="grid gap-[14px] border-b border-[rgba(27,27,24,0.08)] px-4 py-[9px] text-[11px] font-[450] tracking-[0.01em] text-[#87857C]"
        style={{ gridTemplateColumns: columnTemplate }}
      >
        <div />
        <div>Member</div>
        <div>Industries</div>
        <div>Stage · cohort</div>
        <div>
          {showMatchRank ? (
            <span className="inline-flex items-center gap-1 text-[var(--color-ai-highlight-accent,#5B3FCC)]">
              <Sparkles className="h-[10px] w-[10px]" strokeWidth={1.8} />
              Match
            </span>
          ) : (
            "Last active"
          )}
        </div>
        <div />
      </div>

      <div className={bodyClassName}>
        {matches.map((match) => {
          const profile = match.profile;
          const website = readVisibleWebsite(profile);
          const reasonSnippet = readMatchReasonSnippet(match);
          const portalHref = buildProfilePortalHref({
            accessPortalSlug,
            accessToken,
            accessiblePortalSlugs,
            allowCrossPortalNavigation,
            inviteToken,
            profile,
          });
          const matchScore = Math.max(0, Math.min(100, Math.round(match.score * 100)));
          const isSelected = selectedId === profile.id;
          const isHighlighted = highlightedIds?.has(profile.id) ?? false;
          const prefetchPortalRoute = () => {
            if (!portalHref) {
              return;
            }

            prefetchInternalRouteOnce({
              href: portalHref,
              router,
            });
          };

          return (
            <button
              key={profile.id}
              type="button"
              onClick={() => onSelect(match)}
              data-export-highlighted={isHighlighted ? "true" : undefined}
              onFocus={prefetchPortalRoute}
              onMouseEnter={prefetchPortalRoute}
              className="grid w-full items-center gap-3 border-b border-[rgba(27,27,24,0.08)] px-4 py-3 text-left transition hover:bg-[#F6F5F2]"
              style={{
                background: isSelected
                  ? "#F6F5F2"
                  : isHighlighted
                    ? "var(--color-ai-highlight-soft,#F0EDFB)"
                    : "transparent",
                boxShadow: isHighlighted
                  ? "inset 0 0 0 1px var(--color-ai-highlight-border,rgba(91,63,204,0.18))"
                  : undefined,
                gridTemplateColumns: columnTemplate,
              }}
            >
              <DirectoryFounderAvatar founderName={profile.founderName} profileId={profile.id} selected={isSelected} variant="table" />
              <div className="min-w-0">
                <div className="truncate text-[13.5px] font-medium text-[#1B1B18]">{profile.founderName}</div>
                <DirectoryProfileSubtitle founderRole={profile.founderRole} startupName={profile.startupName} className="mt-0.5 truncate text-[12px] text-[#87857C]" />
                {showMatchRank && reasonSnippet ? (
                  <DirectoryReasonBadge text={reasonSnippet} variant="table" />
                ) : null}
              </div>
              <div className="flex flex-wrap gap-1">
                <DirectoryIndustryTags industries={profile.industries} limit={2} variant="table" />
              </div>
              <div className="min-w-0">
                <DirectoryStageSummary profile={profile} variant="table" />
              </div>
              <div>
                {showMatchRank ? (
                  <div className="inline-flex items-center gap-[6px] text-[12.5px] text-[#46443E]">
                    <span className="h-[3px] w-9 overflow-hidden rounded-full bg-[rgba(27,27,24,0.08)]">
                      <span
                        className="block h-full rounded-full"
                        style={{
                          width: `${matchScore}%`,
                          background: "var(--color-ai-highlight-accent, #5B3FCC)",
                        }}
                      />
                    </span>
                    <span>{matchScore}</span>
                  </div>
                ) : (
                  <div suppressHydrationWarning className="text-[12px] text-[#87857C]">
                    {formatRelativeTime(profile.updatedAt)}
                  </div>
                )}
              </div>
              <div className="flex justify-end gap-1">
                {portalHref ? (
                  <InternalPrefetchAnchor href={portalHref} onClick={(event) => event.stopPropagation()} className="grid h-6 w-6 place-items-center rounded-[6px] border border-[rgba(27,27,24,0.14)] bg-white text-[#46443E] transition hover:border-[rgba(27,27,24,0.22)] hover:bg-[#F1F0EC] hover:text-[#1B1B18]" title="Open profile">
                    <ExternalLink className="h-3 w-3" strokeWidth={1.6} />
                  </InternalPrefetchAnchor>
                ) : null}
                {website ? (
                  <a href={website.href} target="_blank" rel="noreferrer" onClick={(event) => event.stopPropagation()} className="grid h-6 w-6 place-items-center rounded-[6px] border border-[rgba(27,27,24,0.14)] bg-white text-[#46443E] transition hover:border-[rgba(27,27,24,0.22)] hover:bg-[#F1F0EC] hover:text-[#1B1B18]" title={website.label}>
                    <Search className="h-3 w-3" strokeWidth={1.6} />
                  </a>
                ) : null}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
