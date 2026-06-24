import type { BfnPortfolioViewModel } from "@/components/accelerator/shell/bfn-view-model";
import type { PortfolioMutationSource } from "@/lib/accelerator/portfolio/schema";
import { buildPortfolioWidgetQualitySummary } from "@/lib/accelerator/portfolio/quality-signals";
import type { LatestActivityRenderItem } from "../types";

export function buildFounderIdentityQuality(args: {
  location: string | null;
  summary: string | null;
  socialsCount: number;
  sources: {
    location: { source: PortfolioMutationSource; updatedAt: string | null; confidence?: number | null };
    summary: { source: PortfolioMutationSource; updatedAt: string | null; confidence?: number | null };
    socials: { source: PortfolioMutationSource; updatedAt: string | null; confidence?: number | null };
  };
}) {
  return buildPortfolioWidgetQualitySummary({
    widgetId: "founder_identity",
    fields: [
      {
        label: "Founder summary",
        present: Boolean(args.summary),
        missingSeverity: "high",
        reason: "This profile still needs a short founder summary.",
        suggestedAction: "Add a concise summary so people understand who you are before they open the full profile.",
      },
      {
        label: "Location",
        present: Boolean(args.location),
        missingSeverity: "low",
        reason: "Location context is still missing from the founder identity card.",
        suggestedAction: "Add your location if you want local discovery and event matching to be stronger.",
      },
      {
        label: "Public profiles",
        present: args.socialsCount > 0,
        missingSeverity: "medium",
        reason: "There is no public profile or link attached yet.",
        suggestedAction: "Add LinkedIn or another public profile so people can learn more before reaching out.",
      },
    ],
    sources: [args.sources.location, args.sources.summary, args.sources.socials],
    staleReason: "This identity card still mirrors intake-era positioning.",
    staleAction: "Refresh it with your current role, summary, or public profile links.",
    lowConfidenceReason: "The identity card still needs another public signal to feel complete.",
    lowConfidenceAction: "Add either a summary or a public profile link to make first impressions stronger.",
  });
}

export function buildMetricStripQuality(args: {
  metrics: readonly { label: string; value: string }[];
}) {
  const stageMetric = args.metrics.find((metric) => metric.label.toLowerCase() === "stage");
  const revenueMetric = args.metrics.find((metric) => metric.label.toLowerCase() === "revenue");
  const readinessMetric = args.metrics.find((metric) => metric.label.toLowerCase() === "readiness");

  return buildPortfolioWidgetQualitySummary({
    widgetId: "metric_strip",
    fields: [
      {
        label: "Stage",
        present: Boolean(stageMetric?.value),
        missingSeverity: "medium",
        reason: "The portfolio still needs current stage context.",
        suggestedAction: "Add the startup stage so the profile is easier to place quickly.",
      },
      {
        label: "Revenue",
        present: Boolean(revenueMetric?.value),
        missingSeverity: "medium",
        reason: "Revenue status is still missing from the metric strip.",
        suggestedAction: "Add revenue status so mentors and investors can calibrate the venture more accurately.",
      },
      {
        label: "Readiness",
        present: Boolean(readinessMetric?.value),
        missingSeverity: "low",
        reason: "Readiness context is not showing yet.",
        suggestedAction: "Confirm the portfolio has enough signal for readiness scoring.",
      },
    ],
    sources: [
      { source: "founder_intake", updatedAt: null },
      { source: "founder_intake", updatedAt: null },
      { source: "controller_context", updatedAt: null },
    ],
    staleReason: "These portfolio metrics still mostly reflect intake-stage information.",
    staleAction: "Refresh stage or revenue status when the company reaches a meaningful milestone.",
    lowConfidenceReason: "The metric strip still needs more than one metric to feel dependable.",
    lowConfidenceAction: "Add stage and revenue status so the profile is easier to triage at a glance.",
  });
}

export function buildProgramGoalsQuality(args: {
  goals: readonly { label: string; target: string }[];
}) {
  return buildPortfolioWidgetQualitySummary({
    widgetId: "program_goals",
    fields: [
      {
        label: "Goals",
        present: args.goals.length > 0,
        missingSeverity: "high",
        reason: "The profile does not yet show what success looks like for this founder.",
        suggestedAction: "Add one or more program goals so supporters know what progress to rally around.",
      },
      {
        label: "Milestones",
        present: args.goals.some((goal) => goal.target.trim().length > 0),
        missingSeverity: "medium",
        reason: "The goals still lack milestone targets or timing.",
        suggestedAction: "Add milestone targets so progress feels concrete and reviewable.",
      },
    ],
    sources: [
      { source: "founder_intake", updatedAt: null },
      { source: "founder_intake", updatedAt: null },
    ],
    lowConfidenceReason: "Program goals still need one more concrete signal to guide support.",
    lowConfidenceAction: "Add either a goal or a milestone target so this section is easier to act on.",
  });
}

