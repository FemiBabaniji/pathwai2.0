"use client";

import type {
  FounderCampaignConsolePreset,
} from "@/lib/accelerator/notifications/build-founder-campaign-console-data";
import type {
  FounderNotificationCampaignChannel,
} from "@/lib/accelerator/notifications/founder-campaigns";
import type { FounderQuestionnaireDefinition } from "@/lib/accelerator/portfolio";
import type {
  CampaignAction,
  FounderCampaignConsoleResponse,
} from "./types";

export type CampaignStudioTransport = {
  campaignBasePath: string;
  templateBasePath: string;
  tenantSlug?: string | null;
};

export const DEFAULT_CAMPAIGN_STUDIO_TRANSPORT = {
  campaignBasePath: "/api/accelerator/founder-campaigns",
  templateBasePath: "/api/accelerator/founder-campaign-templates",
} satisfies CampaignStudioTransport;

async function readJson(response: Response) {
  return response.json().catch(() => null) as Promise<Record<string, unknown> | null>;
}

function buildTransportUrl(path: string, tenantSlug?: string | null) {
  const normalizedTenantSlug = tenantSlug?.trim();
  if (!normalizedTenantSlug) return path;

  const url = new URL(
    path,
    typeof window === "undefined" ? "http://localhost" : window.location.origin,
  );
  url.searchParams.set("tenantSlug", normalizedTenantSlug);
  return /^[a-z][a-z\d+\-.]*:\/\//i.test(path) ? url.toString() : `${url.pathname}${url.search}`;
}

export async function updateCampaignStudioTemplate(args: {
  audience: FounderCampaignConsolePreset["audience"];
  body: string;
  deliveryChannel: FounderNotificationCampaignChannel;
  enabled: boolean;
  subject: string;
  targetPortalIds: readonly string[];
  templateKey: string;
  transport: CampaignStudioTransport;
}) {
  const response = await fetch(
    buildTransportUrl(
      `${args.transport.templateBasePath}/${encodeURIComponent(args.templateKey)}`,
      args.transport.tenantSlug,
    ),
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        status: args.enabled ? "active" : "inactive",
        audience: args.audience,
        deliveryChannel: args.deliveryChannel,
        targetPortalIds: args.targetPortalIds,
        subject: args.subject,
        body: args.body,
      }),
    },
  );
  const payload = await readJson(response) as
    | {
        error?: string;
        template?: {
          id: string;
          templateKey: string;
          audience: FounderCampaignConsolePreset["audience"];
          status: "active" | "inactive";
          deliveryChannel: FounderNotificationCampaignChannel;
          targetPortalIds: readonly string[];
          subject: string;
          body: string;
        };
      }
    | null;

  if (!response.ok || !payload?.template) {
    throw new Error(payload?.error ?? "Failed to update the campaign template.");
  }

  return payload.template;
}

export async function submitCampaignStudioRun(args: {
  action: CampaignAction;
  audience: FounderCampaignConsolePreset["audience"];
  automationPreset: "weekly" | "quarterly" | "readiness_threshold" | "goal_completion" | null;
  body: string;
  deliveryChannel: FounderNotificationCampaignChannel;
  purpose: FounderCampaignConsolePreset["purpose"];
  questionnaire: FounderQuestionnaireDefinition | null;
  questionnaireTemplateId: string | null;
  questionnaireTemplateSlug: string | null;
  questionnaireTemplateTitle: string | null;
  scheduledAt: string | null;
  subject: string;
  targetPortalIds: readonly string[];
  templateDescription: string | null;
  templateEnabled: boolean;
  templateKey: string;
  templateSource: string;
  templateTitle: string;
  transport: CampaignStudioTransport;
}) {
  const response = await fetch(buildTransportUrl(args.transport.campaignBasePath, args.transport.tenantSlug), {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      action: args.action,
      purpose: args.purpose,
      templateKey: args.templateKey,
      templateTitle: args.templateTitle,
      templateDescription: args.templateDescription,
      templateSource: args.templateSource,
      audience: args.audience,
      deliveryChannel: args.deliveryChannel,
      templateEnabled: args.templateEnabled,
      targetPortalIds: args.targetPortalIds,
      subject: args.subject,
      body: args.body,
      questionnaire: args.questionnaire,
      questionnaireTemplateId: args.questionnaireTemplateId,
      questionnaireTemplateSlug: args.questionnaireTemplateSlug,
      questionnaireTemplateTitle: args.questionnaireTemplateTitle,
      automationPreset: args.automationPreset,
      scheduledAt: args.scheduledAt,
    }),
  });
  const payload = await readJson(response) as FounderCampaignConsoleResponse | { error?: string } | null;

  if (!response.ok || !payload || !("campaign" in payload)) {
    throw new Error(payload && "error" in payload ? payload.error : "Failed to run founder campaign.");
  }

  return payload;
}
