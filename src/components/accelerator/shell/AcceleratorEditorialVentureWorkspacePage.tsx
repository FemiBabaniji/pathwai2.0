"use client";

import { useRef, type ChangeEvent, type ReactNode } from "react";
import {
  ArrowLeft,
  BriefcaseBusiness,
  CircleDollarSign,
  FileText,
  Globe2,
  Mail,
  Sparkles,
  Sprout,
  UsersRound,
} from "lucide-react";
import { InlineDots } from "@/components/accelerator/loading";
import { prepareFounderIdentityImageDataUrl } from "@/lib/accelerator/founder-identity-image";
import { defaultFounderOpenToDescription } from "@/lib/accelerator/open-to";
import type {
  AcceleratorDataPack,
  AcceleratorPresentation,
} from "@/lib/accelerator/packet/types";
import type {
  ContactRenderEntry,
  DocumentsRenderEntry,
  FounderIdentityRenderEntry,
  IntroVideoRenderEntry,
  LatestActivityRenderEntry,
  MetricStripRenderEntry,
  ProgramGoalsRenderEntry,
  VentureSummaryRenderEntry,
  VentureWebsiteRenderEntry,
} from "@/lib/accelerator/portfolio";
import type { PortalControllerContext } from "@/lib/controller/types";
import { BFN_SETTINGS_TOKENS } from "@/components/dashboard/accelerator/settings/BfnSettingsUi";
import { useFounderPortalEditing } from "./FounderPortalEditingContext";
import { usePortalControllerDispatch } from "./usePortalControllerDispatch";

function compact<T>(values: Array<T | null | undefined | false>) {
  return values.filter(Boolean) as T[];
}

function normalizeText(value: string | null | undefined) {
  return value?.trim() || null;
}

function stripCompanySuffix(value: string) {
  return value.replace(/\b(incorporated|inc\.?|llc|ltd\.?|corp\.?|corporation)\b/gi, "").replace(/\s{2,}/g, " ").trim();
}

function firstLetter(value: string) {
  const cleaned = stripCompanySuffix(value);
  return cleaned.charAt(0).toUpperCase() || "S";
}

function linkTarget(href: string) {
  return href.startsWith("http") ? "_blank" : undefined;
}

function linkRel(href: string) {
  return href.startsWith("http") ? "noreferrer" : undefined;
}

function toSentenceCaseLabel(value: string) {
  return value.replace(/\b\w/g, (char, index) => (index === 0 ? char.toUpperCase() : char.toLowerCase()));
}

function formatStageFundingLabel(value: string | null) {
  if (!value) return null;
  const normalized = value.trim();
  if (!normalized) return null;
  return normalized.charAt(0).toUpperCase() + normalized.slice(1).toLowerCase();
}