export function buildContactQuality(args: {
  email: string | null;
  phone: string | null;
  website: string | null;
  scheduleUrl: string | null;
  sources: {
    email: { source: PortfolioMutationSource; updatedAt: string | null; confidence?: number | null };
    phone: { source: PortfolioMutationSource; updatedAt: string | null; confidence?: number | null };
    website: { source: PortfolioMutationSource; updatedAt: string | null; confidence?: number | null };
    scheduleUrl: { source: PortfolioMutationSource; updatedAt: string | null; confidence?: number | null };
  };
}) {
  return buildPortfolioWidgetQualitySummary({
    widgetId: "contact",
    fields: [
      {
        label: "Direct contact",
        present: Boolean(args.email) || Boolean(args.phone),
        missingSeverity: "high",
        reason: "There is no direct contact path published yet.",
        suggestedAction: "Add an email or phone number so people can follow up without guesswork.",
      },
      {
        label: "Website",
        present: Boolean(args.website),
        missingSeverity: "medium",
        reason: "The company website is still missing from the contact section.",
        suggestedAction: "Add a website so people can self-serve more context before reaching out.",
      },
      {
        label: "Scheduling link",
        present: Boolean(args.scheduleUrl),
        missingSeverity: "low",
        reason: "There is no scheduling link for easy follow-up yet.",
        suggestedAction: "Add a booking link if you want introductions to turn into conversations faster.",
      },
    ],
    sources: [args.sources.email, args.sources.phone, args.sources.website, args.sources.scheduleUrl],
    staleReason: "These outreach details have not been refreshed since intake.",
    staleAction: "Confirm they still reflect the best way to reach you.",
    lowConfidenceReason: "Contact details still need another public touchpoint to feel complete.",
    lowConfidenceAction: "Add either a website or schedule link so follow-up feels lower friction.",
  });
}

export function buildVentureWebsiteQuality(args: {
  href: string | null;
  headline: string | null;
}) {
  return buildPortfolioWidgetQualitySummary({
    widgetId: "venture_website",
    fields: [
      {
        label: "Website URL",
        present: Boolean(args.href),
        missingSeverity: "high",
        reason: "There is no public website linked to this venture yet.",
        suggestedAction: "Add a public website so founders, mentors, and investors can self-serve more context.",
      },
      {
        label: "Homepage message",
        present: Boolean(args.headline),
        missingSeverity: "medium",
        reason: "The website card still needs clear venture positioning.",
        suggestedAction: "Add a one-liner or overview so the website preview lands with context.",
      },
    ],
    sources: [{ source: "founder_intake", updatedAt: null }],
    staleReason: "This website preview still looks like the original intake link.",
    staleAction: "Refresh the website when the public story or landing page has changed.",
    lowConfidenceReason: "The website card still needs one more clear signal to feel trustworthy.",
    lowConfidenceAction: "Pair the public URL with a sharper one-line message.",
  });
}

export function buildDocumentsQuality(args: {
  items: ReadonlyArray<BfnPortfolioViewModel["assets"]["documents"][number]>;
}) {
  return buildPortfolioWidgetQualitySummary({
    widgetId: "documents",
    fields: [
      {
        label: "Public documents",
        present: args.items.length > 0,
        missingSeverity: "high",
        reason: "There are no public founder documents attached yet.",
        suggestedAction: "Add a pitch deck, one-pager, or other reference document so context travels with the profile.",
      },
      {
        label: "Multiple formats",
        present: args.items.length > 1,
        missingSeverity: "low",
        reason: "This document shelf could use a second supporting asset.",
        suggestedAction: "Add a second supporting file if you want investors or mentors to explore more quickly.",
      },
    ],
    sources: [{ source: "founder_intake", updatedAt: null }],
    staleReason: "These public documents may still reflect an earlier version of the company story.",
    staleAction: "Swap in the latest deck or one-pager when the narrative changes.",
    lowConfidenceReason: "The document shelf still feels thin for serious diligence.",
    lowConfidenceAction: "Add at least one current file that matches how you want to be introduced.",
  });
}

export function buildIntroVideoQuality(args: {
  href: string | null;
}) {
  return buildPortfolioWidgetQualitySummary({
    widgetId: "intro_video",
    fields: [
      {
        label: "Video link",
        present: Boolean(args.href),
        missingSeverity: "medium",
        reason: "There is no public intro or demo video attached yet.",
        suggestedAction: "Add a short founder or product video if you want richer first-touch context.",
      },
    ],
    sources: [{ source: "founder_intake", updatedAt: null }],
    staleReason: "This video reference may still point to an older walkthrough.",
    staleAction: "Refresh it when the pitch or product narrative changes.",
    lowConfidenceReason: "A video card without a live link does not add much signal.",
    lowConfidenceAction: "Attach a current public demo or intro video.",
  });
}

export function buildLatestActivityQuality(args: {
  items: readonly LatestActivityRenderItem[];
}) {
  return buildPortfolioWidgetQualitySummary({
    widgetId: "latest_activity",
    fields: [
      {
        label: "Recent update",
        present: args.items.length > 0,
        missingSeverity: "medium",
        reason: "There are no recent founder-facing updates on the profile yet.",
        suggestedAction: "Publish a meaningful edit or update so the profile feels active and current.",
      },
    ],
    sources: args.items.length > 0
      ? [{ source: "founder_portal_update", updatedAt: args.items[0]?.at ?? null }]
      : [],
    staleReason: null,
    staleAction: null,
    lowConfidenceReason: null,
    lowConfidenceAction: null,
  });
}
