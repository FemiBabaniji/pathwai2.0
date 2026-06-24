"use client";

import type { CSSProperties, ReactNode } from "react";
import {
  BadgeCheck,
  Building2,
  CalendarDays,
  CircleUserRound,
  Handshake,
  Link2,
  Mail,
  MapPin,
  Phone,
  Rocket,
  Target,
  type LucideIcon,
} from "lucide-react";
import {
  pickStartupDisplayName,
  readFounderDisplayString,
} from "@/lib/accelerator/display";
import type { AcceleratorDataPack, AcceleratorPresentation } from "@/lib/accelerator/packet/types";
import type { PortfolioStoredState } from "@/lib/accelerator/portfolio/provenance-types";
import { buildFounderDirectoryHref } from "@/lib/accelerator/founder-workspace-links";
import { resolveFounderPortalSurfaceContract } from "@/lib/accelerator/productization/founder-surface-contract";
import type { LoadedAcceleratorTemplate } from "@/lib/accelerator/repositories/template-repository.types";
import type { PortalControllerContext } from "@/lib/controller/types";
import { FounderPortalEditingProvider } from "./FounderPortalEditingContext";
import { GenericFounderUtilityRail } from "./GenericFounderUtilityRail";

const headingFont = { className: "font-[var(--font-sans)]" };
const bodyFont = { className: "font-[var(--font-sans)]" };

const COLORS = {
  navy: "#002A5C",
  ink: "#0A1331",
  text: "#4E4E4E",
  panel: "#F3F4F8",
  line: "#DCE3EE",
  softLine: "#E7ECF3",
  page: "#F7F9FC",
};

function compact<T>(values: Array<T | null | undefined | false>) {
  return values.filter(Boolean) as T[];
}

function initialsFromName(name: string | null) {
  const parts = (name ?? "")
    .split(/\s+/g)
    .filter(Boolean)
    .slice(0, 2);
  const initials = parts.map((part) => part.charAt(0).toUpperCase()).join("");
  return initials || "BF";
}

function selectStatusLabel(dataPack: AcceleratorDataPack) {
  return dataPack.program.cohort ?? dataPack.fleet.cohort ?? "Founder Portfolio";
}

function metricValueClass(value: string) {
  if (value.length > 24) return "text-[12px] leading-[1.35]";
  if (value.length > 16) return "text-[14px] leading-[1.25]";
  return "text-[18px] leading-[1.08]";
}

function buildMetricStrip(dataPack: AcceleratorDataPack, presentation: AcceleratorPresentation) {
  const waitlistMetric = dataPack.traction.metrics.find((metric) => {
    const label = metric.label.toLowerCase();
    return label.includes("waitlist") || label.includes("subscriber");
  });

  const networkMetric = dataPack.traction.metrics.find((metric) => {
    const label = metric.label.toLowerCase();
    return label.includes("connection") || label.includes("network");
  });

  return compact([
    dataPack.traction.revenueStatus
      ? { icon: Building2, value: dataPack.traction.revenueStatus, label: "Revenue" }
      : null,
    dataPack.startup.stage
      ? { icon: Rocket, value: dataPack.startup.stage, label: "Stage" }
      : null,
    waitlistMetric
      ? { icon: Target, value: waitlistMetric.value, label: waitlistMetric.label }
      : dataPack.networking.supportAreas.length > 0
        ? { icon: Target, value: String(dataPack.networking.supportAreas.length), label: "Support Areas" }
        : null,
    dataPack.program.cohort
      ? { icon: BadgeCheck, value: dataPack.program.cohort, label: "Cohort" }
      : networkMetric
        ? { icon: BadgeCheck, value: networkMetric.value, label: networkMetric.label }
        : { icon: BadgeCheck, value: presentation.readinessLabel, label: "Profile Status" },
  ]).slice(0, 4);
}

function buildGoalRows(dataPack: AcceleratorDataPack) {
  const goals = dataPack.program.goals.slice(0, 4);
  const milestones = dataPack.program.milestones;

  return goals.map((goal, index) => ({
    label: goal,
    target: milestones[index] ?? milestones[0] ?? "This cohort",
    progress: Math.max(28, 82 - (index * 16)),
  }));
}

