"use client";

import { useRef, type ChangeEvent, type ReactNode } from "react";
import {
  ArrowLeft,
  ArrowUpRight,
  ExternalLink,
  Globe2,
  GraduationCap,
  Handshake,
  Instagram,
  Linkedin,
  MessageCircleMore,
  PlayCircle,
  Sparkles,
  Twitter,
  UserRound,
} from "lucide-react";
import type {
  AcceleratorDataPack,
  AcceleratorPresentation,
} from "@/lib/accelerator/packet/types";
import type {
  ContactRenderEntry,
  DocumentsRenderEntry,
  FounderIdentityRenderEntry,
  FounderSnapshotRenderEntry,
  IntroVideoRenderEntry,
  LatestActivityRenderEntry,
  VentureSummaryRenderEntry,
  VentureWebsiteRenderEntry,
} from "@/lib/accelerator/portfolio";
import type { PortalControllerContext } from "@/lib/controller/types";
import { buildUnifiedPortalCardModelFromFounderIdentity } from "@/lib/accelerator/identity-card-model";
import { prepareFounderIdentityImageDataUrl } from "@/lib/accelerator/founder-identity-image";
import type { AcceleratorIdentityToneKey } from "@/lib/accelerator/identity-card-tone";
import { DiscordAgentDropdown } from "./DiscordAgentDropdown";
import { useFounderPortalEditing } from "./FounderPortalEditingContext";
import { usePortalControllerDispatch } from "./usePortalControllerDispatch";
import { WidgetLibraryDemoDocumentsRail } from "./WidgetLibraryDemoDocumentsRail";
import { UnifiedPortalCard } from "../identity/UnifiedPortalCard";
import {
  WORKSPACE_ACTION_CLASS,
  WORKSPACE_BODY_CLASS,
  WORKSPACE_LABEL_CLASS,
  WORKSPACE_MUTED_CLASS,
  WORKSPACE_SECTION_CLASS,
  WORKSPACE_SUBBLOCK_CLASS,
  WORKSPACE_TAG_CLASS,
  WorkspaceEmpty,
  WorkspaceFactList,
  WorkspaceSection,
  WorkspaceSubBlock,
} from "./AcceleratorEditorialWorkspaceSurface";

type FounderSocialKind = FounderIdentityRenderEntry["defaultState"]["socials"][number]["kind"];

function initials(value: string) {
  const parts = value.split(/\s+/g).filter(Boolean).slice(0, 2);
  return parts.map((part) => part.charAt(0).toUpperCase()).join("") || "FN";
}

function compact<T>(values: Array<T | null | undefined | false>) {
  return values.filter(Boolean) as T[];
}

