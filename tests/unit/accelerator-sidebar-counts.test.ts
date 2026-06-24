import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  getTenantCrudDbMock,
  loadAcceleratorQuestionnaireTemplatesMock,
  loadFounderNotificationCampaignTemplatesMock,
} = vi.hoisted(() => ({
  getTenantCrudDbMock: vi.fn(),
  loadAcceleratorQuestionnaireTemplatesMock: vi.fn(),
  loadFounderNotificationCampaignTemplatesMock: vi.fn(),
}));

vi.mock("@/lib/tenant/crud", () => ({
  getTenantCrudDb: getTenantCrudDbMock,
}));

vi.mock("@/lib/accelerator/questionnaire-templates", async () => {
  const actual = await vi.importActual<typeof import("@/lib/accelerator/questionnaire-templates")>("@/lib/accelerator/questionnaire-templates");

  return {
    ...actual,
    loadAcceleratorQuestionnaireTemplates: loadAcceleratorQuestionnaireTemplatesMock,
  };
});

vi.mock("@/lib/accelerator/notifications/founder-campaign-templates", async () => {
  const actual = await vi.importActual<typeof import("@/lib/accelerator/notifications/founder-campaign-templates")>("@/lib/accelerator/notifications/founder-campaign-templates");

  return {
    ...actual,
    loadFounderNotificationCampaignTemplates: loadFounderNotificationCampaignTemplatesMock,
  };
});

import { buildDefaultAcceleratorQuestionnaireTemplates } from "@/lib/accelerator/questionnaire-templates";
import { loadAcceleratorSidebarCounts } from "@/lib/accelerator/sidebar-counts";
import { createSupabaseMock, findQuery, findRpcCall } from "../helpers/supabase";

describe("accelerator sidebar counts", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getTenantCrudDbMock.mockReturnValue(null);
  });

  it("loads all sidebar inputs through one rpc and derives merged counts in memory", async () => {
    const defaults = buildDefaultAcceleratorQuestionnaireTemplates({
      tenantSlug: "bfn-uoft",
    });
    const defaultRequestTemplate = defaults.find((template) => (
      template.deliveryMode === "portal_request" && template.kind !== "public_intake"
    ));

    expect(defaultRequestTemplate).toBeTruthy();

    const db = createSupabaseMock(
      () => ({ data: null }),
      (state) => {
        if (state.fn === "accelerator_sidebar_count_inputs") {
          return {
            data: {
              askCount: 7,
              directoryCount: 19,
              gatedCount: 2,
              questionnaireAutomationCampaignCount: 3,
              questionnaireTemplates: [
                {
                  questionnaireSlug: defaultRequestTemplate?.questionnaireSlug,
                  kind: "public_intake",
                  deliveryMode: "public_link",
                },
                {
                  questionnaireSlug: "operator-office-hours-follow-up",
                  kind: "triggered_survey",
                  deliveryMode: "portal_request",
                },
              ],
            },
          };
        }

        return { data: null };
      },
    );

    const counts = await loadAcceleratorSidebarCounts({
      db: db as never,
      include: ["ask", "campaigns", "directory", "gated", "questionnaires", "requests"],
      productConfig: null,
      settings: {
        notifications: {
          founderReminders: true,
        },
      } as never,
      tenantId: "tenant-1",
      tenantName: "BFN UofT",
      tenantSlug: "bfn-uoft",
    });

    const defaultRequestCount = defaults.filter((template) => (
      template.deliveryMode === "portal_request" && template.kind !== "public_intake"
    )).length;

    expect(counts).toEqual({
      ask: 7,
      campaigns: 7,
      directory: 19,
      gated: 2,
      questionnaires: defaults.length + 1,
      requests: defaultRequestCount,
    });
    expect(findRpcCall(db.rpcCalls, "accelerator_sidebar_count_inputs")).toBeTruthy();
    expect(db.queries).toHaveLength(0);
    expect(loadAcceleratorQuestionnaireTemplatesMock).not.toHaveBeenCalled();
    expect(loadFounderNotificationCampaignTemplatesMock).not.toHaveBeenCalled();
  });

  it("falls back to the slimmer live loaders when the rpc is unavailable", async () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const defaults = buildDefaultAcceleratorQuestionnaireTemplates({
      tenantSlug: "bfn-uoft",
    });
    const defaultRequestTemplate = defaults.find((template) => (
      template.deliveryMode === "portal_request" && template.kind !== "public_intake"
    ));

    expect(defaultRequestTemplate).toBeTruthy();

    loadAcceleratorQuestionnaireTemplatesMock.mockResolvedValue([
      {
        questionnaireSlug: defaultRequestTemplate?.questionnaireSlug,
        kind: "public_intake",
        deliveryMode: "public_link",
      },
      {
        questionnaireSlug: "operator-office-hours-follow-up",
        kind: "triggered_survey",
        deliveryMode: "portal_request",
      },
    ]);
    loadFounderNotificationCampaignTemplatesMock.mockResolvedValue([
      {
        templateKey: "questionnaire:operator-office-hours-follow-up",
        purpose: "update_request",
        metadata: {
          source: "questionnaire_automation",
          questionnaireTemplateSlug: "operator-office-hours-follow-up",
        },
      },
      {
        templateKey: "portal_ready",
        purpose: "portal_ready",
        metadata: {},
      },
    ]);

    const db = createSupabaseMock(
      (state) => {
        if (state.table === "accelerator_tenant_index_projections" && state.action === "select") {
          return {
            data: {
              record_count: 24,
            },
          };
        }

        if (state.table === "accelerator_ask_threads" && state.action === "select") {
          return {
            count: 5,
            data: [],
          } as never;
        }

        return { data: null };
      },
      (state) => {
        if (state.fn === "accelerator_sidebar_count_inputs") {
          return {
            data: null,
            error: {
              message: "Could not find the function public.accelerator_sidebar_count_inputs(p_tenant_id) in the schema cache",
            },
          };
        }

        return { data: null };
      },
    );

    const counts = await loadAcceleratorSidebarCounts({
      db: db as never,
      include: ["ask", "campaigns", "directory", "gated", "questionnaires", "requests"],
      productConfig: null,
      settings: {
        notifications: {
          founderReminders: true,
        },
      } as never,
      tenantId: "tenant-1",
      tenantName: "BFN UofT",
      tenantSlug: "bfn-uoft",
    });

    const defaultRequestCount = defaults.filter((template) => (
      template.deliveryMode === "portal_request" && template.kind !== "public_intake"
    )).length;

    expect(counts).toEqual({
      ask: 5,
      campaigns: 5,
      directory: 24,
      gated: 0,
      questionnaires: defaults.length + 1,
      requests: defaultRequestCount,
    });
    expect(warnSpy).toHaveBeenCalled();
    expect(loadAcceleratorQuestionnaireTemplatesMock).toHaveBeenCalledTimes(1);
    expect(loadFounderNotificationCampaignTemplatesMock).toHaveBeenCalledTimes(1);
    expect(findQuery(db.queries, "accelerator_tenant_index_projections", "select")).toBeTruthy();
    expect(findQuery(db.queries, "engagements", "select")).toBeFalsy();
  });
});