function buildOpenToItems(dataPack: AcceleratorDataPack) {
  const directOpenTo = dataPack.networking.openTo;

  if (directOpenTo.length > 0) {
    return directOpenTo.slice(0, 4).map((item, index) => ({
      title: item,
      body: dataPack.networking.supportQuestions[index]
        ?? dataPack.networking.qualitiesContext
        ?? "Open to aligned conversations and warm introductions in this area.",
    }));
  }

  return compact([
    dataPack.networking.supportAreas[0]
      ? {
          title: dataPack.networking.supportAreas[0],
          body: dataPack.networking.supportQuestions[0]
            ?? "Looking for practical support in this area during the cohort.",
        }
      : null,
    dataPack.networking.mentorExpertise[0]
      ? {
          title: dataPack.networking.mentorExpertise[0],
          body: "Would benefit from experienced operators or mentors in this space.",
        }
      : null,
    dataPack.networking.qualitiesSought[0]
      ? {
          title: dataPack.networking.qualitiesSought[0],
          body: dataPack.networking.qualitiesContext ?? "Open to values-aligned collaborators and introductions.",
        }
      : null,
    dataPack.networking.personalDevelopmentGoals[0]
      ? {
          title: dataPack.networking.personalDevelopmentGoals[0],
          body: "A founder-development priority for this program cycle.",
        }
      : null,
  ]).slice(0, 4);
}

