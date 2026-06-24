import "client-only";
import { Sparkles } from "lucide-react";
import type { AcceleratorNetworkDirectoryProfile } from "@/lib/accelerator/network-directory/types";
import { buildFounderInitials } from "./format";
import {
  AVATAR_VARIANTS,
  INDUSTRY_VARIANTS,
  REASON_VARIANTS,
  STAGE_VARIANTS,
  type AvatarVariant,
  type IndustryVariant,
  type ReasonVariant,
  type StageVariant,
} from "./directory-profile-primitives-config";
import { readAvatarTone, readStageTone } from "./directory-page-view-helpers";

export function DirectoryFounderAvatar({
  founderName,
  profileId,
  selected = false,
  variant,
}: {
  founderName: string;
  profileId: string;
  selected?: boolean;
  variant: AvatarVariant;
}) {
  const config = AVATAR_VARIANTS[variant];
  const avatarTone = readAvatarTone(profileId);
  const background = config.dark || selected ? "#1B1B18" : avatarTone.background;
  const color = config.dark || selected ? "#FFFFFF" : avatarTone.color;

  return (
    <div className={config.className} style={{ background, color }}>
      {buildFounderInitials(founderName)}
    </div>
  );
}

export function DirectoryProfileSubtitle({
  founderRole,
  startupName,
  className,
}: {
  founderRole?: string | null;
  startupName: string;
  className: string;
}) {
  return <div className={className}>{startupName}{founderRole ? ` · ${founderRole}` : ""}</div>;
}

export function DirectoryIndustryTags({
  industries,
  limit,
  variant,
}: {
  industries: readonly string[];
  limit?: number;
  variant: IndustryVariant;
}) {
  const config = INDUSTRY_VARIANTS[variant];
  const visibleIndustries = typeof limit === "number" ? industries.slice(0, limit) : industries;
  const hiddenCount = typeof limit === "number" ? Math.max(0, industries.length - visibleIndustries.length) : 0;

  return (
    <>
      {visibleIndustries.map((industry) => (
        <span key={industry} className={config.chipClassName}>
          {industry}
        </span>
      ))}
      {hiddenCount > 0 && config.overflowClassName ? (
        <span className={config.overflowClassName}>+{hiddenCount}</span>
      ) : null}
    </>
  );
}

export function DirectoryStageSummary({
  profile,
  variant,
}: {
  profile: AcceleratorNetworkDirectoryProfile;
  variant: StageVariant;
}) {
  const config = STAGE_VARIANTS[variant];
  const stageTone = readStageTone(profile);
  const label = profile.stage ?? "Profile";

  if (config.pill) {
    return (
      <span className={config.wrapperClassName}>
        {config.dot ? (
          <span className="inline-block h-[5px] w-[5px] rounded-full" style={{ background: stageTone.dot }} />
        ) : null}
        {label}
      </span>
    );
  }

  return (
    <>
      <div className={config.wrapperClassName}>
        {config.dot ? (
          <span className="inline-block h-[5px] w-[5px] rounded-full" style={{ background: stageTone.dot }} />
        ) : null}
        <span className={config.labelClassName}>{label}</span>
      </div>
      {config.cohortClassName ? (
        <div className={config.cohortClassName}>{profile.cohort ?? "Accelerator member"}</div>
      ) : null}
    </>
  );
}

export function DirectoryReasonBadge({
  text,
  variant,
}: {
  text: string;
  variant: ReasonVariant;
}) {
  return (
    <div
      className={REASON_VARIANTS[variant]}
      style={{
        background: "var(--color-ai-highlight-soft, #F0EDFB)",
        color: "var(--color-ai-highlight-accent, #5B3FCC)",
      }}
    >
      <Sparkles
        className={variant === "card" ? "mt-[1px] h-[11px] w-[11px] shrink-0" : "h-[10px] w-[10px] shrink-0"}
        strokeWidth={1.8}
      />
      <span className="truncate">{text}</span>
    </div>
  );
}
