// @vitest-environment jsdom

import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { SimplifiedCampaignAdminPage } from "@/components/dashboard/accelerator/campaigns/SimplifiedCampaignAdminPage";
import { resolveDefaultDeliveryChannel } from "@/components/dashboard/accelerator/campaigns/format";
import { buildDefaultAcceleratorAdminSettings } from "@/lib/accelerator/admin-settings";
import { buildFounderCampaignConsoleData } from "@/lib/accelerator/notifications/build-founder-campaign-console-data";
import type { FounderNotificationCampaignTemplateRecord } from "@/lib/accelerator/notifications/founder-campaign-templates";
import { buildMultiFounderTenantIndexFixture } from "./tenant-controller-capabilities.fixtures";

function buildSeed(args?: {
  recentRuns?: Parameters<typeof buildFounderCampaignConsoleData>[0]["recentRuns"];
  settings?: Parameters<typeof buildFounderCampaignConsoleData>[0]["settings"];
  templates?: readonly FounderNotificationCampaignTemplateRecord[];
}) {
  const index = buildMultiFounderTenantIndexFixture();
  const staleSignals = [{
    tenantId: "tenant-1",
    portalId: "portal-sparrow",
    portalSlug: "sparrow-labs",
    founderName: "Sara Pope",
    founderEmail: "sara@sparrowlabs.example.com",
    startupName: "Sparrow Labs",
    status: "stale" as const,
    severity: "high" as const,
    targetWidgetId: "open_to" as const,
    summary: "Sparrow Labs has stale networking profile signals (90 days since the last meaningful update).",
    rationale: "Last founder activity was recorded on 2026-02-12. Refresh founder positioning or current asks so search, matching, and operator follow-up stay accurate.",
    lastActivityAt: "2026-02-12T12:00:00.000Z",
    staleSince: "2026-02-12T12:00:00.000Z",
    staleDays: 90,
    generatedAt: "2026-05-12T12:00:00.000Z",
    detectedAt: "2026-05-12T12:00:00.000Z",
    metadata: {},
    lastReason: null,
    lastTriggerEventType: null,
  }];
  const discordEligibilityByPortalId = new Map([
    ["portal-atlas", {
      update_request: {
        deliverable: true,
        discordUserId: "discord-user-atlas",
        discordChannelId: "channel-1",
        discordGuildId: "guild-1",
        reason: null,
      },
    }],
    ["portal-sparrow", {
      stale_profile_nudge: {
        deliverable: true,
        discordUserId: "discord-user-sparrow",
        discordChannelId: "channel-1",
        discordGuildId: "guild-1",
        reason: null,
      },
      update_request: {
        deliverable: false,
        discordUserId: null,
        discordChannelId: "channel-1",
        discordGuildId: "guild-1",
        reason: "No mapped Discord member was found for this founder portal.",
      },
    }],
  ]);

  return buildFounderCampaignConsoleData({
    index,
    staleSignals,
    discordEligibilityByPortalId,
    settings: args?.settings,
    templates: args?.templates,
    recentRuns: args?.recentRuns,
  });
}

function findPressTarget(container: HTMLElement, matcher: (value: string) => boolean) {
  return Array.from(container.querySelectorAll("button, [role='button']")).find((element) => (
    matcher(element.textContent ?? "")
  )) as HTMLElement | undefined;
}