function buildContactItems(dataPack: AcceleratorDataPack) {
  return compact([
    dataPack.founder.email
      ? {
          icon: Mail,
          label: "Email",
          value: dataPack.founder.email,
          href: `mailto:${dataPack.founder.email}`,
        }
      : null,
    dataPack.founder.phone
      ? {
          icon: Phone,
          label: "Phone",
          value: dataPack.founder.phone,
          href: `tel:${dataPack.founder.phone}`,
        }
      : null,
    dataPack.founder.link
      ? {
          icon: Link2,
          label: "Founder Profile",
          value: dataPack.founder.link.replace(/^https?:\/\//, ""),
          href: dataPack.founder.link,
        }
      : null,
    dataPack.startup.website
      ? {
          icon: CalendarDays,
          label: "Website",
          value: dataPack.startup.website.replace(/^https?:\/\//, ""),
          href: dataPack.startup.website,
        }
      : null,
  ]).slice(0, 4);
}

function buildSocialButtons(dataPack: AcceleratorDataPack) {
  const resourceLinks = dataPack.documents.resources
    .filter((resource) => resource.kind === "link" && Boolean(resource.href))
    .slice(0, 2)
    .map((resource) => ({
      label: resource.label,
      href: resource.href ?? null,
    }));

  return compact([
    dataPack.founder.link ? { label: "Profile", href: dataPack.founder.link } : null,
    dataPack.startup.website ? { label: "Website", href: dataPack.startup.website } : null,
    ...resourceLinks,
  ]).slice(0, 4);
}

function buildResourceItems(dataPack: AcceleratorDataPack) {
  return compact([dataPack.documents.deck, ...dataPack.documents.resources]).slice(0, 4);
}

function buildIndustryChips(dataPack: AcceleratorDataPack) {
  return dataPack.startup.industries.length > 0
    ? dataPack.startup.industries.slice(0, 4)
    : compact([dataPack.startup.market]);
}

function buildPortalPanelHref(args: {
  panel: "assistant" | "profile";
  invite?: string | null;
  token?: string | null;
}) {
  const search = new URLSearchParams();
  if (args.token) search.set("token", args.token);
  if (args.invite) search.set("invite", args.invite);
  search.set("panel", args.panel);
  return `?${search.toString()}`;
}

function MetaPill({
  children,
  tone = "light",
}: {
  children: ReactNode;
  tone?: "dark" | "light";
}) {
  return (
    <span
      className={[
        "inline-flex items-center rounded-full px-3 py-1.5 text-[9px] font-semibold uppercase tracking-[0.18em]",
        tone === "dark"
          ? "bg-white/10 text-white ring-1 ring-white/14"
          : "bg-[#eef3fa] text-[#002A5C]",
      ].join(" ")}
    >
      {children}
    </span>
  );
}

function SurfaceCard({
  className = "",
  children,
  style,
}: {
  className?: string;
  children: ReactNode;
  style?: CSSProperties;
}) {
  return (
    <section
      className={`overflow-hidden rounded-[24px] border border-[#dce3ee] bg-white shadow-[0_10px_26px_rgba(10,19,49,0.035)] ${className}`.trim()}
      style={style}
    >
      {children}
    </section>
  );
}

function SectionCard({
  icon: Icon,
  title,
  meta,
  children,
  className = "",
  bodyClassName = "",
}: {
  icon: LucideIcon;
  title: string;
  meta?: string | null;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <SurfaceCard className={className}>
      <div className="flex items-center gap-3 px-4 pt-4 sm:px-5">
        <div className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#eef2f8] text-[#002A5C]">
          <Icon size={15} strokeWidth={1.9} />
        </div>
        <div className="min-w-0">
          <div className={`${headingFont.className} text-[18px] font-semibold leading-none tracking-[-0.03em] text-[#0A1331]`}>
            {title}
          </div>
          {meta ? (
            <div className="mt-1 text-[10px] font-medium uppercase tracking-[0.18em] text-[#66748e]">
              {meta}
            </div>
          ) : null}
        </div>
      </div>
      <div className={`px-4 pb-4 pt-4 sm:px-5 ${bodyClassName}`.trim()}>{children}</div>
    </SurfaceCard>
  );
}

function InfoRow({
  label,
  value,
}: {
  label: string;
  value: string | null;
}) {
  if (!value) return null;

  return (
    <div className="grid gap-3 border-t border-[#e7ecf3] py-4 md:grid-cols-[116px_minmax(0,1fr)] md:gap-5">
      <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#64728c]">
        {label}
      </div>
      <div className="text-[14px] leading-6 text-[#4E4E4E]">
        {value}
      </div>
    </div>
  );
}

function ActionChip({
  label,
  href,
  primary = false,
  tone = "light",
}: {
  label: string;
  href?: string | null;
  primary?: boolean;
  tone?: "dark" | "light";
}) {
  const baseClass = primary
    ? "border-white bg-white text-[#002A5C]"
    : tone === "dark"
      ? "border-white/16 bg-white/8 text-white"
      : "border-[#cfd8e7] bg-white text-[#002A5C]";

  const content = (
    <span
      className={`inline-flex items-center rounded-full border px-3.5 py-2 text-[11px] font-semibold tracking-[-0.01em] transition ${baseClass}`}
    >
      {label}
    </span>
  );

  return href ? <a href={href}>{content}</a> : content;
}

function ContactRow({
  icon: Icon,
  label,
  value,
  href,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  href?: string | null;
}) {
  const content = (
    <span className="flex items-start gap-3">
      <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#eef2f8] text-[#002A5C]">
        <Icon size={13} strokeWidth={1.9} />
      </span>
      <span className="min-w-0">
        <span className="block text-[9px] font-semibold uppercase tracking-[0.18em] text-[#6a7892]">
          {label}
        </span>
        <span className="block truncate text-[12px] font-medium leading-[1.45] text-[#0A1331]">
          {value}
        </span>
      </span>
    </span>
  );

  return href ? <a href={href}>{content}</a> : content;
}

function MetricCell({
  icon: Icon,
  value,
  label,
}: {
  icon: LucideIcon;
  value: string;
  label: string;
}) {
  return (
    <div className="flex h-full flex-col justify-between p-4">
      <div className="flex items-center gap-2.5">
        <div className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#eef2f8] text-[#002A5C]">
          <Icon size={14} strokeWidth={1.9} />
        </div>
        <div className="text-[9px] font-semibold uppercase tracking-[0.18em] text-[#64728c]">
          {label}
        </div>
      </div>
      <div
        className={`${headingFont.className} mt-3 max-w-full font-semibold tracking-[-0.04em] text-[#0A1331] ${metricValueClass(value)}`}
      >
        {value}
      </div>
    </div>
  );
}

export function GenericStartupPortfolioShell({
  template,
  dataPack,
  presentation,
  controllerContext,
  latestChanges,
  onRefreshPortal,
}: {
  template: LoadedAcceleratorTemplate;
  dataPack: AcceleratorDataPack;
  presentation: AcceleratorPresentation;
  portfolioState?: PortfolioStoredState | null;
  controllerContext?: PortalControllerContext | null;
  latestChanges?: string[];
  onRefreshPortal?: (() => Promise<boolean>) | null;
}) {
  const metricStrip = buildMetricStrip(dataPack, presentation);
  const goalRows = buildGoalRows(dataPack);
  const openToItems = buildOpenToItems(dataPack);
  const contactItems = buildContactItems(dataPack);
  const socialButtons = buildSocialButtons(dataPack);
  const resourceItems = buildResourceItems(dataPack);
  const industryChips = buildIndustryChips(dataPack);
  const statusLabel = selectStatusLabel(dataPack);
  const startupDisplayName = pickStartupDisplayName(dataPack.startup.name);
  const founderName = readFounderDisplayString(dataPack.founder.name) ?? startupDisplayName ?? "Founder";
  const founderTitle = compact([readFounderDisplayString(dataPack.founder.role), startupDisplayName]).join(", ");
  const founderSummary = dataPack.startup.oneLiner ?? dataPack.pitch.summary ?? dataPack.startup.overview;
  const controllerRuntimeFamily = controllerContext?.runtimeFamily === "immigration"
    ? "immigration"
    : controllerContext?.runtimeFamily === "accelerator"
      ? "accelerator"
      : null;
  const founderSurface = resolveFounderPortalSurfaceContract(
    template.productConfig ?? {
      runtimeFamily: controllerRuntimeFamily,
    },
  );
  const resolvedControllerContext = controllerContext
    ? {
        ...controllerContext,
        runtimeFamily: founderSurface.runtimeFamily,
      }
    : null;
  const directoryHref = buildFounderDirectoryHref({
    runtimeFamily: founderSurface.runtimeFamily,
    portalSlug: resolvedControllerContext?.portalSlug ?? null,
    token: resolvedControllerContext?.token ?? null,
    invite: resolvedControllerContext?.invite ?? null,
    originPortalSlug: resolvedControllerContext?.originPortalSlug ?? null,
    directoryBasePath: template.productConfig?.paths.directory
      ?? (resolvedControllerContext?.tenantSlug ? `/${resolvedControllerContext.tenantSlug}/directory` : "/directory"),
  });
  const editProfileHref = buildPortalPanelHref({
    panel: "profile",
    token: resolvedControllerContext?.token ?? null,
    invite: resolvedControllerContext?.invite ?? null,
  });
  const assistantAllowed = resolvedControllerContext?.assistantAllowed ?? true;

  void template;

  return (
    <FounderPortalEditingProvider
      slug={resolvedControllerContext?.portalSlug ?? null}
      token={resolvedControllerContext?.token ?? null}
      invite={resolvedControllerContext?.invite ?? null}
      runtimeFamily={founderSurface.runtimeFamily}
      latestChanges={latestChanges ?? []}
      onRefreshPortal={onRefreshPortal ?? null}
    >
      <main
        className={`${bodyFont.className} min-h-screen bg-[#f7f9fc] text-[#0A1331]`}
        style={{ backgroundColor: COLORS.page, color: COLORS.ink }}
      >
        {assistantAllowed ? (
          <GenericFounderUtilityRail
            aiHighlightColor={dataPack.branding.accentColor}
            slug={resolvedControllerContext?.portalSlug ?? null}
            tenantSlug={template.productConfig?.tenantSlug ?? resolvedControllerContext?.tenantSlug ?? null}
            tenantLabel={dataPack.branding.tenantName}
            token={resolvedControllerContext?.token ?? null}
            invite={resolvedControllerContext?.invite ?? null}
            runtimeFamily={founderSurface.runtimeFamily}
          />
        ) : null}
        <div className="mx-auto max-w-[980px] px-4 pb-14 pt-6 sm:px-6 lg:px-0">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-4 px-1">
            <div className="min-w-0">
              <div className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[#6b7891]">
                University of Toronto Entrepreneurship
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-3">
                <h1 className={`${headingFont.className} text-[17px] font-semibold tracking-[-0.03em] text-[#002A5C] sm:text-[19px]`}>
                  {dataPack.branding.tenantName ?? "Founder Portfolio"}
                </h1>
                <span className="hidden h-4 w-px bg-[#d7dfec] sm:block" />
                <div className="text-[12px] font-medium text-[#0A1331]">
                  {statusLabel}
                </div>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <span className="inline-flex items-center gap-2 rounded-full bg-[#eef4fb] px-3 py-1.5 text-[11px] font-semibold text-[#002A5C]">
                <span className="h-2.5 w-2.5 rounded-full bg-[#2aaed8]" />
                ONRamp
              </span>
              <span className="grid h-8 w-8 place-items-center rounded-full bg-[#002A5C] text-[11px] font-semibold text-white">
                {initialsFromName(founderName)}
              </span>
            </div>
          </div>

          <div className="grid gap-4 md:auto-rows-[minmax(104px,auto)] md:grid-cols-12 xl:auto-rows-[minmax(112px,auto)]">
            <SurfaceCard className="self-start md:col-span-4 md:row-span-3 md:h-full">
              <div className="flex h-full flex-col px-5 pb-5 pt-5">
                <MetaPill>{statusLabel}</MetaPill>

                <div className="mt-4 grid h-[88px] w-[88px] place-items-center rounded-[22px] bg-[linear-gradient(180deg,#f2f4f8_0%,#e8edf4_100%)] text-[30px] font-semibold tracking-[-0.05em] text-[#002A5C] shadow-[inset_0_1px_0_rgba(255,255,255,0.72)]">
                  {initialsFromName(founderName)}
                </div>

                <div className="mt-4">
                  <h2 className={`${headingFont.className} text-[22px] font-semibold leading-[0.95] tracking-[-0.05em] text-[#0A1331]`}>
                    {founderName}
                  </h2>

                  {founderTitle ? (
                    <div className="mt-2 text-[14px] font-medium leading-6 text-[#002A5C]">
                      {founderTitle}
                    </div>
                  ) : null}

                  {dataPack.founder.location ? (
                    <div className="mt-3 flex items-center gap-2 text-[13px] text-[#4E4E4E]">
                      <MapPin size={14} className="text-[#002A5C]" />
                      {dataPack.founder.location}
                    </div>
                  ) : null}
                </div>

                {contactItems.length > 0 ? (
                  <div className="mt-5 grid gap-3 border-t border-[#e7ecf3] pt-4">
                    {contactItems.slice(0, 2).map((item) => (
                      <ContactRow
                        key={`${item.label}-${item.value}`}
                        icon={item.icon}
                        label={item.label}
                        value={item.value}
                        href={item.href}
                      />
                    ))}
                  </div>
                ) : null}

                {socialButtons.length > 0 ? (
                  <div className="mt-auto flex flex-wrap gap-2 pt-4">
                    {socialButtons.slice(0, 3).map((button) => (
                      <a
                        key={`${button.label}-${button.href ?? ""}`}
                        href={button.href ?? "#"}
                        className="inline-flex items-center rounded-full bg-[#eef3fa] px-3 py-1.5 text-[11px] font-semibold text-[#002A5C]"
                      >
                        {button.label}
                      </a>
                    ))}
                  </div>
                ) : null}
              </div>
            </SurfaceCard>

            <SurfaceCard
              className="md:col-span-8 md:row-span-2 md:h-full text-white shadow-[0_20px_45px_rgba(0,42,92,0.18)]"
              style={{ background: "linear-gradient(135deg, #002A5C 0%, #103B73 100%)", borderColor: COLORS.navy }}
            >
              <div className="flex h-full flex-col px-6 py-5">
                <div className="flex flex-wrap items-center gap-2">
                  <MetaPill tone="dark">Founder Overview</MetaPill>
                  {startupDisplayName ? <MetaPill tone="dark">{startupDisplayName}</MetaPill> : null}
                </div>

                {founderSummary ? (
                  <p className={`${headingFont.className} mt-4 max-w-[18ch] text-[18px] font-semibold leading-[1.02] tracking-[-0.05em] text-white sm:text-[21px]`}>
                    {founderSummary}
                  </p>
                ) : null}

                {dataPack.pitch.summary && dataPack.pitch.summary !== founderSummary ? (
                  <p className="mt-3 max-w-[54ch] text-[13px] leading-6 text-white/78 line-clamp-2">
                    {dataPack.pitch.summary}
                  </p>
                ) : null}

                <div className="mt-auto flex flex-wrap gap-2 pt-4">
                  <ActionChip
                    label="Directory"
                    href={directoryHref}
                    tone="dark"
                  />
                  <ActionChip label="Edit profile" href={editProfileHref} tone="dark" />
                  <ActionChip
                    label="Message"
                    href={dataPack.founder.email ? `mailto:${dataPack.founder.email}` : null}
                    tone="dark"
                  />
                  <ActionChip
                    label="Connect"
                    href={dataPack.founder.link ?? dataPack.startup.website ?? null}
                    primary
                  />
                </div>
              </div>
            </SurfaceCard>

            <SurfaceCard className="md:col-span-8 md:row-span-1 md:h-full">
              <div className="grid h-full overflow-hidden rounded-[24px] border border-[#e7ecf3] bg-white grid-cols-2 divide-x divide-y divide-[#e7ecf3] md:grid-cols-4 md:divide-y-0">
                {metricStrip.map((metric) => (
                  <div key={`${metric.label}-${metric.value}`} className="min-h-[102px] bg-white">
                    <MetricCell icon={metric.icon} value={metric.value} label={metric.label} />
                  </div>
                ))}
              </div>
            </SurfaceCard>

            <SectionCard
              icon={CircleUserRound}
              title="Founder Snapshot"
              meta="Personal context and growth edges"
              className="md:col-span-4 md:row-span-2 md:h-full"
            >
            <InfoRow label="Bio" value={dataPack.founder.bio} />
            <InfoRow
              label="Strengths"
              value={dataPack.networking.strengths.length > 0 ? dataPack.networking.strengths.join(", ") : null}
            />
            <InfoRow
              label="Growing Areas"
              value={dataPack.networking.growthAreas.length > 0 ? dataPack.networking.growthAreas.join(", ") : null}
            />
          </SectionCard>

          <SectionCard
            icon={Rocket}
            title={startupDisplayName ? `Venture: ${startupDisplayName}` : "Venture"}
            meta="Positioning, market, and business model"
            className="md:col-span-4 md:row-span-2 md:h-full"
          >
            <InfoRow
              label="Pitch"
              value={dataPack.pitch.summary ?? dataPack.startup.oneLiner ?? dataPack.startup.overview}
            />

            {industryChips.length > 0 ? (
              <div className="grid gap-3 border-t border-[#e7ecf3] py-4 md:grid-cols-[116px_minmax(0,1fr)] md:gap-5">
                <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#64728c]">
                  Industry
                </div>
                <div className="flex flex-wrap gap-2">
                  {industryChips.map((chip) => (
                    <span
                      key={chip}
                      className="rounded-full bg-[#eef2f8] px-3 py-1.5 text-[11px] font-semibold text-[#002A5C]"
                    >
                      {chip}
                    </span>
                  ))}
                </div>
              </div>
            ) : null}

            <InfoRow label="Business Model" value={dataPack.startup.businessModel} />
          </SectionCard>

          <SectionCard
            icon={Target}
            title="Program Goals"
            meta="What this founder is working toward next"
            className="md:col-span-4 md:row-span-2 md:h-full"
          >
            <div className="grid gap-4">
              {goalRows.map((goal) => (
                <div key={`${goal.label}-${goal.target}`} className="grid gap-2.5">
                  <div className="flex items-center justify-between gap-3 text-[12px]">
                    <span className="font-semibold text-[#0A1331]">{goal.label}</span>
                    <span className="text-[#66748e]">{goal.target}</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-[#e6ebf3]">
                    <div
                      className="h-full rounded-full bg-[#002A5C]"
                      style={{ width: `${goal.progress}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </SectionCard>

          <SectionCard
            icon={Handshake}
            title="Open To"
            meta="Introductions, support, and collaborative opportunities"
            className="md:col-span-7 md:row-span-2 md:h-full"
          >
            <div className="grid gap-3 sm:grid-cols-2">
              {openToItems.map((item) => (
                <article
                  key={`${item.title}-${item.body}`}
                  className="rounded-[18px] border border-[#e1e7f0] bg-[#f8fafd] px-4 py-4"
                >
                  <div className={`${headingFont.className} text-[15px] font-semibold tracking-[-0.03em] text-[#002A5C]`}>
                    {item.title}
                  </div>
                  <div className="mt-2 text-[13px] leading-6 text-[#4E4E4E]">
                    {item.body}
                  </div>
                </article>
              ))}
            </div>
          </SectionCard>

          <SectionCard
            icon={CalendarDays}
            title="Resources"
            meta="Material attached to the founder packet"
            className="md:col-span-5 md:row-span-2 md:h-full"
          >
            {resourceItems.length > 0 ? (
              <div className="grid gap-3 md:grid-cols-2">
                {resourceItems.map((resource) => (
                  <article
                    key={`${resource.kind}-${resource.label}-${resource.href ?? ""}`}
                    className="rounded-[18px] border border-[#e1e7f0] bg-[#f8fafd] px-4 py-4"
                  >
                    <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#64728c]">
                      {resource.kind}
                    </div>
                    <div className={`${headingFont.className} mt-2 text-[16px] font-semibold tracking-[-0.03em] text-[#002A5C]`}>
                      {resource.label}
                    </div>
                    {resource.description ? (
                      <div className="mt-2 text-[13px] leading-6 text-[#4E4E4E]">
                        {resource.description}
                      </div>
                    ) : null}
                  </article>
                ))}
              </div>
            ) : (
              <div className="rounded-[18px] border border-dashed border-[#d7deea] bg-[#f8fafd] px-5 py-6 text-[14px] leading-6 text-[#66748e]">
                No linked resources have been added to this founder packet yet.
              </div>
            )}
          </SectionCard>
        </div>
        </div>
      </main>
    </FounderPortalEditingProvider>
  );
}
