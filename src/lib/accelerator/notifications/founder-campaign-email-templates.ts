import { PORTFOLIO_WIDGET_DEFINITIONS } from "@/lib/accelerator/portfolio/widget-definitions";
import {
  applyAcceleratorTerminologyText,
  getAcceleratorTerminologyProfile,
  type AcceleratorTerminologyProfileKey,
} from "@/lib/accelerator/productization";
import type { PortfolioWidgetId } from "@/lib/accelerator/portfolio/schema";
import type {
  FounderNotificationCampaign,
  FounderNotificationCampaignPurpose,
  FounderNotificationCampaignTarget,
} from "./founder-campaigns";

export type FounderCampaignEmailRender = {
  subject: string;
  text: string;
  html: string;
  actionUrl: string;
  targetWidgetLabel: string | null;
};

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : "";
}

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll("\"", "&quot;")
    .replaceAll("'", "&#39;");
}

function formatParagraphs(value: string) {
  return value
    .split(/\n{2,}/)
    .map((entry) => entry.trim())
    .filter(Boolean);
}

function interpolateTemplate(
  template: string,
  tokens: Record<string, string>,
) {
  return template.replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (_match, token: string) => tokens[token] ?? "");
}

function buildCallToActionLabel(
  campaign: FounderNotificationCampaign,
  copyFamily?: string | null,
  transform: (text: string) => string = (text) => text,
) {
  if (campaign.questionnaire) {
    return transform("Answer the questionnaire");
  }

  if (copyFamily === "concise_networking") {
    return campaign.purpose === "portal_ready" ? transform("Open your portal") : transform("Review your profile");
  }

  if (copyFamily === "concise_refresh") {
    return transform("Share an update");
  }

  switch (campaign.purpose) {
    case "portal_ready":
      return transform("Open your founder portal");
    case "stale_profile_nudge":
      return transform("Update your profile");
    case "context_refresh":
      return transform("Share your latest update");
    default:
      return transform("Review your founder profile");
  }
}

function resolveTargetWidgetLabel(widgetId?: string | null) {
  if (!widgetId) return null;
  if (!(widgetId in PORTFOLIO_WIDGET_DEFINITIONS)) return null;
  const definition = PORTFOLIO_WIDGET_DEFINITIONS[widgetId as PortfolioWidgetId];
  return definition?.surfaces?.default?.title ?? definition?.id ?? null;
}

function buildVariantDetailParagraph(args: {
  purpose: FounderNotificationCampaignPurpose;
  copyVariant?: string | null;
  copyFamily?: string | null;
  transform?: (text: string) => string;
}) {
  const transform = args.transform ?? ((text: string) => text);
  if (args.copyFamily === "networking_urgency") {
    return transform("A short update now will improve who can find you, support you, and make the right introductions.");
  }

  if (args.copyFamily === "high_touch_review") {
    return transform("Treat this as a quick profile review so operators and mentors have your most current story.");
  }

  if (!args.copyVariant) return null;

  if (args.purpose === "portal_ready") {
    return args.copyVariant === "complete_profile"
      ? transform("Best next step: strengthen any thin sections before you share the profile more broadly.")
      : transform("Best next step: use the portal now to make sharper introductions across the program.");
  }

  if (args.purpose === "stale_profile_nudge") {
    return args.copyVariant === "matching_urgency"
      ? transform("Matching quality drops quickly when your latest traction and asks are missing.")
      : transform("A small profile refresh helps the right peers, mentors, and operators support you faster.");
  }

  return null;
}

export function renderFounderCampaignEmail(args: {
  campaign: FounderNotificationCampaign;
  target: FounderNotificationCampaignTarget;
  tenantName: string;
  portalUrl: string;
  copyVariant?: string | null;
  copyFamily?: string | null;
  terminologyProfileKey?: AcceleratorTerminologyProfileKey | null;
}) : FounderCampaignEmailRender {
  const terminologyProfile = getAcceleratorTerminologyProfile(
    args.terminologyProfileKey ?? "default_founder_networking_v1",
  ) ?? getAcceleratorTerminologyProfile("default_founder_networking_v1")!;
  const transform = (text: string) => applyAcceleratorTerminologyText({
    profile: terminologyProfile,
    text,
  });
  const founderName = readString(args.target.founderName) || "there";
  const startupName = readString(args.target.startupName) || "your company";
  const targetWidgetLabel = resolveTargetWidgetLabel(args.target.targetWidgetId ?? null);
  const rationale = readString(args.target.rationale);
  const ctaLabel = buildCallToActionLabel(args.campaign, args.copyFamily ?? null, transform);

  const tokens = {
    founderName,
    startupName,
    tenantName: readString(args.tenantName) || "your program",
    portalUrl: args.portalUrl,
    targetWidgetId: readString(args.target.targetWidgetId),
    targetWidgetLabel: targetWidgetLabel ?? "",
    rationale,
  };

  const subject = interpolateTemplate(args.campaign.subject, tokens).trim() || args.campaign.subject;
  const baseBody = interpolateTemplate(args.campaign.body, tokens).trim() || args.campaign.body;
  const bodyParagraphs = formatParagraphs(baseBody);
  const detailParagraphs = [
    args.campaign.questionnaire
      ? "Open the portal to answer the structured questionnaire attached to this request."
      : null,
    buildVariantDetailParagraph({
      purpose: args.campaign.purpose,
      copyVariant: args.copyVariant ?? null,
      copyFamily: args.copyFamily ?? null,
      transform,
    }),
    targetWidgetLabel ? `Suggested focus: ${targetWidgetLabel}.` : null,
    rationale ? `Why this request: ${rationale}` : null,
  ].filter((entry): entry is string => Boolean(entry));

  const ctaParagraph = baseBody.includes(args.portalUrl)
    ? null
    : `${ctaLabel}: ${args.portalUrl}`;

  const textParagraphs = [
    `Hi ${founderName},`,
    ...bodyParagraphs,
    ...detailParagraphs,
    ctaParagraph,
    `Thanks,\n${tokens.tenantName}`,
  ].filter((entry): entry is string => Boolean(entry));

  const htmlParagraphs = [
    `<p style="margin:0 0 16px;">Hi ${escapeHtml(founderName)},</p>`,
    ...bodyParagraphs.map((entry) => (
      `<p style="margin:0 0 16px;">${escapeHtml(entry).replaceAll("\n", "<br />")}</p>`
    )),
    ...detailParagraphs.map((entry) => (
      `<p style="margin:0 0 16px;color:#475569;">${escapeHtml(entry)}</p>`
    )),
  ];

  htmlParagraphs.push(
    `<p style="margin:24px 0;"><a href="${escapeHtml(args.portalUrl)}" style="display:inline-block;padding:12px 18px;border-radius:999px;background:#0f172a;color:#ffffff;text-decoration:none;font-weight:600;">${escapeHtml(ctaLabel)}</a></p>`,
  );

  htmlParagraphs.push(
    `<p style="margin:24px 0 0;color:#475569;">Thanks,<br />${escapeHtml(tokens.tenantName)}</p>`,
  );

  return {
    subject,
    text: textParagraphs.join("\n\n"),
    html: [
      "<div style=\"font-family:Arial,sans-serif;font-size:16px;line-height:1.6;color:#0f172a;max-width:640px;\">",
      ...htmlParagraphs,
      "</div>",
    ].join(""),
    actionUrl: args.portalUrl,
    targetWidgetLabel,
  };
}
