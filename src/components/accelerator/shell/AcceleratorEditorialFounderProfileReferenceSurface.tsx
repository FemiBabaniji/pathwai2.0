"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type ChangeEvent, type ReactNode } from "react";
import {
  ArrowUpRight,
  Building2,
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock3,
  FileText,
  MapPin,
  Plus,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import {
  REVENUE_STATUS_OPTIONS,
  STARTUP_STAGE_OPTIONS,
} from "@/lib/accelerator/intake/mapping";
import {
  buildOpenToCardPrimitivesFromLabels,
  buildOpenToCardPrimitivesFromValue,
  parseOpenToCardLabels,
  serializeOpenToCardLabels,
} from "@/lib/accelerator/open-to-card-primitives";
import {
  buildProgramGoalCardPrimitivesFromValues,
  serializeProgramGoalCardLabels,
  serializeProgramGoalCardTargets,
  type ProgramGoalCardPrimitiveData,
} from "@/lib/accelerator/program-goal-card-primitives";
import type {
  AcceleratorDataPack,
  AcceleratorPresentation,
} from "@/lib/accelerator/packet/types";
import { buildTenantPortalApiPath } from "@/lib/accelerator/portal-routes";
import type {
  ContactRenderEntry,
  DocumentsRenderEntry,
  FounderIdentityRenderEntry,
  FounderSnapshotRenderEntry,
  LatestActivityRenderEntry,
  MetricStripRenderEntry,
  OpenToRenderEntry,
  ProgramGoalsRenderEntry,
  VentureSummaryRenderEntry,
} from "@/lib/accelerator/portfolio";
import type { AssignedMentorPortalMentor } from "@/lib/accelerator/mentors/portal-requests";
import type {
  AcceleratorMentorAssignmentRecord,
  AcceleratorMentorRecord,
  AcceleratorMentorRegistry,
} from "@/lib/accelerator/mentors/service-shared";
import type { AcceleratorTeamCard } from "@/components/accelerator/sections/types";
import { DocumentsDefault } from "@/components/accelerator/portfolio/widgets/documents/default";
import { OpenToCard } from "@/components/accelerator/portfolio/widgets/open-to/primitives/OpenToCard";
import { ProgramGoalCard } from "@/components/accelerator/portfolio/widgets/program-goals/primitives/ProgramGoalCard";
import {
  resolveInlineDocumentTypeLabel,
} from "@/components/accelerator/portfolio/widgets/documents/shared";
import { BFN_SETTINGS_TOKENS } from "@/components/dashboard/accelerator/settings/BfnSettingsUi";
import {
  buildAcceleratorAiHighlightCssVariables,
  resolveAcceleratorAiHighlightTokens,
} from "@/lib/accelerator/ai-highlight";
import { prepareFounderIdentityImageDataUrl } from "@/lib/accelerator/founder-identity-image";
import type { PortalControllerContext } from "@/lib/controller/types";
import { PathwaiButton } from "@/components/pathwai";
import { useAcceleratorPortalSkin } from "./accelerator-portal-skin";
import { FounderNoteDrawerContent } from "./founder-note-drawer/FounderNoteDrawerContent";
import { FounderProfileQuickLinks } from "./FounderProfileQuickLinks";
import { FounderWorkspaceTopNav } from "./FounderWorkspaceTopNav";
import {
  InlineEditableSelect,
  InlineEditableText,
} from "./FounderWidgetEditorPrimitives";
import { useFounderPortalEditing } from "./FounderPortalEditingContext";
import {
  InlineEditableActions,
  useUnsavedNavigationGuard,
} from "./founder-widget-editor-primitives/InlineEditableShared";
import { MemberSelector, type Member as SelectorMember } from "@/components/ui/member-selector";

type DrawerEntry = {
  content: ReactNode;
  id: string;
  parentLabel: string;
  title: string;
};

type ProfileTeamMember = AcceleratorTeamCard & {
  initials: string;
  tone: string;
};

type ProfileAssignedMentor = AssignedMentorPortalMentor & {
  initials: string;
  tone: string;
};

type TeamDirectoryDetail = {
  href?: string | null;
  label: string;
  value: string;
};

type TeamDirectoryEntry = {
  avatar: string | null;
  chips: string[];
  details: TeamDirectoryDetail[];
  id: string;
  initials: string;
  kind: "member" | "mentor";
  linkHref: string | null;
  linkLabel: string | null;
  meta: string | null;
  name: string;
  preview: string | null;
  sectionLabel: string;
  title: string;
  tone: string;
};

type AssignedMentorsPayload = {
  assignedMentors?: AssignedMentorPortalMentor[];
};

type MentorRegistryPayload = {
  assignments?: AcceleratorMentorAssignmentRecord[];
  mentors?: AcceleratorMentorRecord[];
};

const TEAM_TONES = [
  { background: "#EFE6D9", color: "#6B4F20" },
  { background: "#DEE6F0", color: "#294166" },
  { background: "#E5E1EE", color: "#443873" },
  { background: "#E1EEE6", color: "#28583E" },
  { background: "#F2E7D8", color: "#734F1D" },
] as const;

const PORTAL_PROFILE_TOKENS = {
  "--color-bfn-bg": "#faf9f5",
  "--color-bfn-surface": "#ffffff",
  "--color-bfn-surface-alt": "#f4f3ee",
  "--color-bfn-surface-hover": "#f7f6f1",
  "--color-bfn-ink": "#1a1a1a",
  "--color-bfn-ink-2": "#3a3a39",
  "--color-bfn-ink-3": "#6b6a64",
  "--color-bfn-ink-4": "#8c8b84",
  "--color-bfn-line": "#e8e7df",
  "--color-bfn-line-2": "#d8d7cd",
  "--color-bfn-line-3": "#b8b7af",
  "--color-bfn-accent": "#5547ff",
  "--color-bfn-accent-soft": "#ecebff",
  "--color-bfn-ok": "#15a44e",
  "--color-bfn-ok-soft": "#eaf6ee",
  "--color-bfn-warn": "#b07300",
  "--color-bfn-warn-soft": "#fbf3df",
} as CSSProperties;

function compact<T>(values: Array<T | null | undefined | false>) {
  return values.filter(Boolean) as T[];
}

function toneForIndex(index: number) {
  const tone = TEAM_TONES[index % TEAM_TONES.length]!;
  return `${tone.background}|${tone.color}`;
}

function initialsFromName(value: string | null | undefined) {
  return (value ?? "")
    .split(/\s+/g)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("") || "BF";
}

function lower(value: string | null | undefined) {
  return (value ?? "").toLowerCase();
}

function firstFilledValue(values: readonly string[] | null | undefined) {
  return values?.find((value) => value.trim().length > 0) ?? null;
}

function firstFilledText(...values: Array<string | null | undefined>) {
  for (const value of values) {
    if (typeof value === "string" && value.trim().length > 0) {
      return value;
    }
  }

  return "";
}

function resolveFounderSnapshotBiography(founderSnapshot: FounderSnapshotRenderEntry | null) {
  const biographySection = founderSnapshot?.drilldownState.sections.find((section) => lower(section.label) === "biography");
  return firstFilledValue(biographySection?.values);
}

function formatActivityMeta(item: LatestActivityRenderEntry["defaultState"]["items"][number]) {
  return item.at ?? item.widgetLabel ?? "Recent";
}

function formatDomainLabel(href: string | null | undefined) {
  if (!href) return null;

  try {
    return new URL(href).hostname.replace(/^www\./, "");
  } catch {
    return href.replace(/^https?:\/\//, "");
  }
}

function findSocialHandle(handles: readonly string[] | null | undefined, pattern: string) {
  return handles?.find((value) => lower(value).includes(pattern)) ?? null;
}

function compactPreviewMeta(value: string | null | undefined) {
  return (value ?? "").replace(/^[,\s]+/g, "").trim();
}

function normalizeDetailValue(value: string | null | undefined) {
  return compactPreviewMeta(value).replace(/\s+/g, " ").toLowerCase();
}

function buildTeamMembers(args: {
  dataPack: AcceleratorDataPack;
  founderIdentity: FounderIdentityRenderEntry | null;
}) {
  const seen = new Set<string>();

  const founderFallback = args.founderIdentity
    ? [{
        name: args.founderIdentity.defaultState.founderName,
        role: compactPreviewMeta(args.founderIdentity.defaultState.founderTitle) || "Founder",
        bio: args.dataPack.founder.bio,
        location: args.founderIdentity.defaultState.location,
        link: args.dataPack.founder.link,
      }]
    : [];

  return compact([
    ...args.dataPack.team.founders,
    ...args.dataPack.team.members,
    ...args.dataPack.team.advisors,
    ...founderFallback,
  ])
    .filter((member) => {
      const key = `${member.name}:${member.role}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .map((member, index) => ({
      ...member,
      initials: initialsFromName(member.name),
      tone: toneForIndex(index),
    })) satisfies ProfileTeamMember[];
}

function buildAssignedMentorMembers(args: {
  assignedMentors: readonly AssignedMentorPortalMentor[];
}) {
  return args.assignedMentors.map((mentor, index) => ({
    ...mentor,
    initials: initialsFromName(mentor.name),
    tone: toneForIndex(index),
  })) satisfies ProfileAssignedMentor[];
}

function sortAssignedMentors(assignedMentors: readonly AssignedMentorPortalMentor[]) {
  return [...assignedMentors].sort((left, right) => (
    left.name.localeCompare(right.name) || left.mentorId.localeCompare(right.mentorId)
  ));
}

function mapMentorRecordToAssignedMentor(mentor: AcceleratorMentorRecord): AssignedMentorPortalMentor {
  return {
    mentorId: mentor.id,
    name: mentor.name,
    headline: mentor.headline,
    linkedinUrl: mentor.linkedinUrl,
    industries: mentor.industries,
    expertise: mentor.expertise,
    strengths: mentor.strengths,
    topics: mentor.topics,
    availability: mentor.availability,
    notes: mentor.notes,
  };
}

function formatAvailabilityLabel(value: AssignedMentorPortalMentor["availability"]) {
  return value.replace(/_/g, " ");
}

function buildSelectorAvatar(initials: string, tone: string) {
  const [background, color] = tone.split("|");
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 96 96">
      <circle cx="48" cy="48" r="48" fill="${background}"/>
      <text x="50%" y="54%" text-anchor="middle" dominant-baseline="middle" font-family="Inter, Arial, sans-serif" font-size="30" font-weight="700" fill="${color}">${initials}</text>
    </svg>
  `;
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

function buildTeamDirectoryEntries(args: {
  assignedMentorMembers: readonly ProfileAssignedMentor[];
  teamMembers: readonly ProfileTeamMember[];
}) {
  const memberEntries = args.teamMembers.map((member) => ({
    avatar: buildSelectorAvatar(member.initials, member.tone),
    chips: [],
    details: compact<TeamDirectoryDetail>([
      member.bio
        ? {
            label: "Background",
            value: member.bio,
          }
        : null,
      member.location
        ? {
            label: "Location",
            value: member.location,
          }
        : null,
      member.link
        ? {
            href: member.link,
            label: "Profile",
            value: formatDomainLabel(member.link) ?? member.link,
          }
        : null,
    ]),
    id: `member:${member.name}:${member.role || "team-member"}`,
    initials: member.initials,
    kind: "member" as const,
    linkHref: member.link ?? null,
    linkLabel: member.link ? (formatDomainLabel(member.link) ?? member.link) : null,
    meta: compactPreviewMeta(member.location) || null,
    name: member.name,
    preview: member.bio?.trim() || null,
    sectionLabel: "Members",
    title: compactPreviewMeta(member.role) || "Team member",
    tone: member.tone,
  })) satisfies TeamDirectoryEntry[];

  const mentorEntries = args.assignedMentorMembers.map((mentor) => ({
    avatar: buildSelectorAvatar(mentor.initials, mentor.tone),
    chips: compact([
      ...mentor.expertise.slice(0, 2),
      ...mentor.topics.slice(0, 1),
      ...mentor.industries.slice(0, 1),
    ]).slice(0, 4),
    details: compact<TeamDirectoryDetail>([
      {
        label: "Availability",
        value: formatAvailabilityLabel(mentor.availability),
      },
      mentor.headline
        ? {
            label: "Role",
            value: mentor.headline,
          }
        : null,
      mentor.expertise.length > 0
        ? {
            label: "Expertise",
            value: mentor.expertise.join(", "),
          }
        : null,
      mentor.topics.length > 0
        ? {
            label: "Topics",
            value: mentor.topics.join(", "),
          }
        : null,
      mentor.industries.length > 0
        ? {
            label: "Industries",
            value: mentor.industries.join(", "),
          }
        : null,
      mentor.strengths.length > 0
        ? {
            label: "Strengths",
            value: mentor.strengths.join(", "),
          }
        : null,
      mentor.notes
        ? {
            label: "Notes",
            value: mentor.notes,
          }
        : null,
      mentor.linkedinUrl
        ? {
            href: mentor.linkedinUrl,
            label: "LinkedIn",
            value: formatDomainLabel(mentor.linkedinUrl) ?? mentor.linkedinUrl,
          }
        : null,
    ]),
    id: `mentor:${mentor.mentorId}`,
    initials: mentor.initials,
    kind: "mentor" as const,
    linkHref: mentor.linkedinUrl ?? null,
    linkLabel: mentor.linkedinUrl ? (formatDomainLabel(mentor.linkedinUrl) ?? mentor.linkedinUrl) : null,
    meta: formatAvailabilityLabel(mentor.availability),
    name: mentor.name,
    preview: mentor.notes
      ?? (mentor.expertise.length > 0
        ? `Supports ${mentor.expertise.slice(0, 2).join(" and ")}.`
        : mentor.headline),
    sectionLabel: "Assigned mentors",
    title: compactPreviewMeta(mentor.headline) || "Assigned mentor",
    tone: mentor.tone,
  })) satisfies TeamDirectoryEntry[];

  return {
    memberEntries,
    mentorEntries,
    entries: [...memberEntries, ...mentorEntries],
  };
}

function QuietActionButton({
  children,
  className = "",
  onClick,
  style,
  type = "button",
}: {
  children: ReactNode;
  className?: string;
  onClick?: () => void;
  style?: CSSProperties;
  type?: "button" | "submit";
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      className={`inline-flex h-[30px] items-center gap-1.5 rounded-[6px] border px-3 text-[13px] font-[450] transition ${className}`}
      style={{
        background: "var(--color-bfn-surface)",
        borderColor: "var(--color-bfn-line-2)",
        color: "var(--color-bfn-ink-2)",
        boxShadow: "0 1px 0 rgba(27,27,24,0.02)",
        ...style,
      }}
    >
      {children}
    </button>
  );
}

function QuietCard({
  body,
  icon,
  onClick,
  span,
  title,
}: {
  body: ReactNode;
  icon: ReactNode;
  onClick: () => void;
  span: 2 | 3 | 4 | 6;
  title: string;
}) {
  const spanClass = span === 6
    ? "md:col-span-6"
    : span === 4
      ? "md:col-span-4"
      : span === 3
        ? "md:col-span-3"
        : "md:col-span-2";

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`Open ${title}`}
      className={`col-span-2 flex min-h-[140px] flex-col overflow-hidden rounded-[10px] border bg-white p-4 text-left transition hover:-translate-y-0.5 hover:shadow-[0_1px_2px_rgba(27,27,24,0.04),0_4px_12px_rgba(27,27,24,0.04)] ${spanClass}`}
      style={{
        borderColor: "var(--color-bfn-line)",
      }}
    >
      <div className="mb-3 flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          <span className="grid h-[18px] w-[18px] shrink-0 place-items-center text-[var(--color-bfn-ink-3)]">
            {icon}
          </span>
          <span
            className="truncate text-[11.5px] font-medium uppercase tracking-[0.04em]"
            style={{ color: "var(--color-bfn-ink-3)" }}
          >
            {title}
          </span>
        </div>
        <span
          className="grid h-[22px] w-[22px] place-items-center rounded-[6px] text-[var(--color-bfn-ink-4)] transition group-hover:text-[var(--color-bfn-ink)]"
          aria-hidden="true"
        >
          <ArrowUpRight size={12} strokeWidth={1.6} />
        </span>
      </div>
      <div className="min-w-0 flex-1">{body}</div>
    </button>
  );
}

function buildOpenToPreviewRows(args: {
  fallbackRows: readonly OpenToRenderEntry["defaultState"]["previewRows"][number][];
  profileValue: string | null;
}) {
  return buildOpenToCardPrimitivesFromValue({
    fallbackRows: args.fallbackRows,
    value: args.profileValue,
  }).map((card) => ({
    label: card.label,
    sourceLabel: card.sourceLabel ?? undefined,
    value: card.description,
  }));
}

function buildProgramGoalRows(args: {
  fallbackGoals: readonly ProgramGoalsRenderEntry["defaultState"]["goals"][number][];
  goalValue: string | null;
  milestoneValue: string | null;
}) {
  return buildProgramGoalCardPrimitivesFromValues({
    fallbackGoals: args.fallbackGoals,
    goalValue: args.goalValue,
    milestoneValue: args.milestoneValue,
  }).map((card) => ({
    label: card.label,
    progress: card.progress,
    target: card.target,
  }));
}

function DrawerField({
  children,
  label,
}: {
  children: ReactNode;
  label: string;
}) {
  return (
    <div className="grid gap-2">
      <div
        className="text-[10.5px] font-medium uppercase tracking-[0.04em]"
        style={{ color: "var(--color-bfn-ink-3)" }}
      >
        {label}
      </div>
      {children}
    </div>
  );
}

function buildSelectorMembers(entries: readonly TeamDirectoryEntry[]) {
  return entries.map((entry) => ({
    avatar: entry.avatar ?? undefined,
    id: entry.id,
    name: entry.name,
    email: entry.title,
  })) satisfies SelectorMember[];
}

function buildAssignableMentorSelectorMembers(mentors: readonly AcceleratorMentorRecord[]) {
  return mentors.map((mentor, index) => ({
    avatar: buildSelectorAvatar(initialsFromName(mentor.name), toneForIndex(index)),
    id: mentor.id,
    name: mentor.name,
    email: mentor.headline ?? formatAvailabilityLabel(mentor.availability),
  })) satisfies SelectorMember[];
}

function resolveSingleSelectChange(
  currentId: string,
  nextIds: string[],
  fallbackId: string,
) {
  const nextAddedId = nextIds.find((id) => id !== currentId);
  return nextAddedId ?? nextIds[0] ?? fallbackId;
}

function TeamDirectoryDetailPane({
  entry,
}: {
  entry: TeamDirectoryEntry | null;
}) {
  if (!entry) {
    return (
      <div
        className="grid min-h-[160px] place-items-center px-1 py-6 text-center"
        style={{
          color: "var(--color-bfn-ink-3)",
        }}
      >
        <div className="max-w-[28ch] text-[13px] leading-[1.65]">
          Choose a member to see their role, background, and connected profile details.
        </div>
      </div>
    );
  }

  const [background, color] = entry.tone.split("|");
  const displayTitle = compactPreviewMeta(entry.title) || (entry.kind === "mentor" ? "Assigned mentor" : "Team member");
  const visibleDetails = entry.details.filter((detail) => {
    if (detail.href && entry.linkHref && detail.href === entry.linkHref) {
      return false;
    }

    const normalizedValue = normalizeDetailValue(detail.value);
    if (!normalizedValue) {
      return false;
    }

    if (entry.preview && normalizedValue === normalizeDetailValue(entry.preview)) {
      return false;
    }

    if (entry.meta && normalizedValue === normalizeDetailValue(entry.meta)) {
      return false;
    }

    if (entry.linkLabel && normalizedValue === normalizeDetailValue(entry.linkLabel)) {
      return false;
    }

    if (normalizedValue === normalizeDetailValue(displayTitle)) {
      return false;
    }

    return true;
  });

  return (
    <article className="grid gap-3 pt-2">
      <div className="flex items-start gap-3">
        <span
          className="grid h-[38px] w-[38px] shrink-0 place-items-center rounded-full text-[12px] font-semibold"
          style={{ background, color }}
        >
          {entry.initials}
        </span>
        <div className="min-w-0">
          <h2 className="text-[16px] font-medium tracking-[-0.015em]" style={{ color: "var(--color-bfn-ink)" }}>
            {entry.name}
          </h2>
          <p className="mt-0.5 text-[12.5px] leading-[1.55]" style={{ color: "var(--color-bfn-ink-3)" }}>
            {displayTitle}
          </p>
        </div>
      </div>

      {(entry.meta || entry.linkLabel || entry.chips.length > 0) ? (
        <div className="flex flex-wrap gap-2">
          {entry.meta ? (
            <span
              className="inline-flex items-center rounded-full border px-2.5 py-1 text-[11px]"
              style={{
                borderColor: "var(--color-bfn-line)",
                background: "var(--color-bfn-surface-alt)",
                color: "var(--color-bfn-ink-2)",
              }}
            >
              {entry.meta}
            </span>
          ) : null}
          {entry.linkLabel ? (
            <span
              className="inline-flex items-center rounded-full border px-2.5 py-1 text-[11px]"
              style={{
                borderColor: "var(--color-bfn-line)",
                background: "var(--color-bfn-surface-alt)",
                color: "var(--color-bfn-ink-2)",
              }}
            >
              {entry.linkLabel}
            </span>
          ) : null}
          {entry.chips.map((chip) => (
            <span
              key={`${entry.id}:${chip}`}
              className="inline-flex items-center rounded-full border px-2.5 py-1 text-[11px]"
              style={{
                borderColor: "var(--color-bfn-line)",
                background: "var(--color-bfn-surface-alt)",
                color: "var(--color-bfn-ink-2)",
              }}
            >
              {chip}
            </span>
          ))}
        </div>
      ) : null}

      <p className="text-[13px] leading-[1.65]" style={{ color: "var(--color-bfn-ink-2)" }}>
        {entry.preview ?? "No additional context has been added for this person yet."}
      </p>

      {visibleDetails.length > 0 ? (
        <div className="grid gap-3">
          {visibleDetails.map((detail) => (
            <div key={`${entry.id}:${detail.label}`} className="grid gap-1">
              <div className="text-[10px] font-medium uppercase tracking-[0.16em]" style={{ color: "var(--color-bfn-ink-3)" }}>
                {detail.label}
              </div>
              {detail.href ? (
                <a
                  href={detail.href}
                  target="_blank"
                  rel="noreferrer"
                  className="break-words underline"
                  style={{ color: "var(--color-bfn-ink)" }}
                >
                  {detail.value}
                </a>
              ) : (
                <div className="text-[13px] leading-[1.65]" style={{ color: "var(--color-bfn-ink)" }}>
                  {detail.value}
                </div>
              )}
            </div>
          ))}
        </div>
      ) : null}

      {entry.linkHref ? (
        <a
          href={entry.linkHref}
          target="_blank"
          rel="noreferrer"
          className="inline-flex w-fit items-center text-[12px] font-medium underline"
          style={{ color: "var(--color-bfn-ink-2)" }}
        >
          {entry.kind === "mentor" ? "Open mentor profile" : "Open member profile"}
        </a>
      ) : null}
    </article>
  );
}

function TeamDirectoryDrawerContent({
  assignableMentors,
  assignedMentorMembers,
  canAssignMentors,
  mentorDropdownEmptyMessage,
  onAssignMentor,
  teamMembers,
}: {
  assignableMentors: readonly AcceleratorMentorRecord[];
  assignedMentorMembers: readonly ProfileAssignedMentor[];
  canAssignMentors: boolean;
  mentorDropdownEmptyMessage: string;
  onAssignMentor?: ((mentorId: string) => Promise<void>) | null;
  teamMembers: readonly ProfileTeamMember[];
}) {
  const { entries } = useMemo(
    () => buildTeamDirectoryEntries({ assignedMentorMembers, teamMembers }),
    [assignedMentorMembers, teamMembers],
  );
  const assignableMentorOptions = useMemo(
    () => buildAssignableMentorSelectorMembers(assignableMentors),
    [assignableMentors],
  );
  const selectorMembers = useMemo(
    () => buildSelectorMembers(entries),
    [entries],
  );
  const [selectedEntryId, setSelectedEntryId] = useState(entries[0]?.id ?? "");
  const resolvedSelectedEntryId = entries.some((entry) => entry.id === selectedEntryId)
    ? selectedEntryId
    : entries[0]?.id ?? "";
  const selectedEntry = entries.find((entry) => entry.id === resolvedSelectedEntryId) ?? entries[0] ?? null;
  const selectorFallbackId = entries[0]?.id ?? resolvedSelectedEntryId;

  return (
    <div className="grid gap-4">
      <div className="grid gap-4">
        {selectorMembers.length > 0 ? (
          <MemberSelector
            members={selectorMembers}
            selected={[resolvedSelectedEntryId]}
            onChange={(nextIds) => {
              setSelectedEntryId((current) => resolveSingleSelectChange(current, nextIds, selectorFallbackId));
            }}
            dropdownMembers={canAssignMentors ? assignableMentorOptions : undefined}
            dropdownSelected={[]}
            onDropdownSelect={canAssignMentors && onAssignMentor ? async (mentorId) => {
              await onAssignMentor(mentorId);
              setSelectedEntryId(`mentor:${mentorId}`);
            } : undefined}
            dropdownSearchPlaceholder="Search mentors..."
            dropdownEmptyMessage={mentorDropdownEmptyMessage}
            showAddButton={canAssignMentors}
            maxVisible={5}
            className="[&_button]:rounded-full [&_.text-muted-foreground]:text-[var(--color-bfn-ink-3)] [&_.text-foreground]:text-[var(--color-bfn-ink)]"
          />
        ) : null}

        <TeamDirectoryDetailPane entry={selectedEntry} />
      </div>
    </div>
  );
}

function VentureDrawerContent({
  fallbackIndustryTags,
  fallbackName,
  fallbackOpenToRows,
  fallbackStage,
  fallbackSummary,
  founderCohort,
  founderName,
  latestActivity,
  onOpenActivity,
  onOpenFull,
  onOpenNetworkingDetail,
  presentation,
}: {
  fallbackIndustryTags: readonly string[];
  fallbackName: string | null;
  fallbackOpenToRows: readonly OpenToRenderEntry["defaultState"]["previewRows"][number][];
  fallbackStage: string | null;
  fallbackSummary: string | null;
  founderCohort: string | null;
  founderName: string | null;
  latestActivity: readonly LatestActivityRenderEntry["defaultState"]["items"][number][];
  onOpenActivity: (item: LatestActivityRenderEntry["defaultState"]["items"][number], index: number) => void;
  onOpenFull?: (() => void) | null;
  onOpenNetworkingDetail: (row: OpenToRenderEntry["defaultState"]["previewRows"][number], index: number) => void;
  presentation: AcceleratorPresentation;
}) {
  const founderEditing = useFounderPortalEditing();
  const ventureName = founderEditing.profile?.startupName ?? fallbackName ?? "";
  const ventureSummary = founderEditing.profile?.startupOneLiner ?? fallbackSummary ?? "";
  const stageValue = founderEditing.profile?.startupStage ?? fallbackStage ?? "";
  const revenueValue = founderEditing.profile?.revenueStatus ?? "";
  const openToRows = buildOpenToPreviewRows({
    fallbackRows: fallbackOpenToRows,
    profileValue: founderEditing.profile?.openToSelections ?? null,
  });

  return (
    <div className="grid gap-6">
      <div className="flex items-start gap-3">
        <div
          className="grid h-11 w-11 shrink-0 place-items-center rounded-[10px] border text-[20px] font-semibold"
          style={{
            borderColor: "var(--color-bfn-line-2)",
            background: "var(--color-bfn-surface)",
            color: "var(--color-bfn-ink)",
          }}
        >
          {initialsFromName(ventureName).charAt(0)}
        </div>
        <div className="min-w-0">
          <div className="text-[10.5px] font-medium uppercase tracking-[0.04em]" style={{ color: "var(--color-bfn-ink-3)" }}>
            Venture brief
          </div>
          <h2 className="mt-0.5 text-[20px] font-medium tracking-[-0.018em]" style={{ color: "var(--color-bfn-ink)" }}>
            {ventureName.trim() || "Venture"}
          </h2>
          <div className="mt-2 flex flex-wrap gap-1">
            {compact([
              stageValue,
              ...fallbackIndustryTags.slice(0, 3),
            ]).map((tag) => (
              <span
                key={tag}
                className="inline-flex items-center rounded-[4px] border px-2 py-0.5 text-[11.5px]"
                style={{
                  borderColor: "var(--color-bfn-line)",
                  background: "var(--color-bfn-surface-alt)",
                  color: "var(--color-bfn-ink-2)",
                }}
              >
                {tag}
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="grid gap-4">
        <InlineEditableText
          canEdit={founderEditing.canEdit}
          onSave={async (nextValue) => {
            await founderEditing.saveWidget({
              widgetId: "venture_summary",
              updates: {
                startupName: nextValue,
              },
              successMessage: "Venture name updated.",
            });
          }}
          placeholder="Add venture name"
          saving={founderEditing.savingWidgetId === "venture_summary"}
          showEditBadge={false}
          value={ventureName}
          viewClassName="text-[18px] font-medium tracking-[-0.015em] text-[var(--color-bfn-ink)]"
        />

        <InlineEditableText
          canEdit={founderEditing.canEdit}
          multiline
          onSave={async (nextValue) => {
            await founderEditing.saveWidget({
              widgetId: "venture_summary",
              updates: {
                startupOneLiner: nextValue,
              },
              successMessage: "Venture summary updated.",
            });
          }}
          placeholder="Summarize the venture in one or two strong sentences."
          rows={5}
          saving={founderEditing.savingWidgetId === "venture_summary"}
          showEditBadge={false}
          value={ventureSummary}
          viewClassName="text-[14px] leading-[1.6] text-[var(--color-bfn-ink-2)]"
        />

        <div className="grid gap-4 md:grid-cols-2">
          <DrawerField label="Stage">
            <InlineEditableSelect
              canEdit={founderEditing.canEdit}
              onSave={async (nextValue) => {
                await founderEditing.saveWidget({
                  widgetId: "metric_strip",
                  updates: {
                    startupStage: nextValue,
                  },
                  successMessage: "Stage updated.",
                });
              }}
              options={STARTUP_STAGE_OPTIONS}
              placeholder="Select stage"
              saving={founderEditing.savingWidgetId === "metric_strip"}
              showEditBadge={false}
              value={stageValue}
            />
          </DrawerField>

          <DrawerField label="Revenue">
            <InlineEditableSelect
              canEdit={founderEditing.canEdit}
              onSave={async (nextValue) => {
                await founderEditing.saveWidget({
                  widgetId: "metric_strip",
                  updates: {
                    revenueStatus: nextValue,
                  },
                  successMessage: "Revenue status updated.",
                });
              }}
              options={REVENUE_STATUS_OPTIONS}
              placeholder="Select revenue"
              saving={founderEditing.savingWidgetId === "metric_strip"}
              showEditBadge={false}
              value={revenueValue}
            />
          </DrawerField>
        </div>
      </div>

      {openToRows.length ? (
        <div
          className="rounded-[8px] border p-4"
          style={{
            background: "var(--color-bfn-accent-soft)",
            borderColor: "rgba(47,93,215,0.15)",
          }}
        >
          <div className="text-[11px] font-medium uppercase tracking-[0.04em]" style={{ color: "var(--color-bfn-accent)" }}>
            Currently seeking
          </div>
          <p className="mt-1 text-[13px] leading-[1.55]" style={{ color: "var(--color-bfn-ink-2)" }}>
            {openToRows.map((row) => row.label).join(", ")}
          </p>
        </div>
      ) : null}

      <div className="grid gap-5 md:grid-cols-2">
        <div>
          <div className="mb-2 text-[11px] font-medium uppercase tracking-[0.04em]" style={{ color: "var(--color-bfn-ink-3)" }}>
            About
          </div>
          <dl className="grid gap-2 text-[13px]">
            {compact([
              founderName ? { label: "Founder", value: founderName } : null,
              founderCohort ? { label: "Program", value: founderCohort } : null,
              { label: "Profile", value: `${presentation.readinessLabel} · ${presentation.readinessScore} / 100` },
            ]).map((row) => (
              <div key={row.label} className="grid gap-0.5">
                <dt style={{ color: "var(--color-bfn-ink-3)" }}>{row.label}</dt>
                <dd style={{ color: "var(--color-bfn-ink)" }}>{row.value}</dd>
              </div>
            ))}
          </dl>
        </div>

        {openToRows.length ? (
          <div>
            <div className="mb-2 text-[11px] font-medium uppercase tracking-[0.04em]" style={{ color: "var(--color-bfn-ink-3)" }}>
              Community help lanes
            </div>
            <div
              className="overflow-hidden rounded-[8px] border bg-[var(--color-bfn-surface)]"
              style={{ borderColor: "var(--color-bfn-line)" }}
            >
              {openToRows.slice(0, 3).map((row, index) => (
                <button
                  key={`${row.label}:${index}`}
                  type="button"
                  onClick={() => onOpenNetworkingDetail(row, index)}
                  className="grid w-full grid-cols-[1fr_auto] gap-3 border-b px-4 py-3 text-left last:border-b-0 hover:bg-[var(--color-bfn-surface-alt)]"
                  style={{ borderColor: "var(--color-bfn-line)" }}
                >
                  <span>
                    <span className="block text-[13px] font-medium" style={{ color: "var(--color-bfn-ink)" }}>
                      {row.label}
                    </span>
                    <span className="mt-1 block text-[11.5px]" style={{ color: "var(--color-bfn-ink-3)" }}>
                      {row.value}
                    </span>
                  </span>
                  <span className="self-center text-[var(--color-bfn-ink-4)]">
                    <ChevronRight size={14} strokeWidth={1.8} />
                  </span>
                </button>
              ))}
            </div>
          </div>
        ) : null}
      </div>

      {latestActivity.length ? (
        <div>
          <div className="mb-2 text-[11px] font-medium uppercase tracking-[0.04em]" style={{ color: "var(--color-bfn-ink-3)" }}>
            Updates log
          </div>
          <div className="grid gap-0">
            {latestActivity.slice(0, 4).map((item, index) => (
              <button
                key={`${item.summary}-${index}`}
                type="button"
                onClick={() => onOpenActivity(item, index)}
                className="grid grid-cols-[64px_1fr] gap-4 border-b py-3 text-left last:border-b-0"
                style={{ borderColor: "var(--color-bfn-line)" }}
              >
                <span className="text-[11.5px]" style={{ color: "var(--color-bfn-ink-3)" }}>
                  {item.at ?? "Recent"}
                </span>
                <span>
                  <span className="block text-[13px]" style={{ color: "var(--color-bfn-ink)" }}>
                    {item.summary}
                  </span>
                  {item.sourceLabel ? (
                    <span className="mt-1 block text-[11.5px]" style={{ color: "var(--color-bfn-ink-3)" }}>
                      {item.sourceLabel}
                    </span>
                  ) : null}
                </span>
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {founderEditing.canEdit && onOpenFull ? (
        <QuietActionButton onClick={onOpenFull}>
          Open full venture workspace
        </QuietActionButton>
      ) : null}
    </div>
  );
}

function OpenToDrawerContent({
  fallbackRows,
  onOpenNetworkingDetail,
}: {
  fallbackRows: readonly OpenToRenderEntry["defaultState"]["previewRows"][number][];
  onOpenNetworkingDetail: (row: OpenToRenderEntry["defaultState"]["previewRows"][number], index: number) => void;
}) {
  const founderEditing = useFounderPortalEditing();
  const previewRows = useMemo(
    () => buildOpenToPreviewRows({
      fallbackRows,
      profileValue: founderEditing.profile?.openToSelections ?? null,
    }),
    [fallbackRows, founderEditing.profile?.openToSelections],
  );
  const openToValue = founderEditing.profile?.openToSelections ?? previewRows.map((row) => row.label).join("\n");
  const [editingInlineCards, setEditingInlineCards] = useState(false);
  const [draftLabels, setDraftLabels] = useState<string[]>(() => parseOpenToCardLabels(openToValue));
  const displayCards = useMemo(
    () => buildOpenToCardPrimitivesFromValue({
      fallbackRows,
      value: founderEditing.profile?.openToSelections ?? null,
    }),
    [fallbackRows, founderEditing.profile?.openToSelections],
  );
  const draftCards = useMemo(
    () => buildOpenToCardPrimitivesFromLabels({
      fallbackRows,
      labels: draftLabels,
    }),
    [draftLabels, fallbackRows],
  );
  const draftValue = useMemo(
    () => serializeOpenToCardLabels(draftLabels),
    [draftLabels],
  );
  const dirty = draftValue !== openToValue;

  useUnsavedNavigationGuard(founderEditing.canEdit && editingInlineCards && dirty);

  useEffect(() => {
    if (!editingInlineCards) {
      setDraftLabels(parseOpenToCardLabels(openToValue));
    }
  }, [editingInlineCards, openToValue]);

  function appendDraftCard() {
    setDraftLabels((current) => [...current, ""]);
    setEditingInlineCards(true);
  }

  function updateDraftLabel(index: number, nextValue: string) {
    setDraftLabels((current) => current.map((label, labelIndex) => (
      labelIndex === index ? nextValue : label
    )));
  }

  function removeDraftLabel(index: number) {
    setDraftLabels((current) => current.filter((_, labelIndex) => labelIndex !== index));
  }

  async function handleSave() {
    await founderEditing.saveWidget({
      widgetId: "open_to",
      updates: {
        openToSelections: draftValue,
      },
      successMessage: "Open-to lanes updated.",
    });
    setEditingInlineCards(false);
  }

  return (
    <div className="grid gap-5">
      <div>
        <h2 className="text-[20px] font-medium tracking-[-0.015em]" style={{ color: "var(--color-bfn-ink)" }}>
          Open to introductions
        </h2>
        <p className="mt-1 text-[13px] leading-[1.55]" style={{ color: "var(--color-bfn-ink-3)" }}>
          Tap a lane to see who this founder wants to meet.
        </p>
      </div>

      <div className="grid gap-3">
        {editingInlineCards ? (
          draftCards.length ? (
            <div className="grid gap-3">
              {draftCards.map((card, index) => (
                <OpenToCard
                  key={card.id}
                  variant="compact"
                  editing
                  autoFocus={index === draftCards.length - 1}
                  card={{
                    ...card,
                    label: draftLabels[index] ?? "",
                  }}
                  onLabelChange={(nextValue) => updateDraftLabel(index, nextValue)}
                  placeholder={`Open to lane ${index + 1}`}
                  accessory={draftLabels.length > 0 ? (
                    <button
                      type="button"
                      onClick={() => removeDraftLabel(index)}
                      aria-label={`Remove intro lane ${index + 1}`}
                      className="grid h-[24px] w-[24px] place-items-center rounded-full text-[var(--color-bfn-ink-4)] transition hover:bg-[var(--color-bfn-surface-alt)] hover:text-[var(--color-bfn-ink-2)]"
                    >
                      <X size={13} strokeWidth={1.8} />
                    </button>
                  ) : null}
                />
              ))}
            </div>
          ) : (
            <div className="px-4 py-4 text-[13px]" style={{ color: "var(--color-bfn-ink-3)" }}>
              No introduction lanes have been added yet.
            </div>
          )
        ) : (
          displayCards.length ? (
            <div className="grid gap-3">
              {displayCards.map((card, index) => (
                <OpenToCard
                  key={card.id}
                  variant="compact"
                  card={card}
                  onClick={() => onOpenNetworkingDetail({
                    label: card.label,
                    sourceLabel: card.sourceLabel ?? undefined,
                    value: card.description,
                  }, index)}
                  accessory={<ChevronRight size={14} strokeWidth={1.8} color="var(--color-bfn-ink-4)" />}
                />
              ))}
            </div>
          ) : (
            <div className="px-4 py-4 text-[13px]" style={{ color: "var(--color-bfn-ink-3)" }}>
              No introduction lanes have been added yet.
            </div>
          )
        )}
        {founderEditing.canEdit ? (
          <div className="flex justify-center pt-2">
            <button
              type="button"
              onClick={appendDraftCard}
              aria-label="Add intro lane"
              title="Add intro lane"
              className="grid h-[30px] w-[30px] place-items-center rounded-full border transition hover:bg-[var(--color-bfn-surface-alt)]"
              style={{
                borderColor: "var(--color-bfn-line-2)",
                color: "var(--color-bfn-ink-3)",
              }}
            >
              <Plus size={13} strokeWidth={1.9} />
            </button>
          </div>
        ) : null}
      </div>

      {founderEditing.canEdit ? (
        <InlineEditableActions
          dirty={dirty}
          editing={editingInlineCards}
          onCancel={() => {
            setDraftLabels(parseOpenToCardLabels(openToValue));
            setEditingInlineCards(false);
          }}
          onSave={() => {
            void handleSave();
          }}
          saving={founderEditing.savingWidgetId === "open_to"}
          saveTone="ink"
        />
      ) : null}
    </div>
  );
}

function ProgramGoalsDrawerContent({
  fallbackGoals,
  onOpenGoalDetail,
}: {
  fallbackGoals: readonly ProgramGoalsRenderEntry["defaultState"]["goals"][number][];
  onOpenGoalDetail: (goal: ProgramGoalsRenderEntry["defaultState"]["goals"][number], index: number) => void;
}) {
  const founderEditing = useFounderPortalEditing();
  const goalValue = founderEditing.profile?.programGoals ?? fallbackGoals.map((goal) => goal.label).join("\n");
  const milestoneValue = founderEditing.profile?.programMilestones ?? fallbackGoals.map((goal) => goal.target).join("\n");
  const [editingInlineCards, setEditingInlineCards] = useState(false);
  const displayGoals = useMemo(
    () => buildProgramGoalRows({
      fallbackGoals,
      goalValue: founderEditing.profile?.programGoals ?? null,
      milestoneValue: founderEditing.profile?.programMilestones ?? null,
    }),
    [fallbackGoals, founderEditing.profile?.programGoals, founderEditing.profile?.programMilestones],
  );
  const [draftCards, setDraftCards] = useState<ProgramGoalCardPrimitiveData[]>(() => (
    buildProgramGoalCardPrimitivesFromValues({
      fallbackGoals,
      goalValue: founderEditing.profile?.programGoals ?? null,
      milestoneValue: founderEditing.profile?.programMilestones ?? null,
    })
  ));
  const draftGoalValue = useMemo(
    () => serializeProgramGoalCardLabels(draftCards),
    [draftCards],
  );
  const draftMilestoneValue = useMemo(
    () => serializeProgramGoalCardTargets(draftCards),
    [draftCards],
  );
  const dirty = draftGoalValue !== goalValue || draftMilestoneValue !== milestoneValue;

  useUnsavedNavigationGuard(founderEditing.canEdit && editingInlineCards && dirty);

  useEffect(() => {
    if (!editingInlineCards) {
      setDraftCards(buildProgramGoalCardPrimitivesFromValues({
        fallbackGoals,
        goalValue: founderEditing.profile?.programGoals ?? null,
        milestoneValue: founderEditing.profile?.programMilestones ?? null,
      }));
    }
  }, [editingInlineCards, fallbackGoals, founderEditing.profile?.programGoals, founderEditing.profile?.programMilestones]);

  function appendDraftGoal() {
    setDraftCards((current) => [
      ...current,
      {
        id: `program-goal-${current.length}`,
        label: "",
        progress: fallbackGoals[current.length]?.progress ?? Math.max(28, 82 - (current.length * 16)),
        target: "",
      },
    ]);
    setEditingInlineCards(true);
  }

  function updateDraftCard(index: number, updates: Partial<ProgramGoalCardPrimitiveData>) {
    setDraftCards((current) => current.map((card, cardIndex) => (
      cardIndex === index ? { ...card, ...updates } : card
    )));
  }

  function removeDraftCard(index: number) {
    setDraftCards((current) => current.filter((_, cardIndex) => cardIndex !== index));
  }

  async function handleSave() {
    await founderEditing.saveWidget({
      widgetId: "program_goals",
      updates: {
        programGoals: draftGoalValue,
        programMilestones: draftMilestoneValue,
      },
      successMessage: "Program goals updated.",
    });
    setEditingInlineCards(false);
  }

  return (
    <div className="grid gap-5">
      <div>
        <h2 className="text-[20px] font-medium tracking-[-0.015em]" style={{ color: "var(--color-bfn-ink)" }}>
          Program goals
        </h2>
        <p className="mt-1 text-[13px] leading-[1.55]" style={{ color: "var(--color-bfn-ink-3)" }}>
          Cohort milestones for the next phase.
        </p>
      </div>

      <div className="grid gap-3">
        {editingInlineCards ? (
          draftCards.length ? (
            <div className="grid gap-3">
              {draftCards.map((card, index) => (
                <ProgramGoalCard
                  key={card.id}
                  index={index}
                  card={card}
                  editing
                  autoFocus={index === draftCards.length - 1}
                  onLabelChange={(nextValue) => updateDraftCard(index, { label: nextValue })}
                  onTargetChange={(nextValue) => updateDraftCard(index, { target: nextValue })}
                  labelPlaceholder={`Goal ${index + 1}`}
                  targetPlaceholder={`Target ${index + 1}`}
                  accessory={draftCards.length > 0 ? (
                    <button
                      type="button"
                      onClick={() => removeDraftCard(index)}
                      aria-label={`Remove goal ${index + 1}`}
                      className="grid h-[24px] w-[24px] place-items-center rounded-full text-[var(--color-bfn-ink-4)] transition hover:bg-[var(--color-bfn-surface-alt)] hover:text-[var(--color-bfn-ink-2)]"
                    >
                      <X size={13} strokeWidth={1.8} />
                    </button>
                  ) : null}
                />
              ))}
            </div>
          ) : (
            <div className="px-4 py-4 text-[13px]" style={{ color: "var(--color-bfn-ink-3)" }}>
              No goals have been added yet.
            </div>
          )
        ) : (
          displayGoals.length ? (
            <div className="grid gap-3">
              {displayGoals.map((goal, index) => (
                <ProgramGoalCard
                  key={`${goal.label}:${goal.target}:${index}`}
                  index={index}
                  card={{
                    id: `program-goal-${index}`,
                    label: goal.label,
                    progress: goal.progress,
                    target: goal.target,
                  }}
                  onClick={() => onOpenGoalDetail(goal, index)}
                  accessory={<ChevronRight size={14} strokeWidth={1.8} color="var(--color-bfn-ink-4)" />}
                />
              ))}
            </div>
          ) : (
            <div className="px-4 py-4 text-[13px]" style={{ color: "var(--color-bfn-ink-3)" }}>
              No goals have been added yet.
            </div>
          )
        )}

        {founderEditing.canEdit ? (
          <div className="flex justify-center pt-2">
            <button
              type="button"
              onClick={appendDraftGoal}
              aria-label="Add program goal"
              title="Add program goal"
              className="grid h-[30px] w-[30px] place-items-center rounded-full border transition hover:bg-[var(--color-bfn-surface-alt)]"
              style={{
                borderColor: "var(--color-bfn-line-2)",
                color: "var(--color-bfn-ink-3)",
              }}
            >
              <Plus size={13} strokeWidth={1.9} />
            </button>
          </div>
        ) : null}
      </div>

      {founderEditing.canEdit ? (
        <InlineEditableActions
          dirty={dirty}
          editing={editingInlineCards}
          onCancel={() => {
            setDraftCards(buildProgramGoalCardPrimitivesFromValues({
              fallbackGoals,
              goalValue: founderEditing.profile?.programGoals ?? null,
              milestoneValue: founderEditing.profile?.programMilestones ?? null,
            }));
            setEditingInlineCards(false);
          }}
          onSave={() => {
            void handleSave();
          }}
          saving={founderEditing.savingWidgetId === "program_goals"}
          saveTone="ink"
        />
      ) : null}
    </div>
  );
}

function DrawerLayer({
  depth,
  entry,
  isPushed,
  onBack,
  visible,
}: {
  depth: number;
  entry: DrawerEntry | null;
  isPushed: boolean;
  onBack: () => void;
  visible: boolean;
}) {
  if (!entry) {
    return null;
  }

  const offset = isPushed ? depth * 16 : 0;

  return (
    <aside
      className={`fixed bottom-0 top-0 z-[60] flex w-[min(640px,92vw)] flex-col border-l bg-[var(--color-bfn-bg)] transition-all duration-300 ease-out ${visible ? "translate-x-0" : "translate-x-full"}`}
      style={{
        right: -offset,
        paddingRight: offset,
        borderColor: "var(--color-bfn-line-2)",
        boxShadow: isPushed
          ? "-16px 0 40px rgba(0,0,0,0.04)"
          : "-16px 0 40px rgba(0,0,0,0.06)",
        transform: visible
          ? `translateX(${isPushed ? -32 : 0}px)`
          : "translateX(100%)",
      }}
    >
      <div
        className="flex items-center gap-4 border-b px-[18px] py-3"
        style={{ borderColor: "var(--color-bfn-line)" }}
      >
        <div className="flex min-w-0 items-center gap-2">
          <button
            type="button"
            onClick={onBack}
            aria-label={depth === 0 ? "Close detail drawer" : "Back one level"}
            className="grid h-[26px] w-[26px] shrink-0 place-items-center rounded-[6px] text-[var(--color-bfn-ink-3)] transition hover:bg-[var(--color-bfn-surface-hover)] hover:text-[var(--color-bfn-ink)]"
          >
            {depth === 0 ? <X size={13} strokeWidth={1.8} /> : <ChevronLeft size={13} strokeWidth={1.8} />}
          </button>
          <div className="flex min-w-0 items-center gap-1.5 overflow-hidden text-[12.5px]">
            <span style={{ color: "var(--color-bfn-ink-3)" }}>Profile</span>
            <span style={{ color: "var(--color-bfn-ink-4)" }}>/</span>
            {depth > 0 ? (
              <>
                <span className="truncate" style={{ color: "var(--color-bfn-ink-3)" }}>
                  {entry.parentLabel}
                </span>
                <span style={{ color: "var(--color-bfn-ink-4)" }}>/</span>
              </>
            ) : null}
            <span className="truncate font-medium" style={{ color: "var(--color-bfn-ink)" }}>
              {entry.title}
            </span>
          </div>
        </div>
      </div>
      <div className="min-h-0 flex-1 overflow-auto px-6 py-[22px]">
        {entry.content}
      </div>
    </aside>
  );
}

export function AcceleratorEditorialFounderProfileReferenceSurface({
  assistantOpen,
  canOpenAssistant,
  contact,
  controllerContext,
  dataPack,
  directoryHref,
  documents,
  founderIdentity,
  founderSnapshot,
  latestActivity,
  metricStrip,
  onAssistantToggle,
  onOpenDocumentsWorkspace,
  onOpenVentureWorkspace,
  openTo,
  presentation,
  profileHref,
  programGoals,
  showTopNav = true,
  ventureSummary,
}: {
  assistantOpen: boolean;
  canOpenAssistant: boolean;
  contact: ContactRenderEntry | null;
  controllerContext?: PortalControllerContext | null;
  dataPack: AcceleratorDataPack;
  directoryHref?: string;
  documents: DocumentsRenderEntry | null;
  founderIdentity: FounderIdentityRenderEntry | null;
  founderSnapshot: FounderSnapshotRenderEntry | null;
  latestActivity: LatestActivityRenderEntry | null;
  metricStrip: MetricStripRenderEntry | null;
  onAssistantToggle?: () => void;
  onOpenDocumentsWorkspace?: () => void;
  onOpenVentureWorkspace?: () => void;
  openTo: OpenToRenderEntry | null;
  presentation: AcceleratorPresentation;
  profileHref?: string;
  programGoals: ProgramGoalsRenderEntry | null;
  showTopNav?: boolean;
  ventureSummary: VentureSummaryRenderEntry | null;
}) {
  const { theme } = useAcceleratorPortalSkin();
  const founderEditing = useFounderPortalEditing();
  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const [drawerStack, setDrawerStack] = useState<DrawerEntry[]>([]);
  const [assignedMentors, setAssignedMentors] = useState<AssignedMentorPortalMentor[]>([]);
  const [mentorRegistry, setMentorRegistry] = useState<AcceleratorMentorRegistry | null>(null);
  const activeDrawerDepth = drawerStack.length > 0 ? drawerStack.length - 1 : 0;
  const activeDrawerEntry = drawerStack[activeDrawerDepth] ?? null;
  const normalizedTenantSlug = controllerContext?.tenantSlug?.trim() ?? "";
  const normalizedPortalId = controllerContext?.portalId?.trim() ?? "";
  const canAssignMentors = founderEditing.canEdit
    && normalizedTenantSlug.length > 0
    && normalizedPortalId.length > 0;

  const assignedMentorsApiUrl = useMemo(() => {
    const portalSlug = controllerContext?.portalSlug?.trim();
    if (!portalSlug) {
      return null;
    }

    return buildTenantPortalApiPath({
      slug: portalSlug,
      token: controllerContext?.token ?? null,
      invite: controllerContext?.invite ?? null,
      runtimeFamily: controllerContext?.runtimeFamily === "immigration" ? "immigration" : "accelerator",
      suffix: "mentors",
    });
  }, [controllerContext]);

  const mentorRegistryApiUrl = useMemo(() => {
    if (!canAssignMentors) {
      return null;
    }

    return `/api/accelerator/mentors?tenantSlug=${encodeURIComponent(normalizedTenantSlug)}`;
  }, [canAssignMentors, normalizedTenantSlug]);

  const founderNote = resolveFounderSnapshotBiography(founderSnapshot)
    || dataPack.founder.bio
    || dataPack.program.expectations
    || founderIdentity?.defaultState.summary
    || founderSnapshot?.defaultState.summary
    || null;
  const founderNameValue = firstFilledText(
    founderEditing.profile?.founderName,
    founderIdentity?.defaultState.founderName,
    dataPack.founder.name,
  );
  const founderRoleValue = firstFilledText(
    founderEditing.profile?.founderRole,
    founderIdentity?.defaultState.founderTitle,
    dataPack.founder.role,
  );
  const founderLocationValue = firstFilledText(
    founderEditing.profile?.founderLocation,
    founderIdentity?.defaultState.location,
    dataPack.founder.location,
  );
  const founderNoteValue = founderEditing.profile?.founderBio ?? founderNote ?? "";
  const founderImageUrl = founderEditing.profile?.founderImageUrl || founderIdentity?.defaultState.imageUrl || null;
  const founderEmailValue = firstFilledText(
    founderEditing.profile?.founderEmail,
    contact?.defaultState.items.find((item) => item.kind === "email")?.value,
    dataPack.founder.email,
  );
  const founderPhoneValue = firstFilledText(
    founderEditing.profile?.founderPhone,
    contact?.defaultState.items.find((item) => item.kind === "phone")?.value,
    dataPack.founder.phone,
  );
  const founderPrimaryLinkValue = firstFilledText(
    founderEditing.profile?.founderLink,
    dataPack.founder.link,
  );
  const startupWebsiteValue = firstFilledText(
    founderEditing.profile?.startupWebsite,
    contact?.defaultState.items.find((item) => item.kind === "website")?.href
      ?? contact?.defaultState.items.find((item) => item.kind === "website")?.value,
    dataPack.startup.website,
  );
  const scheduleUrlValue = firstFilledText(
    founderEditing.profile?.scheduleUrl,
    contact?.defaultState.items.find((item) => item.kind === "schedule")?.href
      ?? contact?.defaultState.items.find((item) => item.kind === "schedule")?.value,
    dataPack.startup.demoUrl,
  );
  const startupLinkedinValue = firstFilledText(
    founderEditing.profile?.startupLinkedin,
    findSocialHandle(dataPack.startup.socialHandles, "linkedin"),
  );
  const startupInstagramValue = firstFilledText(
    founderEditing.profile?.startupInstagram,
    findSocialHandle(dataPack.startup.socialHandles, "instagram"),
  );
  const startupTwitterValue = firstFilledText(
    founderEditing.profile?.startupTwitter,
    findSocialHandle(dataPack.startup.socialHandles, "twitter"),
    findSocialHandle(dataPack.startup.socialHandles, "x.com"),
  );
  const ventureNameValue = firstFilledText(
    founderEditing.profile?.startupName,
    ventureSummary?.defaultState.title,
    dataPack.startup.name,
  );
  const ventureSummaryValue = firstFilledText(
    founderEditing.profile?.startupOneLiner,
    ventureSummary?.defaultState.summary,
    dataPack.startup.oneLiner,
    dataPack.startup.overview,
  );
  const conflictMarkers = dataPack.conflictMarkers ?? [];
  const conflictFieldSummary = conflictMarkers
    .slice(0, 3)
    .map((marker) => marker.fieldLabel)
    .join(", ");
  const conflictSummaryCopy = conflictMarkers.length === 1
    ? "The accelerator team updated one founder-written profile detail."
    : `The accelerator team updated ${conflictMarkers.length} founder-written profile details.`;

  const teamMembers = useMemo(
    () => buildTeamMembers({ dataPack, founderIdentity }),
    [dataPack, founderIdentity],
  );
  const visibleAssignedMentors = useMemo(() => (
    founderEditing.available
      ? assignedMentors
      : []
  ), [assignedMentors, founderEditing.available]);
  const assignedMentorMembers = useMemo(
    () => buildAssignedMentorMembers({ assignedMentors: visibleAssignedMentors }),
    [visibleAssignedMentors],
  );
  const teamPreviewMembers = useMemo(
    () => (teamMembers.length > 0 ? teamMembers : assignedMentorMembers),
    [assignedMentorMembers, teamMembers],
  );
  const membersCardSpan: 2 | 3 = teamPreviewMembers.length > 1 ? 3 : 2;
  const assignableMentors = useMemo(() => {
    if (!canAssignMentors || !mentorRegistry) {
      return [] as AcceleratorMentorRecord[];
    }

    const assignedMentorIds = new Set(
      mentorRegistry.assignments
        .filter((assignment) => assignment.portalId === normalizedPortalId)
        .map((assignment) => assignment.mentorId),
    );

    return [...mentorRegistry.mentors]
      .filter((mentor) => !assignedMentorIds.has(mentor.id))
      .sort((left, right) => left.name.localeCompare(right.name) || left.id.localeCompare(right.id));
  }, [canAssignMentors, mentorRegistry, normalizedPortalId]);
  const mentorDropdownEmptyMessage = canAssignMentors
    ? mentorRegistry
      ? assignableMentors.length > 0
        ? "No mentors found"
        : "No mentors left to assign"
      : "Loading mentors..."
    : "No mentors available";
  const aiHighlight = useMemo(() => resolveAcceleratorAiHighlightTokens({
    configuredColor: dataPack.branding.accentColor,
    fallbackAccent: "#5547ff",
  }), [dataPack.branding.accentColor]);
  const stageMetric = metricStrip?.defaultState.metrics.find((item) => lower(item.label) === "stage")?.value
    ?? founderIdentity?.defaultState.heroMetrics.find((item) => lower(item.label) === "stage")?.value
    ?? dataPack.startup.stage
    ?? null;
  const stageValue = firstFilledText(founderEditing.profile?.startupStage, stageMetric);
  const openToPreviewRows = useMemo(() => buildOpenToPreviewRows({
    fallbackRows: openTo?.defaultState.previewRows ?? [],
    profileValue: founderEditing.profile?.openToSelections ?? null,
  }), [founderEditing.profile?.openToSelections, openTo?.defaultState.previewRows]);
  const programGoalPreviewRows = useMemo(() => buildProgramGoalRows({
    fallbackGoals: programGoals?.defaultState.goals ?? [],
    goalValue: founderEditing.profile?.programGoals ?? null,
    milestoneValue: founderEditing.profile?.programMilestones ?? null,
  }), [founderEditing.profile?.programGoals, founderEditing.profile?.programMilestones, programGoals?.defaultState.goals]);
  const latestActivityItem = latestActivity?.defaultState.items[0] ?? null;
  const activityLabel = latestActivityItem
    ? (latestActivityItem.at ?? "Recently updated")
    : "No recent updates";
  useEffect(() => {
    if (
      !assignedMentorsApiUrl
      || founderEditing.loading
      || !founderEditing.available
    ) {
      return undefined;
    }

    let cancelled = false;

    const loadAssignedMentors = async () => {
      try {
        const response = await fetch(assignedMentorsApiUrl, {
          cache: "no-store",
          credentials: "same-origin",
        });
        const payload = await response.json().catch(() => null) as AssignedMentorsPayload | null;

        if (!response.ok) {
          if (!cancelled) {
            setAssignedMentors([]);
          }
          return;
        }

        if (!cancelled) {
          setAssignedMentors(Array.isArray(payload?.assignedMentors) ? payload.assignedMentors : []);
        }
      } catch {
        if (!cancelled) {
          setAssignedMentors([]);
        }
      }
    };

    void loadAssignedMentors();

    return () => {
      cancelled = true;
    };
  }, [assignedMentorsApiUrl, founderEditing.available, founderEditing.loading]);

  useEffect(() => {
    if (!mentorRegistryApiUrl) {
      setMentorRegistry(null);
      return undefined;
    }

    let cancelled = false;

    const loadMentorRegistry = async () => {
      try {
        const response = await fetch(mentorRegistryApiUrl, {
          cache: "no-store",
          credentials: "same-origin",
        });
        const payload = await response.json().catch(() => null) as MentorRegistryPayload | null;

        if (!response.ok) {
          if (!cancelled) {
            setMentorRegistry({ assignments: [], mentors: [] });
          }
          return;
        }

        if (!cancelled) {
          setMentorRegistry({
            assignments: Array.isArray(payload?.assignments) ? payload.assignments : [],
            mentors: Array.isArray(payload?.mentors) ? payload.mentors : [],
          });
        }
      } catch {
        if (!cancelled) {
          setMentorRegistry({ assignments: [], mentors: [] });
        }
      }
    };

    void loadMentorRegistry();

    return () => {
      cancelled = true;
    };
  }, [mentorRegistryApiUrl]);

  const assignMentor = useCallback(async (mentorId: string) => {
    if (!canAssignMentors || !mentorRegistry || !normalizedPortalId) {
      return;
    }

    const mentor = mentorRegistry.mentors.find((entry) => entry.id === mentorId) ?? null;
    if (!mentor) {
      founderEditing.publishStatusMessage("That mentor could not be loaded.");
      return;
    }

    founderEditing.publishStatusMessage(null);

    try {
      const response = await fetch("/api/accelerator/mentors/assignments", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "same-origin",
        body: JSON.stringify({
          tenantSlug: normalizedTenantSlug,
          mentorId,
          portalId: normalizedPortalId,
        }),
      });
      const payload = await response.json().catch(() => null) as {
        assignment?: AcceleratorMentorAssignmentRecord;
        error?: string;
      } | null;

      if (!response.ok) {
        throw new Error(payload?.error ?? "Failed to assign mentor.");
      }

      setAssignedMentors((current) => {
        if (current.some((entry) => entry.mentorId === mentorId)) {
          return current;
        }

        return sortAssignedMentors([...current, mapMentorRecordToAssignedMentor(mentor)]);
      });
      setMentorRegistry((current) => {
        if (!current) {
          return current;
        }

        if (current.assignments.some((assignment) => (
          assignment.mentorId === mentorId && assignment.portalId === normalizedPortalId
        ))) {
          return current;
        }

        const nextAssignment: AcceleratorMentorAssignmentRecord = payload?.assignment ?? {
          id: `${normalizedPortalId}:${mentorId}`,
          tenantId: mentor.tenantId,
          mentorId,
          portalId: normalizedPortalId,
          notes: null,
          assignedBy: null,
          updatedBy: null,
          createdAt: null,
          updatedAt: null,
        };

        return {
          ...current,
          assignments: [...current.assignments, nextAssignment],
        };
      });
      founderEditing.publishStatusMessage(`${mentor.name} assigned.`);
    } catch (error) {
      founderEditing.publishStatusMessage(
        error instanceof Error ? error.message : "Failed to assign mentor.",
      );
      throw error;
    }
  }, [
    canAssignMentors,
    founderEditing,
    mentorRegistry,
    normalizedPortalId,
    normalizedTenantSlug,
  ]);

  const popTo = useCallback((depth: number) => {
    setDrawerStack((current) => current.slice(0, depth));
  }, []);

  const popAll = useCallback(() => {
    setDrawerStack([]);
  }, []);

  const pushDrawer = useCallback((entry: DrawerEntry) => {
    setDrawerStack((current) => [...current.slice(-2), entry]);
  }, []);

  useEffect(() => {
    if (drawerStack.length === 0) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setDrawerStack((current) => current.slice(0, -1));
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [drawerStack.length]);

  const openActivityDetail = useCallback((item: LatestActivityRenderEntry["defaultState"]["items"][number], index: number) => {
    pushDrawer({
      id: `activity-item-${index}`,
      parentLabel: "Activity",
      title: item.widgetLabel ?? item.at ?? "Update",
      content: (
        <div className="grid gap-5">
          <div>
            <h2 className="text-[20px] font-medium tracking-[-0.015em]" style={{ color: "var(--color-bfn-ink)" }}>
              {item.widgetLabel ?? "Recent update"}
            </h2>
            <p className="mt-1 text-[13px] leading-[1.55]" style={{ color: "var(--color-bfn-ink-3)" }}>
              {item.at ?? "Recently published"}{item.sourceLabel ? ` · ${item.sourceLabel}` : ""}
            </p>
          </div>
          <div
            className="rounded-[8px] border bg-[var(--color-bfn-surface)] p-4 text-[14px] leading-[1.65]"
            style={{ borderColor: "var(--color-bfn-line)" }}
          >
            {item.summary}
          </div>
        </div>
      ),
    });
  }, [pushDrawer]);

  const openGoalDetail = useCallback((goal: ProgramGoalsRenderEntry["defaultState"]["goals"][number], index: number) => {
    pushDrawer({
      id: `goal-${index}`,
      parentLabel: "Program goals",
      title: `Goal ${index + 1}`,
      content: (
        <div className="grid gap-5">
          <div>
            <h2 className="text-[20px] font-medium tracking-[-0.015em]" style={{ color: "var(--color-bfn-ink)" }}>
              {goal.label}
            </h2>
            <p className="mt-1 text-[13px] leading-[1.55]" style={{ color: "var(--color-bfn-ink-3)" }}>
              Target: {goal.target || "Pending target"}
            </p>
          </div>
          <div>
            <div
              className="mb-2 text-[11px] font-medium uppercase tracking-[0.04em]"
              style={{ color: "var(--color-bfn-ink-3)" }}
            >
              Next target
            </div>
            <div
              className="rounded-[8px] border bg-[var(--color-bfn-surface)] p-4 text-[13px] leading-[1.55]"
              style={{ borderColor: "var(--color-bfn-line)" }}
            >
              {goal.target || "No milestone target has been added yet."}
            </div>
          </div>
          {latestActivity?.defaultState.items.length ? (
            <div>
              <div
                className="mb-2 text-[11px] font-medium uppercase tracking-[0.04em]"
                style={{ color: "var(--color-bfn-ink-3)" }}
              >
                Related updates
              </div>
              <div
                className="overflow-hidden rounded-[8px] border bg-[var(--color-bfn-surface)]"
                style={{ borderColor: "var(--color-bfn-line)" }}
              >
                {latestActivity.defaultState.items.slice(0, 2).map((item, itemIndex) => (
                  <button
                    key={`${item.summary}-${itemIndex}`}
                    type="button"
                    onClick={() => openActivityDetail(item, itemIndex)}
                    className="grid w-full grid-cols-[1fr_auto] gap-3 border-b px-4 py-3 text-left last:border-b-0 hover:bg-[var(--color-bfn-surface-alt)]"
                    style={{ borderColor: "var(--color-bfn-line)" }}
                  >
                    <span>
                      <span className="block text-[13px] font-medium" style={{ color: "var(--color-bfn-ink)" }}>
                        {item.summary}
                      </span>
                      <span className="mt-1 block text-[11.5px]" style={{ color: "var(--color-bfn-ink-3)" }}>
                        {formatActivityMeta(item)}
                      </span>
                    </span>
                    <span className="self-center text-[var(--color-bfn-ink-4)]">
                      <ChevronRight size={14} strokeWidth={1.8} />
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      ),
    });
  }, [latestActivity, openActivityDetail, pushDrawer]);

  const openDocumentDetail = useCallback((item: NonNullable<DocumentsRenderEntry["defaultState"]>["items"][number], index: number) => {
    pushDrawer({
      id: `document-${index}`,
      parentLabel: "Documents",
      title: item.label,
      content: (
        <div className="grid gap-5">
          <div>
            <h2 className="text-[20px] font-medium tracking-[-0.015em]" style={{ color: "var(--color-bfn-ink)" }}>
              {item.label}
            </h2>
            <p className="mt-1 text-[13px] leading-[1.55]" style={{ color: "var(--color-bfn-ink-3)" }}>
              {resolveInlineDocumentTypeLabel(item)}
            </p>
          </div>
          <div
            className="grid h-[280px] place-items-center rounded-[8px] border text-[13px]"
            style={{
              borderColor: "var(--color-bfn-line)",
              background: "var(--color-bfn-surface)",
              color: "var(--color-bfn-ink-3)",
            }}
          >
            Document preview
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {item.href ? (
              <>
                <a
                  href={item.href}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex h-[30px] items-center rounded-[6px] border px-3 text-[13px] font-[450]"
                  style={{
                    background: "var(--color-bfn-surface)",
                    borderColor: "var(--color-bfn-line-2)",
                    color: "var(--color-bfn-ink-2)",
                  }}
                >
                  Download
                </a>
                <a
                  href={item.href}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex h-[30px] items-center rounded-[6px] px-3 text-[13px] font-[450]"
                  style={{ color: "var(--color-bfn-ink-2)" }}
                >
                  Open in new tab
                </a>
              </>
            ) : null}
          </div>
        </div>
      ),
    });
  }, [pushDrawer]);

  const openNetworkingDetail = useCallback((row: NonNullable<OpenToRenderEntry["defaultState"]>["previewRows"][number], index: number) => {
    pushDrawer({
      id: `network-${index}`,
      parentLabel: "Open to",
      title: row.label,
      content: (
        <div className="grid gap-5">
          <div>
            <h2 className="text-[20px] font-medium tracking-[-0.015em]" style={{ color: "var(--color-bfn-ink)" }}>
              {row.label}
            </h2>
            <p className="mt-1 text-[13px] leading-[1.55]" style={{ color: "var(--color-bfn-ink-3)" }}>
              {row.sourceLabel ?? "Networking preference"}
            </p>
          </div>
          <div
            className="rounded-[8px] border bg-[var(--color-bfn-surface)] p-4 text-[13px] leading-[1.6]"
            style={{ borderColor: "var(--color-bfn-line)" }}
          >
            {row.value}
          </div>
          {contact?.defaultState.items.length ? (
            <div>
              <div
                className="mb-2 text-[11px] font-medium uppercase tracking-[0.04em]"
                style={{ color: "var(--color-bfn-ink-3)" }}
              >
                Best contact path
              </div>
              <div
                className="overflow-hidden rounded-[8px] border bg-[var(--color-bfn-surface)]"
                style={{ borderColor: "var(--color-bfn-line)" }}
              >
                {contact.defaultState.items.slice(0, 2).map((item) => (
                  <a
                    key={`${item.kind}:${item.value}`}
                    href={item.href ?? "#"}
                    className="flex items-center justify-between gap-3 border-b px-4 py-3 last:border-b-0"
                    style={{ borderColor: "var(--color-bfn-line)" }}
                  >
                    <span>
                      <span className="block text-[13px] font-medium" style={{ color: "var(--color-bfn-ink)" }}>
                        {item.label}
                      </span>
                      <span className="mt-1 block text-[11.5px]" style={{ color: "var(--color-bfn-ink-3)" }}>
                        {item.value}
                      </span>
                    </span>
                    <ArrowUpRight size={14} strokeWidth={1.8} color="var(--color-bfn-ink-4)" />
                  </a>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      ),
    });
  }, [contact, pushDrawer]);

  const openFounderNote = useCallback(() => {
    pushDrawer({
      id: "founder-note",
      parentLabel: "Profile",
      title: "Founder note",
      content: (
        <FounderNoteDrawerContent
          developmentGoalsFallback={dataPack.networking.personalDevelopmentGoals}
          founderLocationFallback={founderLocationValue.trim() || null}
          founderNoteFallback={founderNote}
          founderNameFallback={founderNameValue.trim() || null}
          founderRoleFallback={founderRoleValue.trim() || null}
          lookingForFallback={dataPack.networking.qualitiesContext}
          strengthsFallback={dataPack.networking.strengths}
          websiteFallback={dataPack.startup.website ?? null}
        />
      ),
    });
  }, [dataPack.networking.personalDevelopmentGoals, dataPack.networking.qualitiesContext, dataPack.networking.strengths, dataPack.startup.website, founderLocationValue, founderNameValue, founderNote, founderRoleValue, pushDrawer]);

  const openVenture = useCallback(() => {
    if (onOpenVentureWorkspace && !founderEditing.canEdit) {
      onOpenVentureWorkspace();
      return;
    }

    pushDrawer({
      id: founderEditing.canEdit ? "venture-editor" : "venture",
      parentLabel: "Profile",
      title: ventureNameValue.trim() || "Venture",
      content: (
        <VentureDrawerContent
          fallbackIndustryTags={dataPack.startup.industries}
          fallbackName={dataPack.startup.name ?? ventureSummary?.defaultState.title ?? null}
          fallbackOpenToRows={openTo?.defaultState.previewRows ?? []}
          fallbackStage={stageMetric}
          fallbackSummary={dataPack.startup.overview ?? ventureSummary?.defaultState.summary ?? null}
          founderCohort={founderIdentity?.defaultState.cohort ?? dataPack.program.cohort ?? null}
          founderName={founderNameValue.trim() || null}
          latestActivity={latestActivity?.defaultState.items ?? []}
          onOpenActivity={openActivityDetail}
          onOpenFull={onOpenVentureWorkspace ?? null}
          onOpenNetworkingDetail={openNetworkingDetail}
          presentation={presentation}
        />
      ),
    });
  }, [dataPack.startup.industries, dataPack.startup.name, dataPack.startup.overview, dataPack.program.cohort, founderEditing.canEdit, founderIdentity?.defaultState.cohort, founderNameValue, latestActivity?.defaultState.items, onOpenVentureWorkspace, openActivityDetail, openNetworkingDetail, openTo?.defaultState.previewRows, presentation, pushDrawer, stageMetric, ventureNameValue, ventureSummary?.defaultState.summary, ventureSummary?.defaultState.title]);

  const openOpenTo = useCallback(() => {
    pushDrawer({
      id: "open-to",
      parentLabel: "Profile",
      title: "Open to",
      content: (
        <OpenToDrawerContent
          fallbackRows={openTo?.defaultState.previewRows ?? []}
          onOpenNetworkingDetail={openNetworkingDetail}
        />
      ),
    });
  }, [openNetworkingDetail, openTo?.defaultState.previewRows, pushDrawer]);

  const openGoals = useCallback(() => {
    pushDrawer({
      id: "goals",
      parentLabel: "Profile",
      title: "Program goals",
      content: (
        <ProgramGoalsDrawerContent
          fallbackGoals={programGoals?.defaultState.goals ?? []}
          onOpenGoalDetail={openGoalDetail}
        />
      ),
    });
  }, [openGoalDetail, programGoals?.defaultState.goals, pushDrawer]);

  const openDocuments = useCallback(() => {
    pushDrawer({
      id: "documents",
      parentLabel: "Profile",
      title: "Documents",
      content: (
        <div className="grid gap-5">
          <div>
            <h2 className="text-[20px] font-medium tracking-[-0.015em]" style={{ color: "var(--color-bfn-ink)" }}>
              Documents
            </h2>
            <p className="mt-1 text-[13px] leading-[1.55]" style={{ color: "var(--color-bfn-ink-3)" }}>
              Public materials shared with the BFN network.
            </p>
          </div>
          <div
            className="overflow-hidden rounded-[8px] border bg-[var(--color-bfn-surface)]"
            style={{ borderColor: "var(--color-bfn-line)" }}
          >
            {(documents?.defaultState.items ?? []).length ? (
              (documents?.defaultState.items ?? []).map((item, index) => (
                <button
                  key={`${item.label}:${index}`}
                  type="button"
                  onClick={() => openDocumentDetail(item, index)}
                  className="grid w-full grid-cols-[28px_1fr_auto] gap-3 border-b px-4 py-3 text-left last:border-b-0 hover:bg-[var(--color-bfn-surface-alt)]"
                  style={{ borderColor: "var(--color-bfn-line)" }}
                >
                  <span
                    className="grid h-[28px] w-[28px] place-items-center rounded-[5px]"
                    style={{
                      background: "var(--color-bfn-surface-alt)",
                      color: "var(--color-bfn-ink-3)",
                    }}
                  >
                    <FileText size={13} strokeWidth={1.6} />
                  </span>
                  <span>
                    <span className="block text-[13px] font-medium" style={{ color: "var(--color-bfn-ink)" }}>
                      {item.label}
                    </span>
                    <span className="mt-1 block text-[11.5px]" style={{ color: "var(--color-bfn-ink-3)" }}>
                      {resolveInlineDocumentTypeLabel(item)}
                    </span>
                  </span>
                  <span className="self-center text-[var(--color-bfn-ink-4)]">
                    <ChevronRight size={14} strokeWidth={1.8} />
                  </span>
                </button>
              ))
            ) : (
              <div className="px-4 py-4 text-[13px]" style={{ color: "var(--color-bfn-ink-3)" }}>
                No public founder documents have been attached yet.
              </div>
            )}
          </div>
        </div>
      ),
    });
  }, [documents?.defaultState.items, openDocumentDetail, pushDrawer]);

  const handleDocumentsCardOpen = onOpenDocumentsWorkspace ?? openDocuments;

  const openActivity = useCallback(() => {
    pushDrawer({
      id: "activity",
      parentLabel: "Profile",
      title: "Activity",
      content: (
        <div className="grid gap-5">
          <div>
            <h2 className="text-[20px] font-medium tracking-[-0.015em]" style={{ color: "var(--color-bfn-ink)" }}>
              Activity
            </h2>
            <p className="mt-1 text-[13px] leading-[1.55]" style={{ color: "var(--color-bfn-ink-3)" }}>
              Recent founder-facing profile updates.
            </p>
          </div>
          <div
            className="overflow-hidden rounded-[8px] border bg-[var(--color-bfn-surface)]"
            style={{ borderColor: "var(--color-bfn-line)" }}
          >
            {(latestActivity?.defaultState.items ?? []).map((item, index) => (
              <button
                key={`${item.summary}:${index}`}
                type="button"
                onClick={() => openActivityDetail(item, index)}
                className="grid w-full grid-cols-[12px_1fr_auto] gap-3 border-b px-4 py-3 text-left last:border-b-0 hover:bg-[var(--color-bfn-surface-alt)]"
                style={{ borderColor: "var(--color-bfn-line)" }}
              >
                <span
                  className="mt-1.5 h-[6px] w-[6px] rounded-full"
                  style={{ background: index === 0 ? "var(--color-bfn-ok)" : "var(--color-bfn-ink-4)" }}
                />
                <span>
                  <span className="block text-[13px]" style={{ color: "var(--color-bfn-ink-2)" }}>
                    {item.summary}
                  </span>
                  <span className="mt-1 block text-[11.5px]" style={{ color: "var(--color-bfn-ink-3)" }}>
                    {formatActivityMeta(item)}
                  </span>
                </span>
                <span className="self-center text-[var(--color-bfn-ink-4)]">
                  <ChevronRight size={14} strokeWidth={1.8} />
                </span>
              </button>
            ))}
          </div>
        </div>
      ),
    });
  }, [latestActivity?.defaultState.items, openActivityDetail, pushDrawer]);

  const openTeam = useCallback(() => {
    pushDrawer({
      id: "members",
      parentLabel: "Profile",
      title: "Members",
      content: (
        <TeamDirectoryDrawerContent
          assignableMentors={assignableMentors}
          assignedMentorMembers={assignedMentorMembers}
          canAssignMentors={canAssignMentors}
          mentorDropdownEmptyMessage={mentorDropdownEmptyMessage}
          onAssignMentor={assignMentor}
          teamMembers={teamMembers}
        />
      ),
    });
  }, [
    assignMentor,
    assignableMentors,
    assignedMentorMembers,
    canAssignMentors,
    mentorDropdownEmptyMessage,
    pushDrawer,
    teamMembers,
  ]);

  const handleFounderAvatarFileChange = useCallback(async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    event.currentTarget.value = "";

    if (!file || !founderEditing.canEdit) return;

    try {
      founderEditing.publishStatusMessage("Preparing founder photo…");
      const nextFounderImageUrl = await prepareFounderIdentityImageDataUrl(file);
      await founderEditing.saveWidget({
        widgetId: "founder_identity",
        updates: {
          founderImageUrl: nextFounderImageUrl,
        },
        successMessage: "Founder photo updated.",
      });
    } catch (error) {
      founderEditing.publishStatusMessage(
        error instanceof Error ? error.message : "Failed to update founder photo.",
      );
    }
  }, [founderEditing]);

  return (
    <section
      className="relative z-[1] mx-auto w-full max-w-[1100px] px-4 pb-12 pt-0 sm:px-6 md:px-7"
      style={{
        ...BFN_SETTINGS_TOKENS,
        ...PORTAL_PROFILE_TOKENS,
        ...buildAcceleratorAiHighlightCssVariables(aiHighlight),
      }}
    >
      <div
        className={`transition duration-200 ${drawerStack.length > 0 ? "blur-[0.5px]" : ""}`}
      >
        <input
          ref={imageInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif"
          className="hidden"
          onChange={handleFounderAvatarFileChange}
        />

        {showTopNav ? (
          <FounderWorkspaceTopNav
            activeView="profile"
            assistantOpen={assistantOpen}
            canOpenAssistant={canOpenAssistant}
            cohortLabel={founderIdentity?.defaultState.cohort ?? dataPack.program.cohort}
            directoryHref={directoryHref}
            founderName={founderNameValue}
            onAssistantToggle={onAssistantToggle}
            profileHref={profileHref}
            tenantLabel={dataPack.branding.tenantName}
          />
        ) : null}

        {canOpenAssistant && onAssistantToggle && !assistantOpen ? (
          <div className="pointer-events-none fixed bottom-5 right-6 z-30 hidden md:block">
            <PathwaiButton
              onClick={onAssistantToggle}
              className="pointer-events-auto shadow-[0_1px_0_rgba(255,255,255,0.06)_inset,0_4px_14px_rgba(27,27,24,0.18)] transition hover:-translate-y-[1px]"
              colorway="dark"
              size="compact"
              theme={theme}
              style={{
                minHeight: 38,
                borderRadius: 999,
                padding: "0 15px",
                fontSize: "12.5px",
                fontWeight: 600,
              }}
              leading={<Sparkles className="h-3 w-3 text-[#B8A4F0]" strokeWidth={1.8} />}
            >
              Ask AI
            </PathwaiButton>
          </div>
        ) : null}

        <div className="py-7">
          <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-start sm:gap-[18px]">
            <button
              type="button"
              disabled={!founderEditing.canEdit || founderEditing.savingWidgetId === "founder_identity"}
              onClick={() => imageInputRef.current?.click()}
              aria-label={`Update ${(founderNameValue.trim() || "founder")}'s photo`}
              className="group relative grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-[14px] text-left transition focus:outline-none focus:ring-2 focus:ring-[rgba(91,63,204,0.16)] disabled:cursor-default disabled:opacity-100"
              style={{
                background: "#EFE6D9",
                color: "#6B4F20",
              }}
            >
              {founderImageUrl ? (
                <img
                  src={founderImageUrl}
                  alt={founderNameValue.trim() || "Founder"}
                  className="h-full w-full object-cover"
                />
              ) : (
                <span className="text-[22px] font-[550] tracking-[-0.02em]">
                  {initialsFromName(founderNameValue)}
                </span>
              )}

              {founderEditing.canEdit ? (
                <span className="pointer-events-none absolute bottom-1.5 right-1.5 inline-flex h-6 w-6 items-center justify-center rounded-full border border-white/80 bg-white/92 text-[#5B3FCC] shadow-[0_3px_10px_rgba(27,27,24,0.14)] transition group-hover:scale-[1.04]">
                  <Camera size={12} strokeWidth={2} />
                </span>
              ) : null}
            </button>
            <div className="min-w-0 flex-1">
              <h1
                className="flex flex-wrap items-center gap-2 text-[22px] font-medium tracking-[-0.018em]"
                style={{ color: "var(--color-bfn-ink)" }}
              >
                <span>{founderNameValue.trim() || "Founder"}</span>
                {presentation.readinessScore >= 80 ? (
                  <span
                    className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium"
                    style={{
                      background: "var(--color-bfn-ok-soft)",
                      color: "var(--color-bfn-ok)",
                    }}
                  >
                    <Check size={9} strokeWidth={2.5} />
                    Verified
                  </span>
                ) : null}
              </h1>
              <p className="mt-1 text-[14px]" style={{ color: "var(--color-bfn-ink-2)" }}>
                {founderRoleValue.trim() || "Founder"}
              </p>
              <div className="mt-2.5 flex flex-wrap items-center gap-2.5 text-[12.5px]" style={{ color: "var(--color-bfn-ink-3)" }}>
                {founderLocationValue.trim() ? (
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin size={12} strokeWidth={1.8} />
                    {founderLocationValue}
                  </span>
                ) : null}
                {stageValue ? (
                  <span className="inline-flex items-center gap-1.5">
                    <span className="inline-block h-[5px] w-[5px] rounded-full bg-[var(--color-bfn-warn)]" />
                    {stageValue}
                  </span>
                ) : null}
                {founderIdentity?.defaultState.cohort ? (
                  <span>{founderIdentity.defaultState.cohort}</span>
                ) : null}
                <span className="inline-flex items-center gap-1.5" style={latestActivityItem ? { color: "var(--color-bfn-ok)" } : undefined}>
                  <span className={`inline-block h-[5px] w-[5px] rounded-full ${latestActivityItem ? "bg-[var(--color-bfn-ok)]" : "bg-[var(--color-bfn-ink-4)]"}`} />
                  {activityLabel}
                </span>
              </div>
            </div>
          </div>

          {conflictMarkers.length ? (
            <button
              type="button"
              onClick={openActivity}
              className="mb-7 grid w-full gap-1 rounded-[12px] border px-4 py-3 text-left transition hover:bg-[var(--color-bfn-surface-hover)]"
              style={{
                background: "color-mix(in srgb, var(--color-bfn-warn-soft) 82%, var(--color-bfn-surface))",
                borderColor: "color-mix(in srgb, var(--color-bfn-warn) 34%, var(--color-bfn-line))",
              }}
            >
              <span
                className="text-[10.5px] font-medium uppercase tracking-[0.05em]"
                style={{ color: "var(--color-bfn-warn)" }}
              >
                Profile update to review
              </span>
              <span className="text-[13.5px] font-medium" style={{ color: "var(--color-bfn-ink)" }}>
                {conflictSummaryCopy}
              </span>
              <span className="text-[12.5px] leading-[1.55]" style={{ color: "var(--color-bfn-ink-3)" }}>
                {conflictFieldSummary ? `Updated fields: ${conflictFieldSummary}. ` : ""}
                Open Activity to review what changed.
              </span>
            </button>
          ) : null}

          <div className="grid grid-cols-2 gap-3 md:grid-cols-6">
            {founderNoteValue.trim() || founderEditing.canEdit ? (
              <QuietCard
                span={6}
                title="Founder note"
                icon={<Sparkles size={13} strokeWidth={1.6} />}
                onClick={openFounderNote}
                body={(
                  <div className="grid gap-2">
                    <p
                      className="max-w-[72ch] text-[15.5px] leading-[1.65] tracking-[-0.01em] md:text-[16.5px]"
                      style={{ color: "var(--color-bfn-ink)" }}
                    >
                      {founderNoteValue.trim() || "Add the founder context that should guide BFN support, referrals, and introductions."}
                    </p>
                    <p className="text-[12.5px] leading-[1.55]" style={{ color: "var(--color-bfn-ink-3)" }}>
                      {founderEditing.canEdit
                        ? "Open the sidebar to refine the founder note, profile details, and working style context."
                        : "Current focus, founder context, and the working style that will make BFN support more useful."}
                    </p>
                  </div>
                )}
              />
            ) : null}

            {ventureNameValue.trim() || ventureSummaryValue.trim() || dataPack.startup.industries.length || founderEditing.canEdit ? (
              <QuietCard
                span={4}
                title="Venture"
                icon={<Building2 size={13} strokeWidth={1.6} />}
                onClick={openVenture}
                body={(
                  <div>
                    <h3 className="text-[16px] font-medium tracking-[-0.01em]" style={{ color: "var(--color-bfn-ink)" }}>
                      {ventureNameValue.trim() || "Add venture name"}
                    </h3>
                    <p className="mt-1 text-[13px] leading-[1.55]" style={{ color: "var(--color-bfn-ink-3)" }}>
                      {ventureSummaryValue.trim() || "Open the sidebar to add the venture one-liner, stage, and revenue snapshot."}
                    </p>
                    {dataPack.startup.industries.length ? (
                      <div className="mt-2 flex flex-wrap gap-1">
                        {dataPack.startup.industries.slice(0, 3).map((tag) => (
                          <span
                            key={tag}
                            className="inline-flex items-center rounded-[4px] border px-2 py-0.5 text-[11.5px]"
                            style={{
                              background: "var(--color-bfn-surface-alt)",
                              borderColor: "var(--color-bfn-line)",
                              color: "var(--color-bfn-ink-2)",
                            }}
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    ) : null}
                  </div>
                )}
              />
            ) : null}

            {openToPreviewRows.length || founderEditing.canEdit ? (
              <QuietCard
                span={2}
                title="Open to"
                icon={<Users size={13} strokeWidth={1.6} />}
                onClick={openOpenTo}
                body={(
                  <div className="md:max-w-[220px]">
                    {openToPreviewRows.length ? (
                      <div className="grid">
                        {openToPreviewRows.slice(0, 4).map((row, index, rows) => (
                          <div key={row.label}>
                            <div className="grid grid-cols-[1fr_auto] items-center gap-3 py-3">
                              <span className="text-[13.5px] font-medium" style={{ color: "var(--color-bfn-ink)" }}>
                                {row.label}
                              </span>
                              <span className="text-[13px]" style={{ color: "var(--color-bfn-ink-4)" }}>›</span>
                            </div>
                            {index < rows.length - 1 ? (
                              <div className="h-px w-full" style={{ background: "var(--color-bfn-line)" }} />
                            ) : null}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-[12.5px] leading-[1.55]" style={{ color: "var(--color-bfn-ink-3)" }}>
                        Add the intro lanes where this founder wants BFN help.
                      </p>
                    )}
                  </div>
                )}
              />
            ) : null}

            {programGoalPreviewRows.length || founderEditing.canEdit ? (
              <QuietCard
                span={3}
                title="Program goals"
                icon={<Clock3 size={13} strokeWidth={1.6} />}
                onClick={openGoals}
                body={(
                  <div className="grid gap-0">
                    {programGoalPreviewRows.length ? (
                      programGoalPreviewRows.slice(0, 3).map((goal, index) => (
                        <div key={`${goal.label}:${goal.target}:${index}`} className="grid grid-cols-[16px_1fr_auto] items-center gap-2 border-b py-2 last:border-b-0" style={{ borderColor: "var(--color-bfn-line)" }}>
                          <span className="text-[11px]" style={{ color: "var(--color-bfn-ink-3)" }}>{index + 1}</span>
                          <span className="truncate text-[12.5px]" style={{ color: "var(--color-bfn-ink)" }}>{goal.label || "Untitled goal"}</span>
                          <span className="text-[11px]" style={{ color: "var(--color-bfn-ink-3)" }}>
                            {goal.target || "Target pending"}
                          </span>
                        </div>
                      ))
                    ) : (
                      <p className="py-2 text-[12.5px] leading-[1.55]" style={{ color: "var(--color-bfn-ink-3)" }}>
                        Add the goals and next targets the founder is working toward this cycle.
                      </p>
                    )}
                  </div>
                )}
              />
            ) : null}

            {documents ? (
              <div className="col-span-2 h-full md:col-span-3">
                <DocumentsDefault
                  widget={documents}
                  className="flex h-full min-h-[140px] flex-col"
                  onOpen={handleDocumentsCardOpen}
                  ariaLabel="Open Documents"
                />
              </div>
            ) : null}

            {latestActivity?.defaultState.items.length ? (
              <QuietCard
                span={2}
                title="Activity"
                icon={<Clock3 size={13} strokeWidth={1.6} />}
                onClick={openActivity}
                body={(
                  <div className="grid gap-0">
                    {latestActivity.defaultState.items.slice(0, 3).map((item, index) => (
                      <div key={`${item.summary}:${index}`} className="grid grid-cols-[12px_1fr_auto] items-center gap-2 border-b py-2 last:border-b-0" style={{ borderColor: "var(--color-bfn-line)" }}>
                        <span
                          className="ml-[3px] h-[6px] w-[6px] rounded-full"
                          style={{ background: index === 0 ? "var(--color-bfn-ok)" : "var(--color-bfn-ink-4)" }}
                        />
                        <span className="truncate text-[12.5px]" style={{ color: "var(--color-bfn-ink-2)" }}>{item.summary}</span>
                        <span className="text-[11px]" style={{ color: "var(--color-bfn-ink-3)" }}>{formatActivityMeta(item)}</span>
                      </div>
                    ))}
                  </div>
                )}
              />
            ) : null}

            {teamPreviewMembers.length > 0 ? (
              <QuietCard
                span={membersCardSpan}
                title="Members"
                icon={<Users size={13} strokeWidth={1.6} />}
                onClick={openTeam}
                body={(
                  <div className="grid gap-2">
                    {teamPreviewMembers.slice(0, 2).map((member, index) => {
                      const [background, color] = member.tone.split("|");
                      const meta = "mentorId" in member
                        ? compactPreviewMeta(member.headline) || "Assigned mentor"
                        : compactPreviewMeta(member.role) || compactPreviewMeta(member.location) || "Team member";
                      return (
                        <div
                          key={"mentorId" in member ? member.mentorId : `${member.name}:${member.role}`}
                          className="grid grid-cols-[36px_1fr] items-center gap-3 border-b pb-2 last:border-b-0 last:pb-0"
                          style={{ borderColor: "var(--color-bfn-line)" }}
                        >
                          <span
                            className="grid h-9 w-9 place-items-center rounded-full border text-[12px] font-semibold"
                            style={{
                              background,
                              color,
                              borderColor: "var(--color-bfn-surface)",
                            }}
                          >
                            {member.initials}
                          </span>
                          <span className="min-w-0">
                            <span className="block truncate text-[12.5px] font-medium" style={{ color: "var(--color-bfn-ink)" }}>
                              {member.name}
                            </span>
                            <span className="mt-0.5 block truncate text-[11.5px]" style={{ color: "var(--color-bfn-ink-3)" }}>
                              {meta}
                            </span>
                          </span>
                        </div>
                      );
                    })}
                    {teamPreviewMembers.length > 2 ? (
                      <span className="text-[11.5px]" style={{ color: "var(--color-bfn-ink-3)" }}>
                        +{teamPreviewMembers.length - 2} more in the team directory
                      </span>
                    ) : null}
                  </div>
                )}
              />
                ) : null}
              </div>
              <FounderProfileQuickLinks
                canEdit={founderEditing.canEdit}
                contactItems={contact?.defaultState.items ?? []}
                founderEmail={founderEmailValue}
                founderLink={founderPrimaryLinkValue}
                founderPhone={founderPhoneValue}
                savingWidgetId={founderEditing.savingWidgetId}
                scheduleUrl={scheduleUrlValue}
                startupInstagram={startupInstagramValue}
                startupLinkedin={startupLinkedinValue}
                startupTwitter={startupTwitterValue}
                startupWebsite={startupWebsiteValue}
                onSaveField={async (args) => {
                  await founderEditing.saveWidget(args);
                }}
              />
            </div>
      </div>

      <div
        className={`fixed inset-0 z-[50] bg-[rgba(20,20,18,0.32)] backdrop-blur-[2px] transition ${drawerStack.length > 0 ? "pointer-events-auto opacity-100" : "pointer-events-none opacity-0"}`}
        onClick={popAll}
      />

      <DrawerLayer
        depth={activeDrawerDepth}
        entry={activeDrawerEntry}
        visible={drawerStack.length > 0}
        isPushed={false}
        onBack={activeDrawerDepth > 0 ? () => popTo(activeDrawerDepth) : popAll}
      />
    </section>
  );
}
