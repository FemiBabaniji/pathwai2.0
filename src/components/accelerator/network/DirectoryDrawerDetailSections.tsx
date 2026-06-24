"use client";

import { Sparkles } from "lucide-react";
import type { AcceleratorNetworkDirectoryMatch } from "@/lib/accelerator/network-directory/types";
import type { NetworkDirectoryBranding } from "./directory-branding";
import { DETAIL_STYLES, type DetailViewport } from "./directory-drawer-detail-styles";
import {
  formatRelativeTime,
  readDrawerSummary,
  readMemberNeeds,
  readMemberOffers,
} from "./directory-page-view-helpers";
import {
  DirectoryFounderAvatar,
  DirectoryIndustryTags,
  DirectoryProfileSubtitle,
  DirectoryStageSummary,
} from "./DirectoryProfilePrimitives";

function DirectorySectionLabel({
  children,
  tracking,
}: {
  children: string;
  tracking: string;
}) {
  return (
    <div className={`mb-[6px] text-[11px] font-medium uppercase text-[#87857C] ${tracking}`.trim()}>
      {children}
    </div>
  );
}

function DirectoryTagSection({
  items,
  title,
  tracking,
  gapClassName,
  variant,
}: {
  items: readonly string[];
  title: string;
  tracking: string;
  gapClassName: string;
  variant: "detail-mobile" | "detail-desktop";
}) {
  if (items.length === 0) return null;
  return (
    <div className="mb-[18px]">
      <DirectorySectionLabel tracking={tracking}>{title}</DirectorySectionLabel>
      <div className={gapClassName}>
        {items.map((item) => (
          <DirectoryIndustryTags key={item} industries={[item]} variant={variant} />
        ))}
      </div>
    </div>
  );
}

function DirectoryWhyCard({
  bodyClassName,
  cardClassName,
  text,
  tracking,
}: {
  bodyClassName: string;
  cardClassName: string;
  text: string;
  tracking: string;
}) {
  return (
    <div
      className={cardClassName}
      style={{
        background: "var(--color-ai-highlight-soft, #F0EDFB)",
        borderColor: "var(--color-ai-highlight-border, rgba(91,63,204,0.18))",
      }}
    >
      <div
        className={`mb-1 inline-flex items-center gap-[5px] text-[11px] font-medium uppercase ${tracking}`.trim()}
        style={{ color: "var(--color-ai-highlight-accent, #5B3FCC)" }}
      >
        <Sparkles className="h-[11px] w-[11px]" strokeWidth={1.8} />
        Why this match
      </div>
      <div className={bodyClassName}>{text}</div>
    </div>
  );
}

export function DirectoryDetailSections({
  branding,
  match,
  viewport,
}: {
  branding: NetworkDirectoryBranding;
  match: AcceleratorNetworkDirectoryMatch;
  viewport: DetailViewport;
}) {
  const profile = match.profile;
  const needs = readMemberNeeds(profile);
  const offers = readMemberOffers(profile);
  const whyText = match.relationshipSummary?.trim() || match.reasons[0]?.trim();
  const styles = DETAIL_STYLES[viewport];

  return (
    <>
      <div className={styles.headerClassName}>
        <DirectoryFounderAvatar
          founderName={profile.founderName}
          profileId={profile.id}
          variant={styles.avatarVariant}
        />
        <div className="min-w-0 flex-1">
          <div className={styles.titleClassName}>{profile.founderName}</div>
          <DirectoryProfileSubtitle
            founderRole={profile.founderRole}
            startupName={profile.startupName}
            className={styles.subtitleClassName}
          />
          <div className={styles.chipGapClassName}>
            <DirectoryIndustryTags industries={profile.industries} variant={styles.industryVariant} />
            {profile.stage ? (
              <DirectoryStageSummary profile={profile} variant={styles.stageVariant} />
            ) : null}
          </div>
        </div>
      </div>

      {whyText ? (
        <DirectoryWhyCard
          bodyClassName={styles.whyBodyClassName}
          cardClassName={styles.whyCardClassName}
          text={whyText}
          tracking={viewport === "mobile" ? "tracking-[0.04em]" : "tracking-[0.01em]"}
        />
      ) : null}

      <div className={styles.sectionSpacingClassName}>
        <DirectorySectionLabel tracking={styles.sectionLabelTracking}>About</DirectorySectionLabel>
        <div className={styles.aboutBodyClassName}>{readDrawerSummary(match)}</div>
      </div>

      <DirectoryTagSection gapClassName={styles.tagGapClassName} items={needs} title="Looking for" tracking={styles.sectionLabelTracking} variant={styles.industryVariant} />
      <DirectoryTagSection gapClassName={styles.tagGapClassName} items={offers} title="Can offer" tracking={styles.sectionLabelTracking} variant={styles.industryVariant} />

      <div>
        <DirectorySectionLabel tracking={styles.sectionLabelTracking}>Details</DirectorySectionLabel>
        <div className={styles.detailGridClassName}>
          <div className="text-[#87857C]">Cohort</div>
          <div className="text-[#1B1B18]">{profile.cohort ?? "Accelerator member"}</div>
          <div className="text-[#87857C]">Location</div>
          <div className="text-[#1B1B18]">{profile.founderLocation ?? "Not listed"}</div>
          <div className="text-[#87857C]">{branding.startupLabel}</div>
          <div className="text-[#1B1B18]">{profile.startupName}</div>
          <div className="text-[#87857C]">Last active</div>
          <div suppressHydrationWarning className="text-[#1B1B18]">{formatRelativeTime(profile.updatedAt)}</div>
        </div>
      </div>
    </>
  );
}