function titleCase(value: string) {
  return value
    .split(/[_\-\s]+/g)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function renderSocialIcon(kind: FounderSocialKind) {
  if (kind === "linkedin") return <Linkedin size={15} />;
  if (kind === "instagram") return <Instagram size={15} />;
  if (kind === "twitter") return <Twitter size={15} />;
  return <Globe2 size={15} />;
}

function WorkspaceLinkCard({
  href,
  label,
  meta,
  icon,
  onClick,
}: {
  href: string;
  label: string;
  meta: string;
  icon: ReactNode;
  onClick?: () => void;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      onClick={onClick}
      className={`${WORKSPACE_SUBBLOCK_CLASS} block transition hover:bg-[#F7F6F2]`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className={`inline-flex items-center gap-2 ${WORKSPACE_LABEL_CLASS}`}>
          {icon}
          <span>{label}</span>
        </div>
        <ExternalLink size={14} className="text-[#8B8F97]" />
      </div>
      <div className="mt-2.5 text-[14px] font-medium text-[#181818]">{meta}</div>
    </a>
  );
}

export function AcceleratorEditorialFounderWorkspacePage({
  dataPack,
  presentation,
  founderIdentity,
  founderSnapshot,
  ventureSummary,
  ventureWebsite,
  documents,
  introVideo,
  latestActivity,
  contact,
  controllerContext,
  onBack,
  onOpenVenture,
  showBackButton = true,
}: {
  dataPack: AcceleratorDataPack;
  presentation: AcceleratorPresentation;
  founderIdentity: FounderIdentityRenderEntry | null;
  founderSnapshot: FounderSnapshotRenderEntry;
  ventureSummary: VentureSummaryRenderEntry | null;
  ventureWebsite: VentureWebsiteRenderEntry | null;
  documents: DocumentsRenderEntry | null;
  introVideo: IntroVideoRenderEntry | null;
  latestActivity: LatestActivityRenderEntry | null;
  contact: ContactRenderEntry | null;
  controllerContext?: PortalControllerContext | null;
  onBack?: (() => void) | null;
  onOpenVenture?: (() => void) | null;
  showBackButton?: boolean;
}) {
  const founderEditing = useFounderPortalEditing();
  const { dispatchInteraction, pendingAction } = usePortalControllerDispatch(controllerContext);
  const imageInputRef = useRef<HTMLInputElement | null>(null);

  const founderName = founderIdentity?.defaultState.founderName ?? dataPack.founder.name ?? "Founder";
  const founderTitle = founderIdentity?.defaultState.founderTitle ?? dataPack.founder.role ?? "Founder";
  const founderLocation = founderIdentity?.defaultState.location ?? dataPack.founder.location ?? "Location not shared";
  const founderSummary = founderIdentity?.defaultState.summary
    ?? founderSnapshot.defaultState.summary
    ?? dataPack.founder.bio
    ?? "A founder profile for networking, mentorship, and program visibility.";
  const founderBio = dataPack.founder.bio
    ?? founderSnapshot.defaultState.previewRows[0]?.value
    ?? "No founder biography has been shared yet.";
  const founderInitials = founderIdentity?.defaultState.initials ?? initials(founderName);
  const ventureName = dataPack.startup.companyName ?? dataPack.startup.name ?? ventureSummary?.defaultState.title ?? "Associated venture";
  const ventureSummaryText = dataPack.startup.oneLiner
    ?? ventureSummary?.defaultState.summary
    ?? "Associated venture summary has not been published yet.";
  const stage = dataPack.startup.stage ?? "Early stage";
  const industry = dataPack.startup.industries[0] ?? dataPack.startup.market ?? "Industry not shared";
  const websiteHref = ventureWebsite?.defaultState.href
    ?? contact?.defaultState.items.find((item) => item.kind === "website")?.href
    ?? dataPack.startup.website
    ?? null;
  const emailHref = contact?.defaultState.items.find((item) => item.kind === "email")?.href ?? null;
  const socialLinks = founderIdentity?.defaultState.socials ?? [];
  const timelineItems = latestActivity?.defaultState.items ?? [];

  const strengths = dataPack.networking.strengths.length > 0
    ? dataPack.networking.strengths
    : founderSnapshot.defaultState.previewRows
      .find((row) => row.label === "Strengths")
      ?.value
      .split(",")
      .map((value) => value.trim())
      .filter(Boolean) ?? [];
  const growthAreas = dataPack.networking.growthAreas.length > 0 ? dataPack.networking.growthAreas : [];
  const supportAreas = dataPack.networking.supportAreas.length > 0 ? dataPack.networking.supportAreas : dataPack.networking.openTo;
  const supportQuestions = dataPack.networking.supportQuestions;
  const expertiseOffered = dataPack.networking.expertiseOffered;
  const workingStyle = compact([
    dataPack.networking.workingStyle,
    dataPack.networking.feedbackApproach,
    dataPack.networking.learningPreference,
    dataPack.networking.giveHelpStyle,
  ]);

  const overviewHighlights = compact([
    dataPack.program.expectations ? { label: "Motivation", value: dataPack.program.expectations } : null,
    dataPack.program.challenges ? { label: "Current challenge", value: dataPack.program.challenges } : null,
    dataPack.program.successDefinition ? { label: "What success looks like", value: dataPack.program.successDefinition } : null,
  ]);
  const developmentGoalsSummary = dataPack.networking.personalDevelopmentGoals.length > 0
    ? dataPack.networking.personalDevelopmentGoals.join(", ")
    : null;

  const featuredLinks = compact([
    dataPack.founder.link ? { label: "Founder link", href: dataPack.founder.link, meta: "Primary profile" as const } : null,
    ...socialLinks.map((social) => ({
      label: titleCase(social.kind),
      href: social.href,
      meta: social.label || "Social profile",
      kind: social.kind,
    })),
    websiteHref ? { label: "Venture website", href: websiteHref, meta: ventureName } : null,
    introVideo?.defaultState.href
      ? {
          label: "Intro video",
          href: introVideo.defaultState.href,
          meta: introVideo.defaultState.providerLabel || "Video",
        }
      : null,
  ]);
  const unifiedFounderCard = founderIdentity
    ? buildUnifiedPortalCardModelFromFounderIdentity({
        draft: founderEditing.profile,
        widget: founderIdentity,
        controllerContext,
      })
    : null;

  async function handleAvatarFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null;
    event.currentTarget.value = "";

    if (!file || !founderEditing.canEdit) return;

    try {
      founderEditing.publishStatusMessage("Preparing founder photo…");
      const founderImageUrl = await prepareFounderIdentityImageDataUrl(file);
      await founderEditing.saveWidget({
        widgetId: "founder_identity",
        updates: {
          founderImageUrl,
        },
        successMessage: "Founder photo updated.",
      });
    } catch (error) {
      founderEditing.publishStatusMessage(
        error instanceof Error ? error.message : "Failed to update founder photo.",
      );
    }
  }

  return (
    <section className="mx-auto grid w-full max-w-[1180px] gap-5" style={{ minWidth: 0 }}>
      <div className="flex flex-wrap items-center justify-between gap-3 px-1">
        <div className="flex min-w-0 flex-wrap items-center gap-2 text-[13px] text-[#7A7A7A]">
          {showBackButton ? (
            <button
              type="button"
              onClick={() => {
                void dispatchInteraction({
                  interaction: "founder_workspace_closed",
                  payload: { widgetId: "founder_snapshot" },
                });
                onBack?.();
              }}
              className={WORKSPACE_ACTION_CLASS}
            >
              <ArrowLeft size={14} />
              Back to member profile
            </button>
          ) : null}
          <span>Directory</span>
          <span>›</span>
          <span className="font-semibold text-[#191919]">{founderName}</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              const url = typeof window !== "undefined" ? window.location.href : "";
              if (url && navigator.clipboard?.writeText) {
                void navigator.clipboard.writeText(url);
              }
              void dispatchInteraction({
                interaction: "founder_workspace_shared",
                payload: { widgetId: "founder_snapshot", founderName },
                successMessage: "Founder link copied.",
              });
            }}
            className={WORKSPACE_ACTION_CLASS}
          >
            Share profile
          </button>

          {emailHref ? (
            <a href={emailHref} className={WORKSPACE_ACTION_CLASS}>
              Contact founder
            </a>
          ) : null}

          <DiscordAgentDropdown
            compact
            triggerLabel="Discord"
            triggerClassName={WORKSPACE_ACTION_CLASS}
          />

          {founderEditing.canEdit ? (
            <button
              type="button"
              className="inline-flex min-h-[36px] items-center justify-center rounded-full bg-[#171717] px-3.5 text-[13px] font-semibold text-white"
            >
              Edit profile
            </button>
          ) : null}
        </div>
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_390px] xl:items-start">
        <div className="grid gap-5">
          {unifiedFounderCard ? (
            <>
              <input
                ref={imageInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                className="hidden"
                onChange={handleAvatarFileChange}
              />
              <UnifiedPortalCard
                avatarActionDisabled={founderEditing.savingWidgetId === "founder_identity"}
                card={unifiedFounderCard}
                variant="widget"
                gradientActionDisabled={founderEditing.savingWidgetId === "founder_identity"}
                onAvatarClick={founderEditing.canEdit ? () => imageInputRef.current?.click() : undefined}
                onIdentityGradientChange={founderEditing.canEdit
                  ? (identityGradientKey: AcceleratorIdentityToneKey) => {
                      void founderEditing.saveWidget({
                        widgetId: "founder_identity",
                        updates: {
                          founderIdentityGradientKey: identityGradientKey,
                        },
                        successMessage: "Identity fill updated.",
                      });
                    }
                  : undefined}
                onSocialOpen={(social) => {
                  void dispatchInteraction({
                    interaction: "social_opened",
                    payload: {
                      kind: social.kind,
                      label: social.label,
                      href: social.href,
                    },
                  });
                }}
              />
            </>
          ) : (
            <section className={WORKSPACE_SECTION_CLASS}>
              <div className="min-w-0">
                <div className={WORKSPACE_LABEL_CLASS}>Founder profile</div>
                <h1 className="mt-1.5 text-[30px] font-semibold tracking-[-0.05em] text-[#171717] lg:text-[34px]">
                  {founderName}
                </h1>
                <div className="mt-1.5 text-[15px] text-[#555B66]">
                  {founderTitle} at {ventureName}
                </div>
                <div className="mt-6 max-w-[62ch] text-[15px] leading-7 text-[#424852]">
                  {founderSummary}
                </div>
              </div>
            </section>
          )}

          <WorkspaceSection eyebrow="Story" title="Personal overview">
            <div className={WORKSPACE_BODY_CLASS}>{founderBio}</div>
            {overviewHighlights.length > 0 ? (
              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                {overviewHighlights.map((item) => (
                  <WorkspaceSubBlock key={item.label} eyebrow={item.label}>
                    <div className="text-[14px] leading-6 text-[#202227]">{item.value}</div>
                  </WorkspaceSubBlock>
                ))}
              </div>
            ) : null}
          </WorkspaceSection>

          <WorkspaceSection eyebrow="How they work" title="Strengths, skills & working style">
            <div className="grid gap-4">
              <WorkspaceSubBlock eyebrow="Strengths" icon={<UserRound size={14} />}>
                <div className="flex flex-wrap gap-2">
                  {strengths.length > 0 ? strengths.map((item) => (
                    <span key={item} className={WORKSPACE_TAG_CLASS}>
                      {item}
                    </span>
                  )) : (
                    <div className={WORKSPACE_MUTED_CLASS}>
                      No strengths have been published yet.
                    </div>
                  )}
                </div>
              </WorkspaceSubBlock>

              <WorkspaceSubBlock eyebrow="Working style" icon={<Sparkles size={14} />}>
                <div className="grid gap-2 text-[14px] leading-6 text-[#202227]">
                  {workingStyle.length > 0 ? workingStyle.map((item) => (
                    <div key={item}>• {item}</div>
                  )) : (
                    <div className={WORKSPACE_MUTED_CLASS}>
                      No working-style notes have been shared yet.
                    </div>
                  )}
                </div>
              </WorkspaceSubBlock>

              {growthAreas.length > 0 ? (
                <WorkspaceSubBlock eyebrow="Growth edges" icon={<GraduationCap size={14} />}>
                  <div className="flex flex-wrap gap-2">
                    {growthAreas.map((item) => (
                      <span key={item} className={WORKSPACE_TAG_CLASS}>
                        {item}
                      </span>
                    ))}
                  </div>
                </WorkspaceSubBlock>
              ) : null}
            </div>
          </WorkspaceSection>

          <WorkspaceSection eyebrow="Shared materials" title="Documents & resources">
            {documents ? (
              <WidgetLibraryDemoDocumentsRail
                widget={documents}
                controllerContext={controllerContext}
                layout="workspace"
              />
            ) : (
              <WorkspaceEmpty>
                No founder-facing files have been shared yet.
              </WorkspaceEmpty>
            )}
          </WorkspaceSection>

          <section className={`${WORKSPACE_SECTION_CLASS} flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between`}>
            <div>
              <div className={WORKSPACE_LABEL_CLASS}>Introductions</div>
              <div className="mt-1.5 text-[22px] font-semibold tracking-[-0.04em] text-[#181818]">
                Want to connect with {founderName}?
              </div>
              <div className={`mt-2 max-w-[52ch] ${WORKSPACE_BODY_CLASS}`}>
                Reach out directly or request a warm introduction through the network.
              </div>
            </div>
            <button
              type="button"
              className="inline-flex min-h-[40px] items-center justify-center rounded-full bg-[#171717] px-4 text-[13px] font-semibold text-white"
              onClick={() => {
                void dispatchInteraction({
                  interaction: "founder_intro_requested",
                  payload: { widgetId: "founder_snapshot", founderName, ventureName },
                  successMessage: "Introduction request recorded.",
                });
              }}
            >
              {pendingAction === "founder_intro_requested" ? "Requesting..." : "Request introduction"}
            </button>
          </section>
        </div>

        <aside className="grid gap-3 content-start">
          <WorkspaceSubBlock eyebrow="Current focus" icon={<Handshake size={14} />}>
            <div className="flex flex-wrap gap-2">
              {supportAreas.length > 0 ? supportAreas.slice(0, 8).map((item) => (
                <span key={item} className={WORKSPACE_TAG_CLASS}>
                  {item}
                </span>
              )) : (
                <div className={WORKSPACE_MUTED_CLASS}>
                  No active support asks have been published yet.
                </div>
              )}
            </div>
          </WorkspaceSubBlock>

          <WorkspaceSubBlock eyebrow="Right now" icon={<MessageCircleMore size={14} />}>
            <div className="grid gap-2 text-[14px] leading-6 text-[#202227]">
              {supportQuestions.length > 0 ? supportQuestions.slice(0, 3).map((question) => (
                <div key={question}>• {question}</div>
              )) : (
                <div className={WORKSPACE_MUTED_CLASS}>
                  No focused support questions have been published yet.
                </div>
              )}
            </div>
          </WorkspaceSubBlock>

          <WorkspaceSubBlock eyebrow="Venture connection" icon={<ArrowUpRight size={14} />}>
            <div className="text-[18px] font-semibold tracking-[-0.04em] text-[#171717]">
              {ventureName}
            </div>
            <div className={`mt-2 ${WORKSPACE_BODY_CLASS}`}>
              {ventureSummaryText}
            </div>
            <div className="mt-3 grid gap-3">
              <div>
                <div className={WORKSPACE_LABEL_CLASS}>Stage</div>
                <div className="mt-1.5 text-[14px] font-medium text-[#171717]">{stage}</div>
              </div>
              <div>
                <div className={WORKSPACE_LABEL_CLASS}>Industry</div>
                <div className="mt-1.5 text-[14px] font-medium text-[#171717]">{industry}</div>
              </div>
              <div>
                <div className={WORKSPACE_LABEL_CLASS}>Location</div>
                <div className="mt-1.5 text-[14px] font-medium text-[#171717]">{dataPack.startup.location || founderLocation}</div>
              </div>
            </div>
            {(onOpenVenture || websiteHref) ? (
              <div className="mt-4 flex flex-wrap gap-2">
                {onOpenVenture ? (
                  <button type="button" onClick={onOpenVenture} className={WORKSPACE_ACTION_CLASS}>
                    Open venture page
                  </button>
                ) : null}
                {websiteHref ? (
                  <a href={websiteHref} target="_blank" rel="noreferrer" className={WORKSPACE_ACTION_CLASS}>
                    Visit website
                  </a>
                ) : null}
              </div>
            ) : null}
          </WorkspaceSubBlock>

          <WorkspaceSection eyebrow="Profile" title="Background & experience">
            <WorkspaceFactList
              items={compact([
                { label: "Role today", value: `${founderTitle} at ${ventureName}` },
                dataPack.program.cohort ? { label: "Program", value: dataPack.program.cohort } : null,
                expertiseOffered.length > 0 ? { label: "Experience themes", value: expertiseOffered.slice(0, 4).join(", ") } : null,
              ])}
            />
            {developmentGoalsSummary ? (
              <div className="mt-4">
                <WorkspaceSubBlock eyebrow="Development goals">
                  <div className="text-[14px] leading-6 text-[#202227]">
                    {developmentGoalsSummary}
                  </div>
                </WorkspaceSubBlock>
              </div>
            ) : null}
          </WorkspaceSection>

          <WorkspaceSection eyebrow="Connect" title="Featured links & recent updates">
            {featuredLinks.length > 0 ? (
              <div className="grid gap-4">
                {featuredLinks.slice(0, 5).map((item) => (
                  <WorkspaceLinkCard
                    key={`${item.label}-${item.href}`}
                    href={item.href}
                    label={item.label}
                    meta={item.meta}
                    icon={"kind" in item && item.kind
                      ? renderSocialIcon(item.kind)
                      : item.label === "Intro video"
                        ? <PlayCircle size={14} />
                        : <Globe2 size={14} />}
                  />
                ))}
              </div>
            ) : (
              <WorkspaceEmpty>
                No featured founder links have been published yet.
              </WorkspaceEmpty>
            )}

            <div className="mt-5">
              <div className={WORKSPACE_LABEL_CLASS}>Recent updates</div>
              <div className="mt-3 grid gap-3">
                {timelineItems.length > 0 ? timelineItems.slice(0, 4).map((item, index) => (
                  <div key={`${item.summary}-${index}`} className={WORKSPACE_SUBBLOCK_CLASS}>
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="text-[14px] font-medium text-[#181818]">
                        {item.widgetLabel ? titleCase(item.widgetLabel) : "Founder update"}
                      </div>
                      {item.at ? (
                        <span className={WORKSPACE_LABEL_CLASS}>{item.at}</span>
                      ) : null}
                    </div>
                    <div className={`mt-2 ${WORKSPACE_BODY_CLASS}`}>{item.summary}</div>
                  </div>
                )) : (
                  <WorkspaceEmpty>
                    No recent founder updates have been published yet.
                  </WorkspaceEmpty>
                )}
              </div>
            </div>
          </WorkspaceSection>
        </aside>
      </div>
    </section>
  );
}