function formatDomainLabel(href: string | null | undefined) {
  if (!href) return null;

  try {
    return new URL(href).hostname.replace(/^www\./, "");
  } catch {
    return href.replace(/^https?:\/\//, "");
  }
}

function buildPartnerBadge(tenantLabel: string | null | undefined, cohort: string | null | undefined) {
  const combined = `${tenantLabel ?? ""} ${cohort ?? ""}`;
  const isUoft = /u of t|uoft|toronto/i.test(combined);
  const isBfn = /black founders network|bfn/i.test(combined);

  return {
    primary: isUoft ? "U of T" : isBfn ? "BFN" : (tenantLabel ?? "Program"),
    secondary: isBfn ? "BFN Incubator" : (tenantLabel ?? "Founder network"),
  };
}

function formatUpdateDate(value: string | null | undefined) {
  if (!value) return "Recently";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Recently";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

function buildCurrentlySeeking(dataPack: AcceleratorDataPack) {
  if (normalizeText(dataPack.pitch.ask)) {
    return normalizeText(dataPack.pitch.ask);
  }

  const supportAreas = dataPack.networking.supportAreas.length > 0
    ? dataPack.networking.supportAreas
    : dataPack.networking.openTo;

  if (supportAreas.length === 0) {
    return "Open to aligned introductions and collaborative conversations.";
  }

  return supportAreas.slice(0, 3).join(", ");
}

function buildSupportItemDescription(area: string, dataPack: AcceleratorDataPack) {
  if (area === "Co-founder") {
    const growthAreas = dataPack.networking.growthAreas.join(" ").toLowerCase();
    if (growthAreas.includes("technical") || growthAreas.includes("engineering") || growthAreas.includes("product")) {
      return "Seeking technical co-founder with product and engineering expertise.";
    }
  }

  if (area === "Investors") {
    const fundingStage = formatStageFundingLabel(dataPack.startup.externalFunding);
    if (fundingStage) {
      return `Open to ${fundingStage.toLowerCase()} investor conversations and strategic capital partners.`;
    }
  }

  if (area === "Brand Partners") {
    return "Looking to collaborate with mission-aligned brands and community partners.";
  }

  return defaultFounderOpenToDescription(area);
}

function buildSupportActionLabel(area: string) {
  return area === "Co-founder" || area === "Investors" ? "Request intro" : "Connect";
}

function buildResourceRows(args: {
  dataPack: AcceleratorDataPack;
  ventureWebsite: VentureWebsiteRenderEntry | null;
  documents: DocumentsRenderEntry | null;
  introVideo: IntroVideoRenderEntry | null;
  contact: ContactRenderEntry | null;
}) {
  const rows: Array<{
    key: string;
    label: string;
    title: string;
    href: string;
    icon: ReactNode;
    actionLabel: string;
  }> = [];

  const websiteHref = normalizeText(args.ventureWebsite?.defaultState.href) ?? normalizeText(args.dataPack.startup.website);
  if (websiteHref) {
    const websiteTitle = normalizeText(args.ventureWebsite?.defaultState.domain)
      ?? websiteHref.replace(/^https?:\/\//, "").replace(/\/$/, "");
    rows.push({
      key: `website:${websiteHref}`,
      label: "Website",
      title: websiteTitle,
      href: websiteHref,
      icon: <Globe2 size={18} />,
      actionLabel: "Visit site",
    });
  }

  const documentItems = args.documents?.defaultState.items ?? [];
  const deck = documentItems.find((item) => item.kind === "deck" && item.href);
  const onePager = documentItems.find((item) => {
    const label = `${item.label} ${item.description ?? ""}`.toLowerCase();
    return Boolean(item.href) && (label.includes("one pager") || label.includes("one-pager"));
  });

  const fallbackDocument = documentItems.find((item) => item.href && item.kind === "document");

  for (const item of compact([deck, onePager ?? fallbackDocument])) {
    if (!item.href) continue;
    rows.push({
      key: `${item.kind}:${item.href}`,
      label: toSentenceCaseLabel(item.label),
      title: normalizeText(item.description) ?? item.label,
      href: item.href,
      icon: <FileText size={18} />,
      actionLabel: "View PDF",
    });
  }

  if (rows.length >= 3) return rows.slice(0, 3);

  if (args.introVideo?.defaultState.href) {
    rows.push({
      key: `video:${args.introVideo.defaultState.href}`,
      label: "Intro video",
      title: args.introVideo.defaultState.previewLabel,
      href: args.introVideo.defaultState.href,
      icon: <Sprout size={18} />,
      actionLabel: "Open link",
    });
  }

  const emailItem = args.contact?.defaultState.items.find((item) => item.kind === "email" && item.href);
  if (rows.length < 3 && emailItem?.href) {
    rows.push({
      key: `contact:${emailItem.href}`,
      label: "Contact",
      title: emailItem.value,
      href: emailItem.href,
      icon: <UsersRound size={18} />,
      actionLabel: "Email founder",
    });
  }

  return rows.slice(0, 3);
}

function buildAboutFacts(args: {
  dataPack: AcceleratorDataPack;
  founderIdentity: FounderIdentityRenderEntry | null;
  metricStrip: MetricStripRenderEntry | null;
  presentation: AcceleratorPresentation;
}) {
  const founderName = args.founderIdentity?.defaultState.founderName ?? args.dataPack.founder.name ?? "Founder";
  const founderRole = args.founderIdentity?.defaultState.founderTitle ?? args.dataPack.founder.role ?? "Founder";
  const startupLabel = args.dataPack.startup.name ?? args.dataPack.startup.companyName ?? null;
  const normalizedFounderRole = founderRole.toLowerCase();
  const normalizedStartupLabel = startupLabel?.toLowerCase() ?? null;
  const revenueMetric = args.metricStrip?.defaultState.metrics.find((metric) => metric.label.toLowerCase() === "revenue");
  const revenueStatus = normalizeText(args.dataPack.traction.revenueStatus) ?? revenueMetric?.value ?? null;

  return {
    founder: founderName,
    role: startupLabel && normalizedStartupLabel && normalizedFounderRole.includes(normalizedStartupLabel)
      ? founderRole
      : startupLabel ? `${founderRole}, ${startupLabel}` : founderRole,
    stage: normalizeText(args.dataPack.startup.stage),
    revenue: revenueStatus,
    program: normalizeText(args.dataPack.program.cohort),
    profileStatus: normalizeText(args.presentation.readinessLabel),
    bio: normalizeText(args.dataPack.pitch.summary) ?? normalizeText(args.dataPack.startup.overview),
    businessModel: normalizeText(args.dataPack.startup.businessModel),
  };
}

function MetaLabel({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <div
      className="text-[11px] font-medium uppercase tracking-[0.04em]"
      style={{ color: "var(--color-bfn-ink-3)" }}
    >
      {children}
    </div>
  );
}

function AboutFact({
  label,
  value,
}: {
  label: string;
  value: ReactNode;
}) {
  return (
    <div className="grid gap-1">
      <div className="text-[12px]" style={{ color: "var(--color-bfn-ink-3)" }}>{label}</div>
      <div className="text-[13.5px] leading-[1.6]" style={{ color: "var(--color-bfn-ink)" }}>{value}</div>
    </div>
  );
}

function SectionRow({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="grid gap-4">
      <div className="border-b pb-2" style={{ borderColor: "var(--color-bfn-line)" }}>
        <div className="text-[14px] font-medium" style={{ color: "var(--color-bfn-ink)" }}>
          {title}
        </div>
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

function SupportIcon({
  label,
}: {
  label: string;
}) {
  const icon = label === "Co-founder"
    ? <UsersRound size={17} />
    : label === "Investors"
      ? <CircleDollarSign size={17} />
      : label === "Brand Partners"
        ? <BriefcaseBusiness size={17} />
        : <Sprout size={17} />;

  return (
    <div
      className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] border bg-[var(--color-bfn-surface-alt)] text-[var(--color-bfn-ink-2)]"
      style={{ borderColor: "var(--color-bfn-line)" }}
    >
      {icon}
    </div>
  );
}

function VentureMark({
  companyName,
  logoUrl,
  canEdit,
  editing,
  saving,
  onEdit,
  onReplace,
  onRemove,
}: {
  companyName: string;
  logoUrl: string | null;
  canEdit?: boolean;
  editing?: boolean;
  saving?: boolean;
  onEdit?: () => void;
  onReplace?: () => void;
  onRemove?: () => void;
}) {
  const monogram = firstLetter(companyName);

  return (
    <div className="flex flex-col items-start gap-2">
      <div
        className="grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-[12px] border bg-[var(--color-bfn-surface)]"
        style={{ borderColor: "var(--color-bfn-line-2)" }}
      >
        {logoUrl ? (
          <img
            src={logoUrl}
            alt={`${companyName} logo`}
            className="h-full w-full object-cover"
          />
        ) : (
          <span className="text-[22px] font-[550] tracking-[-0.02em] text-[#294166]">
            {monogram}
          </span>
        )}
      </div>
      {canEdit ? (
        <div className="flex flex-wrap gap-2">
          {editing ? (
            <>
              <button
                type="button"
                onClick={onReplace}
                disabled={saving}
                className="inline-flex min-h-[30px] items-center justify-center rounded-[6px] border bg-[var(--color-bfn-surface)] px-3 text-[13px] font-[450] text-[var(--color-bfn-ink-2)] transition hover:bg-[var(--color-bfn-surface-hover)] disabled:cursor-wait disabled:opacity-70"
                style={{ borderColor: "var(--color-bfn-line-2)" }}
              >
                {saving ? <InlineDots label="Saving" /> : logoUrl ? "Replace logo" : "Upload logo"}
              </button>
              {logoUrl ? (
                <button
                  type="button"
                  onClick={onRemove}
                  disabled={saving}
                  className="inline-flex min-h-[30px] items-center justify-center rounded-[6px] border bg-[var(--color-bfn-surface)] px-3 text-[13px] font-[450] text-[var(--color-bfn-ink-3)] transition hover:bg-[var(--color-bfn-surface-hover)] disabled:cursor-wait disabled:opacity-70"
                  style={{ borderColor: "var(--color-bfn-line-2)" }}
                >
                  Remove
                </button>
              ) : null}
            </>
          ) : (
            <button
              type="button"
              onClick={onEdit}
              className="inline-flex min-h-[30px] items-center justify-center rounded-[6px] border bg-[var(--color-bfn-surface)] px-3 text-[13px] font-[450] text-[var(--color-bfn-ink-2)] transition hover:bg-[var(--color-bfn-surface-hover)]"
              style={{ borderColor: "var(--color-bfn-line-2)" }}
            >
              Edit logo
            </button>
          )}
        </div>
      ) : null}
    </div>
  );
}

export function AcceleratorEditorialVentureWorkspacePage({
  dataPack,
  presentation,
  founderIdentity,
  ventureSummary,
  ventureWebsite,
  documents,
  introVideo,
  metricStrip,
  programGoals,
  latestActivity,
  contact,
  controllerContext,
  onBack,
  showBackButton = true,
}: {
  dataPack: AcceleratorDataPack;
  presentation: AcceleratorPresentation;
  founderIdentity: FounderIdentityRenderEntry | null;
  ventureSummary: VentureSummaryRenderEntry;
  ventureWebsite: VentureWebsiteRenderEntry | null;
  documents: DocumentsRenderEntry | null;
  introVideo: IntroVideoRenderEntry | null;
  metricStrip: MetricStripRenderEntry | null;
  programGoals: ProgramGoalsRenderEntry | null;
  latestActivity: LatestActivityRenderEntry | null;
  contact: ContactRenderEntry | null;
  controllerContext?: PortalControllerContext | null;
  onBack?: (() => void) | null;
  showBackButton?: boolean;
}) {
  void programGoals;

  const founderEditing = useFounderPortalEditing();
  const { dispatchInteraction } = usePortalControllerDispatch(controllerContext);
  const logoInputRef = useRef<HTMLInputElement | null>(null);
  const isEditingVenture = founderEditing.isEditingWidget("venture_summary");
  const founderName = founderIdentity?.defaultState.founderName ?? dataPack.founder.name ?? "Founder";
  const founderLink = normalizeText(dataPack.founder.link);
  const cohortLabel = founderIdentity?.defaultState.cohort ?? dataPack.program.cohort;
  const partnerBadge = buildPartnerBadge(dataPack.branding.tenantName, cohortLabel);
  const ventureDisplayName = dataPack.startup.name ?? dataPack.startup.companyName ?? founderIdentity?.defaultState.startupName ?? "Venture";
  const ventureLogoUrl = normalizeText(founderEditing.profile?.startupLogoUrl) ?? normalizeText(dataPack.startup.logoUrl);
  const summary = normalizeText(dataPack.startup.oneLiner)
    ?? normalizeText(ventureSummary.defaultState.summary)
    ?? "A concise venture summary has not been published yet.";
  const industries = dataPack.startup.industries.length > 0
    ? dataPack.startup.industries
    : compact([normalizeText(dataPack.startup.market)]);
  const tagValues = compact([
    normalizeText(dataPack.startup.stage),
    ...industries,
    normalizeText(dataPack.program.cohort),
  ]);
  const stageLabel = normalizeText(dataPack.startup.stage);
  const displayTags = [...tagValues];
  if (stageLabel) {
    const stageIndex = displayTags.indexOf(stageLabel);
    if (stageIndex >= 0) {
      displayTags.splice(stageIndex, 1);
    }
  }
  const currentlySeeking = buildCurrentlySeeking(dataPack);
  const aboutFacts = buildAboutFacts({
    dataPack,
    founderIdentity,
    metricStrip,
    presentation,
  });
  const supportAreas = (dataPack.networking.supportAreas.length > 0
    ? dataPack.networking.supportAreas
    : dataPack.networking.openTo).slice(0, 3);
  const updateRows = (latestActivity?.drilldownState.items ?? []).slice(0, 6);
  const resourceRows = buildResourceRows({
    dataPack,
    ventureWebsite,
    documents,
    introVideo,
    contact,
  });
  const websiteHref = normalizeText(ventureWebsite?.defaultState.href) ?? normalizeText(dataPack.startup.website);
  const websiteLabel = formatDomainLabel(websiteHref);
  const contactItem = contact?.defaultState.items.find((item) => item.href) ?? null;

  async function handleLogoFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null;
    event.currentTarget.value = "";

    if (!file || !founderEditing.canEdit) return;

    try {
      founderEditing.publishStatusMessage("Preparing venture logo…");
      const startupLogoUrl = await prepareFounderIdentityImageDataUrl(file);
      await founderEditing.saveWidget({
        widgetId: "venture_summary",
        updates: {
          startupLogoUrl,
        },
        successMessage: "Venture logo updated.",
      });
    } catch (error) {
      founderEditing.publishStatusMessage(
        error instanceof Error ? error.message : "Failed to update venture logo.",
      );
    }
  }

  async function handleShare() {
    void dispatchInteraction({ interaction: "share_profile" });

    if (typeof window === "undefined") return;

    const shareUrl = window.location.href;

    if (navigator.share) {
      try {
        await navigator.share({
          title: document.title,
          url: shareUrl,
        });
        return;
      } catch {
        // Ignore share cancellation.
      }
    }

    if (navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(shareUrl);
      } catch {
        // Ignore clipboard errors. Share is a convenience action.
      }
    }
  }

  return (
    <section className="w-full bg-[var(--color-bfn-bg)]" style={{ ...BFN_SETTINGS_TOKENS, minWidth: 0 }}>
      <div className="sticky top-0 z-[5] border-b bg-[var(--color-bfn-bg)]" style={{ borderColor: "var(--color-bfn-line)" }}>
        <div className="mx-auto flex max-w-[1180px] items-center justify-between gap-4 px-5 py-3 sm:px-7 lg:px-8">
          <div className="flex min-w-0 items-center gap-3 sm:gap-[14px]">
            <div
              className="hidden items-center gap-2 rounded-[8px] border px-[10px] py-1 text-[12px] font-medium sm:inline-flex"
              style={{
                background: "var(--color-bfn-surface)",
                borderColor: "var(--color-bfn-line)",
                color: "var(--color-bfn-ink-2)",
              }}
            >
              <span className="font-[550]" style={{ color: "var(--color-bfn-ink)" }}>
                {partnerBadge.primary}
              </span>
              <span
                className="inline-block h-3 w-px"
                style={{ background: "var(--color-bfn-line-2)" }}
              />
              <span>{partnerBadge.secondary}</span>
            </div>
            <div className="flex min-w-0 items-center gap-1.5 text-[13px]" style={{ color: "var(--color-bfn-ink-3)" }}>
              {showBackButton && onBack ? (
                <button
                  type="button"
                  onClick={() => {
                    void dispatchInteraction({
                      interaction: "venture_workspace_closed",
                      payload: { widgetId: "venture_summary" },
                    });
                    onBack();
                  }}
                  className="inline-flex items-center gap-1 rounded-[4px] px-1.5 py-0.5 transition hover:bg-[var(--color-bfn-surface-hover)] hover:text-[var(--color-bfn-ink)]"
                >
                  <ArrowLeft size={11} strokeWidth={2} />
                  <span className="truncate">{founderName}</span>
                </button>
              ) : (
                <span className="truncate">{founderName}</span>
              )}
              <span style={{ color: "var(--color-bfn-ink-4)" }}>/</span>
              <span className="truncate font-medium" style={{ color: "var(--color-bfn-ink)" }}>
                Venture
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                void handleShare();
              }}
              className="inline-flex h-[30px] items-center rounded-[6px] px-3 text-[13px] font-[450] transition hover:bg-[var(--color-bfn-surface-hover)]"
              style={{ color: "var(--color-bfn-ink-2)" }}
            >
              Share
            </button>
            {contactItem?.href ? (
              <a
                href={contactItem.href}
                target={linkTarget(contactItem.href)}
                rel={linkRel(contactItem.href)}
                onClick={() => {
                  void dispatchInteraction({
                    interaction: contactItem.kind === "schedule" ? "schedule_clicked" : "contact_link_clicked",
                    payload: {
                      href: contactItem.href,
                      label: contactItem.label,
                    },
                  });
                }}
                className="inline-flex min-h-[30px] items-center gap-1.5 rounded-[6px] border px-3 text-[13px] font-[450] shadow-[0_1px_0_rgba(27,27,24,0.02)] transition"
                style={{
                  background: "var(--color-bfn-ink)",
                  borderColor: "var(--color-bfn-ink)",
                  color: "#fff",
                }}
              >
                <Mail size={14} strokeWidth={1.6} />
                Reach out
              </a>
            ) : null}
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-[880px] px-5 py-8 sm:px-8 sm:pb-24">
        {founderEditing.canEdit ? (
          <input
            ref={logoInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            className="hidden"
            onChange={handleLogoFileChange}
          />
        ) : null}

        <div className="grid gap-8">
          <div className="grid gap-5 sm:grid-cols-[56px_minmax(0,1fr)] sm:items-start sm:gap-[18px]">
            <VentureMark
              companyName={ventureDisplayName}
              logoUrl={ventureLogoUrl}
              canEdit={founderEditing.canEdit}
              editing={isEditingVenture}
              saving={founderEditing.savingWidgetId === "venture_summary"}
              onEdit={() => founderEditing.openWidgetEditor("venture_summary")}
              onReplace={() => logoInputRef.current?.click()}
              onRemove={() => {
                void founderEditing.saveWidget({
                  widgetId: "venture_summary",
                  updates: {
                    startupLogoUrl: "",
                  },
                  successMessage: "Venture logo removed.",
                });
              }}
            />

            <div className="min-w-0">
              <MetaLabel>Venture brief</MetaLabel>
              <h1
                className="mt-1 flex flex-wrap items-center gap-2 text-[22px] font-medium tracking-[-0.018em]"
                style={{ color: "var(--color-bfn-ink)" }}
              >
                <span>{ventureDisplayName}</span>
                {stageLabel ? (
                  <span
                    className="inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium"
                    style={{
                      background: "var(--color-bfn-warn-soft)",
                      borderColor: "rgba(176,115,0,0.18)",
                      color: "#6E4900",
                    }}
                  >
                    <span className="inline-block h-[5px] w-[5px] rounded-full bg-[var(--color-bfn-warn)]" />
                    {stageLabel}
                  </span>
                ) : null}
              </h1>
              <p className="mt-1 text-[13px]" style={{ color: "var(--color-bfn-ink-3)" }}>
                <span>Founded by </span>
                {founderLink ? (
                  <a
                    href={founderLink}
                    target={linkTarget(founderLink)}
                    rel={linkRel(founderLink)}
                    className="underline decoration-[var(--color-bfn-line-2)] underline-offset-2"
                    style={{ color: "var(--color-bfn-ink-2)" }}
                  >
                    {founderName}
                  </a>
                ) : (
                  <span style={{ color: "var(--color-bfn-ink-2)" }}>{founderName}</span>
                )}
                {dataPack.startup.founded ? <span>{` · ${dataPack.startup.founded}`}</span> : null}
                {websiteHref ? (
                  <>
                    <span>{` · `}</span>
                    <a
                      href={websiteHref}
                      target={linkTarget(websiteHref)}
                      rel={linkRel(websiteHref)}
                      className="underline decoration-[var(--color-bfn-line-2)] underline-offset-2"
                      style={{ color: "var(--color-bfn-ink-2)" }}
                    >
                      {(websiteLabel ?? websiteHref).replace(/\/$/, "")} ↗
                    </a>
                  </>
                ) : null}
              </p>
            </div>
          </div>

          <p
            className="max-w-[60ch] text-[14.5px] leading-[1.65]"
            style={{ color: "var(--color-bfn-ink-2)" }}
          >
            {summary}
          </p>

          {displayTags.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {displayTags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-[4px] border px-2.5 py-1 text-[12px] font-[450]"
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

          {currentlySeeking ? (
            <div
              className="flex items-start gap-3 rounded-[8px] border px-4 py-3.5"
              style={{
                background: "var(--color-bfn-accent-soft)",
                borderColor: "rgba(91,63,204,0.18)",
              }}
            >
              <div className="mt-0.5 grid h-[22px] w-[22px] shrink-0 place-items-center text-[var(--color-bfn-accent)]">
                <Sparkles size={13} strokeWidth={1.8} />
              </div>
              <div className="min-w-0 flex-1 text-[13px] leading-[1.55]" style={{ color: "var(--color-bfn-ink)" }}>
                <div
                  className="mb-1 text-[11px] font-medium uppercase tracking-[0.04em]"
                  style={{ color: "var(--color-bfn-accent)" }}
                >
                  Currently seeking
                </div>
                {currentlySeeking}
              </div>
            </div>
          ) : null}

          <SectionRow title="About">
            <div className="grid gap-6">
              <div className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
                <AboutFact label="Founder" value={aboutFacts.founder} />
                <AboutFact label="Revenue" value={aboutFacts.revenue ?? <span style={{ color: "var(--color-bfn-ink-3)" }}>Not shared</span>} />
                <AboutFact label="Role" value={aboutFacts.role} />
                <AboutFact label="Program" value={aboutFacts.program ?? <span style={{ color: "var(--color-bfn-ink-3)" }}>Not shared</span>} />
                <AboutFact label="Stage" value={aboutFacts.stage ?? <span style={{ color: "var(--color-bfn-ink-3)" }}>Not shared</span>} />
                <AboutFact
                  label="Profile status"
                  value={(
                    <span style={{ color: "var(--color-bfn-ok)", fontWeight: 500 }}>
                      {aboutFacts.profileStatus ?? "In progress"}
                    </span>
                  )}
                />
              </div>

              <div className="grid gap-x-8 gap-y-4 border-t pt-6 sm:grid-cols-2" style={{ borderColor: "var(--color-bfn-line)" }}>
                <AboutFact
                  label="Bio"
                  value={<span style={{ color: "var(--color-bfn-ink-2)" }}>{aboutFacts.bio ?? "No founder bio has been shared yet."}</span>}
                />
                <AboutFact
                  label="Business model"
                  value={<span style={{ color: "var(--color-bfn-ink-2)" }}>{aboutFacts.businessModel ?? "No business model has been shared yet."}</span>}
                />
              </div>
            </div>
          </SectionRow>

          {supportAreas.length > 0 ? (
            <SectionRow title="Community help">
              <div className="grid divide-y" style={{ borderColor: "var(--color-bfn-line)" }}>
                {supportAreas.map((area) => (
                  <div key={area} className="grid gap-3 py-3 sm:grid-cols-[36px_minmax(0,1fr)_auto] sm:items-center sm:gap-4">
                    <SupportIcon label={area} />
                    <div className="min-w-0">
                      <div className="text-[13.5px] font-medium" style={{ color: "var(--color-bfn-ink)" }}>
                        {area}
                      </div>
                      <div className="mt-0.5 text-[12px] leading-[1.5]" style={{ color: "var(--color-bfn-ink-3)" }}>
                        {buildSupportItemDescription(area, dataPack)}
                      </div>
                    </div>
                    <button
                      type="button"
                      className="inline-flex min-h-[30px] items-center justify-center rounded-[6px] border bg-[var(--color-bfn-surface)] px-3 text-[13px] font-[450] text-[var(--color-bfn-ink-2)] shadow-[0_1px_0_rgba(27,27,24,0.02)] transition hover:bg-[var(--color-bfn-surface-hover)]"
                      style={{ borderColor: "var(--color-bfn-line-2)" }}
                    >
                      {buildSupportActionLabel(area)}
                    </button>
                  </div>
                ))}
              </div>
            </SectionRow>
          ) : null}

          <SectionRow title="Updates log">
            {updateRows.length > 0 ? (
              <div className="grid divide-y" style={{ borderColor: "var(--color-bfn-line)" }}>
                {updateRows.map((item, index) => {
                  const meta = compact([
                    item.widgetLabel,
                    item.sourceLabel && item.sourceLabel !== "Live shell context" ? item.sourceLabel : null,
                  ]).join(" · ");

                  return (
                    <div
                      key={`${item.summary}-${item.at ?? "recent"}-${index}`}
                      className="grid gap-2 py-2.5 sm:grid-cols-[80px_minmax(0,1fr)] sm:gap-4"
                    >
                      <div className="pt-0.5 text-[12px]" style={{ color: "var(--color-bfn-ink-3)" }}>
                        {formatUpdateDate(item.at)}
                      </div>
                      <div className="min-w-0">
                        <div className="text-[13px]" style={{ color: "var(--color-bfn-ink)" }}>
                          {item.summary}
                        </div>
                        {meta ? (
                          <div className="mt-1 text-[11.5px] leading-[1.5]" style={{ color: "var(--color-bfn-ink-3)" }}>
                            {meta}
                          </div>
                        ) : null}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-[13px] leading-[1.6]" style={{ color: "var(--color-bfn-ink-3)" }}>
                Updates will appear here as the portal controller records founder, operator, and AI-backed changes.
              </div>
            )}
          </SectionRow>

          {resourceRows.length > 0 ? (
            <SectionRow title="Links and media">
              <div className="grid gap-2 sm:grid-cols-2">
                {resourceRows.map((row) => (
                  <a
                    key={row.key}
                    href={row.href}
                    target={linkTarget(row.href)}
                    rel={linkRel(row.href)}
                    onClick={() => {
                      void dispatchInteraction({
                        interaction: row.label.toLowerCase().includes("website") ? "venture_website_opened" : "document_opened",
                        payload: {
                          href: row.href,
                          label: row.label,
                        },
                      });
                    }}
                    className="flex items-center gap-3 rounded-[8px] border px-3 py-2.5 transition hover:bg-[var(--color-bfn-surface-alt)]"
                    style={{
                      background: "var(--color-bfn-surface)",
                      borderColor: "var(--color-bfn-line)",
                    }}
                  >
                    <div
                      className="grid h-[26px] w-[26px] shrink-0 place-items-center rounded-[6px]"
                      style={{
                        background: "var(--color-bfn-surface-alt)",
                        color: "var(--color-bfn-ink-3)",
                      }}
                    >
                      {row.icon}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-[13px]" style={{ color: "var(--color-bfn-ink)" }}>
                        {row.label}
                      </div>
                      <div
                        className="truncate text-[11.5px]"
                        style={{
                          color: "var(--color-bfn-ink-3)",
                          fontFamily: "'JetBrains Mono', monospace",
                        }}
                      >
                        {row.title}
                      </div>
                    </div>
                    <span className="shrink-0 text-[13px]" style={{ color: "var(--color-bfn-ink-4)" }}>
                      ↗
                    </span>
                  </a>
                ))}
              </div>
            </SectionRow>
          ) : null}
        </div>
      </div>
    </section>
  );
}