describe("founder campaign console", () => {
  beforeEach(() => {
    (globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  });

  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("renders preset-backed campaign cards in the settings-style index", () => {
    const seed = buildSeed();
    const html = renderToStaticMarkup(createElement(SimplifiedCampaignAdminPage, {
      seed,
      directoryHref: "/bfn-uoft/directory",
    }));

    expect(seed.presets.map((preset) => [preset.purpose, preset.targetCount])).toEqual([
      ["portal_ready", 6],
      ["stale_profile_nudge", 1],
      ["context_refresh", 3],
      ["update_request", 6],
    ]);
    expect(html).toContain("Campaigns");
    expect(html).toContain("My campaigns");
    expect(html).toContain("Templates");
    expect(html).toContain("Portal-ready notification");
    expect(html).toContain("Sparse-profile nudge");
    expect(html).toContain("Context refresh request");
    expect(html).toContain("Bulk update request");
    expect(html).toContain("Founder communications that keep the network current.");
  });

  it("opens the canvas workflow and node drawers for the redesigned editor", async () => {
    const seed = buildSeed();
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(createElement(SimplifiedCampaignAdminPage, {
        seed,
        directoryHref: "/bfn-uoft/directory",
      }));
    });

    const portalReadyCard = findPressTarget(container, (value) => value.includes("Portal-ready notification"));
    expect(portalReadyCard).toBeTruthy();

    await act(async () => {
      portalReadyCard?.click();
    });

    expect(container.textContent).toContain("total subscribers");
    expect(container.textContent).toContain("Activity log");
    expect(container.textContent).toContain("Active");
    expect(container.textContent).toContain("Save draft");
    expect(container.textContent).toContain("Schedule campaign");
    expect(container.textContent).toContain("Run");
    expect(container.textContent).toContain("Suggested founders");

    const triggerNode = findPressTarget(container, (value) => value.includes("Profile becomes network-ready"));
    expect(triggerNode).toBeTruthy();

    await act(async () => {
      triggerNode?.click();
    });

    expect(container.textContent).toContain("Audience mode");
    expect(container.textContent).toContain("Preview founders");
    expect(container.textContent).toContain("Open directory");

    const actionNode = findPressTarget(container, (value) => value.includes("Send portal-ready founder email"));
    expect(actionNode).toBeTruthy();

    await act(async () => {
      actionNode?.click();
    });

    expect(container.textContent).toContain("Subject");
    expect(container.textContent).toContain("Message");
    expect(container.textContent).toContain("Prompt options");

    const outcomeNode = findPressTarget(container, (value) => value.includes("Unlock founder visibility for introductions"));
    expect(outcomeNode).toBeTruthy();

    await act(async () => {
      outcomeNode?.click();
    });

    expect(container.textContent).toContain("Launch summary");
    expect(container.textContent).toContain("Current runtime");
    expect(container.textContent).toContain("Schedule");

    await act(async () => {
      root.unmount();
    });
  });

  it("hides reminder presets when founder reminders are disabled", () => {
    const index = buildMultiFounderTenantIndexFixture();
    const defaults = buildDefaultAcceleratorAdminSettings(index.tenant.name);
    const seed = buildSeed({
      settings: {
        ...defaults,
        notifications: {
          ...defaults.notifications,
          founderReminders: false,
        },
      },
    });
    const html = renderToStaticMarkup(createElement(SimplifiedCampaignAdminPage, {
      seed,
      directoryHref: "/bfn-uoft/directory",
    }));

    expect(seed.presets.map((preset) => preset.purpose)).toEqual([
      "portal_ready",
    ]);
    expect(html).toContain("Portal-ready notification");
    expect(html).not.toContain("Sparse-profile nudge");
    expect(html).not.toContain("Context refresh request");
    expect(html).not.toContain("Bulk update request");
  });

  it("shows the attached questionnaire context when Campaigns opens from a questionnaire automation card", () => {
    const seed = buildSeed();
    const html = renderToStaticMarkup(createElement(SimplifiedCampaignAdminPage, {
      seed,
      directoryHref: "/bfn-uoft/directory",
      initialDraft: {
        openWorkflow: true,
        purpose: "update_request",
        questionnaire: {
          id: "questionnaire-weekly-pulse",
          title: "Weekly pulse · all cohorts",
          description: "Three quick questions for weekly founder momentum.",
          questions: [
            {
              id: "momentum",
              label: "How did momentum change this week?",
              helpText: null,
              type: "text",
              required: true,
              options: [],
              saveTarget: {
                kind: "mapped_field",
                draftKey: "supportQuestions",
              },
            },
          ],
        },
        questionnaireTemplateSlug: "weekly-pulse-all-cohorts",
        questionnaireTemplateTitle: "Weekly pulse · all cohorts",
        automationPreset: "weekly",
      },
    }));

    expect(html).toContain("Attached questionnaire");
    expect(html).toContain("Weekly pulse · all cohorts");
    expect(html).toContain("Weekly automation");
    expect(html).toContain("Responses always land in the founder portal inbox.");
  });

  it("renders questionnaire automations as separate campaign cards with portal-first delivery", () => {
    const seed = buildSeed({
      templates: [
        {
          id: "template-manual-update-request",
          tenantId: "tenant-1",
          templateKey: "update_request",
          purpose: "update_request",
          audience: "all_founders",
          status: "active",
          title: "Bulk update request",
          description: "Generic manual founder refresh.",
          deliveryChannel: "email",
          targetPortalIds: [],
          subject: "Please refresh your founder networking profile",
          body: "Manual update request body.",
          questionnaire: null,
          metadata: {},
          createdBy: "user-1",
          updatedBy: "user-1",
          createdAt: "2026-05-01T12:00:00.000Z",
          updatedAt: "2026-05-01T12:00:00.000Z",
        },
        {
          id: "template-quarterly-questionnaire",
          tenantId: "tenant-1",
          templateKey: "questionnaire:q3-founder-check-in",
          purpose: "update_request",
          audience: "all_founders",
          status: "active",
          title: "Q3 founder check-in",
          description: "Quarterly questionnaire automation.",
          deliveryChannel: "portal",
          targetPortalIds: [],
          subject: "Complete your quarterly founder check-in",
          body: "A questionnaire is waiting in your portal.",
          questionnaire: {
            id: "questionnaire-q3-founder-check-in",
            title: "Q3 founder check-in",
            description: "Quarterly questionnaire automation.",
            questions: [
              {
                id: "progress",
                label: "What changed this quarter?",
                helpText: null,
                type: "text",
                required: true,
                options: [],
                saveTarget: {
                  kind: "mapped_field",
                  draftKey: "supportQuestions",
                },
              },
            ],
          },
          metadata: {
            source: "questionnaire_automation",
            questionnaireTemplateId: "questionnaire-template-q3",
            questionnaireTemplateSlug: "q3-founder-check-in",
            questionnaireTemplateTitle: "Q3 founder check-in",
            automationPreset: "quarterly",
          },
          createdBy: "user-1",
          updatedBy: "user-1",
          createdAt: "2026-05-01T12:00:00.000Z",
          updatedAt: "2026-05-01T12:00:00.000Z",
        },
      ],
    });

    expect(seed.presets.map((preset) => preset.templateKey)).toContain("update_request");
    expect(seed.presets.map((preset) => preset.templateKey)).toContain("questionnaire:q3-founder-check-in");

    const questionnairePreset = seed.presets.find((preset) => preset.templateKey === "questionnaire:q3-founder-check-in");
    expect(questionnairePreset).toMatchObject({
      deliveryChannel: "portal",
      supportedDeliveryChannels: ["portal", "email"],
      source: "questionnaire_automation",
      automationPreset: "quarterly",
      questionnaireTemplateSlug: "q3-founder-check-in",
    });
  });

  it("defaults questionnaire-only delivery channels to portal", () => {
    expect(resolveDefaultDeliveryChannel(["portal"], null)).toBe("portal");
    expect(resolveDefaultDeliveryChannel(["portal"], "portal")).toBe("portal");
    expect(resolveDefaultDeliveryChannel(["portal", "email"], null)).toBe("portal");
    expect(resolveDefaultDeliveryChannel(["portal", "email"], "email")).toBe("email");
    expect(resolveDefaultDeliveryChannel(["email", "discord"], null)).toBe("discord");
  });

  it("shows activate and run now for inactive questionnaire automations", async () => {
    const seed = buildSeed({
      templates: [
        {
          id: "template-quarterly-questionnaire",
          tenantId: "tenant-1",
          templateKey: "questionnaire:q3-founder-check-in",
          purpose: "update_request",
          audience: "all_founders",
          status: "inactive",
          title: "Q3 founder check-in",
          description: "Quarterly questionnaire automation.",
          deliveryChannel: "portal",
          targetPortalIds: [],
          subject: "Complete your quarterly founder check-in",
          body: "A questionnaire is waiting in your portal.",
          questionnaire: {
            id: "questionnaire-q3-founder-check-in",
            title: "Q3 founder check-in",
            description: "Quarterly questionnaire automation.",
            questions: [
              {
                id: "progress",
                label: "What changed this quarter?",
                helpText: null,
                type: "text",
                required: true,
                options: [],
                saveTarget: {
                  kind: "mapped_field",
                  draftKey: "supportQuestions",
                },
              },
            ],
          },
          metadata: {
            source: "questionnaire_automation",
            questionnaireTemplateId: "questionnaire-template-q3",
            questionnaireTemplateSlug: "q3-founder-check-in",
            questionnaireTemplateTitle: "Q3 founder check-in",
            automationPreset: "quarterly",
          },
          createdBy: "user-1",
          updatedBy: "user-1",
          createdAt: "2026-05-01T12:00:00.000Z",
          updatedAt: "2026-05-01T12:00:00.000Z",
        },
      ],
    });
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(createElement(SimplifiedCampaignAdminPage, {
        seed,
        directoryHref: "/bfn-uoft/directory",
        initialDraft: {
          openWorkflow: true,
          purpose: "update_request",
          templateKey: "questionnaire:q3-founder-check-in",
          questionnaireTemplateSlug: "q3-founder-check-in",
          questionnaireTemplateTitle: "Q3 founder check-in",
          automationPreset: "quarterly",
        },
      }));
    });

    const runButton = findPressTarget(container, (value) => value.trim() === "Run");
    expect(runButton).toBeTruthy();

    await act(async () => {
      runButton?.click();
    });

    expect(container.textContent).toContain("Activate and run now");
    expect(container.textContent).toContain("Turn this campaign on, then create founder requests now using the selected prompt option.");

    await act(async () => {
      root.unmount();
    });
  });
});
