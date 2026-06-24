import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createSupabaseMock, findQuery } from "../helpers/supabase";

const {
  getDemoAdminClientMock,
  requireAcceleratorQuestionnaireRequestRoleMock,
} = vi.hoisted(() => ({
  getDemoAdminClientMock: vi.fn(),
  requireAcceleratorQuestionnaireRequestRoleMock: vi.fn(),
}));

vi.mock("@/lib/supabase/admin", () => ({
  getDemoAdminClient: getDemoAdminClientMock,
}));

vi.mock("@/lib/accelerator/access", () => ({
  requireAcceleratorQuestionnaireRequestRole: requireAcceleratorQuestionnaireRequestRoleMock,
}));

function buildTemplateRow(values: unknown) {
  const row = values as Record<string, unknown>;
  return {
    id: "questionnaire-1",
    tenant_id: String(row.tenant_id ?? "tenant-1"),
    questionnaire_slug: String(row.questionnaire_slug ?? "cohort-8-intake"),
    kind: row.kind ?? "public_intake",
    delivery_mode: row.delivery_mode ?? "public_link",
    status: row.status ?? "live",
    title: String(row.title ?? "Cohort 8 intake"),
    description: String(row.description ?? ""),
    sections_json: row.sections_json ?? [],
    distribution_json: row.distribution_json ?? {},
    integration_json: row.integration_json ?? {},
    ui_json: row.ui_json ?? {},
    metadata_json: row.metadata_json ?? {},
    created_by: String(row.created_by ?? "user-1"),
    updated_by: String(row.updated_by ?? "user-1"),
    created_at: "2026-05-05T12:00:00.000Z",
    updated_at: "2026-05-05T12:00:00.000Z",
  };
}

function buildCampaignTemplateRow(values: unknown) {
  const row = values as Record<string, unknown>;
  return {
    id: "campaign-template-1",
    tenant_id: String(row.tenant_id ?? "tenant-1"),
    template_key: String(row.template_key ?? "questionnaire:weekly-pulse-all-cohorts"),
    purpose: row.purpose ?? "update_request",
    audience: row.audience ?? "all_founders",
    status: row.status ?? "active",
    title: String(row.title ?? "Weekly pulse · all cohorts"),
    description: String(row.description ?? ""),
    delivery_channel: row.delivery_channel ?? "portal",
    target_portal_ids: row.target_portal_ids ?? [],
    subject: String(row.subject ?? "Complete your weekly founder check-in"),
    body: String(row.body ?? "A questionnaire is waiting in your portal."),
    questionnaire_json: row.questionnaire_json ?? null,
    metadata_json: row.metadata_json ?? {},
    created_by: String(row.created_by ?? "user-1"),
    updated_by: String(row.updated_by ?? "user-1"),
    created_at: "2026-05-05T12:00:00.000Z",
    updated_at: "2026-05-05T12:00:00.000Z",
  };
}

function buildAuthResult(tenantRole: "owner" | "editor") {
  return {
    success: true as const,
    context: {
      tenant: {
        id: "tenant-1",
        slug: "bfn-uoft",
        name: "BFN Incubator UofT",
      },
      tenantRole,
      user: {
        id: "user-1",
      },
    },
  };
}

describe("accelerator questionnaires route", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
  });

  it("lets editors save a questionnaire template", async () => {
    const db = createSupabaseMock((state) => {
      if (state.table === "accelerator_questionnaire_templates" && state.action === "select") {
        return { data: [], error: null };
      }

      if (state.table === "accelerator_questionnaire_templates" && state.action === "upsert") {
        return { data: buildTemplateRow(state.values), error: null };
      }

      return { data: null, error: null };
    });

    getDemoAdminClientMock.mockReturnValue(db);
    requireAcceleratorQuestionnaireRequestRoleMock.mockResolvedValue(buildAuthResult("editor"));

    const { PUT } = await import("@/app/api/accelerator/questionnaires/[questionnaireSlug]/route");
    const response = await PUT(
      new NextRequest("http://localhost/api/accelerator/questionnaires/cohort-8-intake", {
        method: "PUT",
        body: JSON.stringify({
          kind: "public_intake",
          deliveryMode: "public_link",
          status: "live",
          title: "Cohort 8 intake",
          description: "Operator-managed public intake",
          sections: [],
          distribution: {
            publicLink: "/bfn-uoft/founder-intake",
          },
          integration: {
            airtable: {
              connected: true,
              fieldMappings: [],
              unmappedFields: [],
              recentSyncs: [],
            },
          },
          ui: {
            featured: true,
          },
          metadata: {
            estimatedMinutes: 10,
          },
        }),
      }),
      { params: Promise.resolve({ questionnaireSlug: "cohort-8-intake" }) },
    );
    const json = await response.json();

    expect(response.status).toBe(200);
    expect(json.template).toMatchObject({
      questionnaireSlug: "cohort-8-intake",
      kind: "public_intake",
      deliveryMode: "public_link",
      status: "live",
      title: "Cohort 8 intake",
    });
    expect(findQuery(db.queries, "accelerator_questionnaire_templates", "upsert", (query) => {
      const values = query.values as Record<string, unknown>;
      return values.questionnaire_slug === "cohort-8-intake"
        && values.kind === "public_intake"
        && values.delivery_mode === "public_link";
    })).toBeTruthy();
  });

  it("creates a brand-new portal questionnaire on first save and syncs its automation template", async () => {
    const db = createSupabaseMock((state) => {
      if (state.table === "accelerator_questionnaire_templates" && state.action === "select") {
        return { data: [], error: null };
      }

      if (state.table === "accelerator_questionnaire_templates" && state.action === "upsert") {
        return {
          data: buildTemplateRow({
            ...(state.values as Record<string, unknown>),
            questionnaire_slug: "new-founder-check-in",
            kind: "recurring_check_in",
            delivery_mode: "portal_request",
            status: "draft",
            distribution_json: {
              cadence: "weekly",
            },
            sections_json: [
              {
                id: "section-1",
                title: "Check-in",
                questions: [
                  {
                    id: "momentum",
                    label: "What changed this week?",
                    type: "text",
                    required: true,
                    options: [],
                    saveTarget: {
                      kind: "custom_questionnaire_field",
                      fieldKey: "momentum",
                    },
                  },
                ],
              },
            ],
          }),
          error: null,
        };
      }

      if (state.table === "accelerator_founder_campaign_templates" && state.action === "upsert") {
        return { data: buildCampaignTemplateRow(state.values), error: null };
      }

      return { data: null, error: null };
    });

    getDemoAdminClientMock.mockReturnValue(db);
    requireAcceleratorQuestionnaireRequestRoleMock.mockResolvedValue(buildAuthResult("owner"));

    const { PUT } = await import("@/app/api/accelerator/questionnaires/[questionnaireSlug]/route");
    const response = await PUT(
      new NextRequest("http://localhost/api/accelerator/questionnaires/new-founder-check-in", {
        method: "PUT",
        body: JSON.stringify({
          kind: "recurring_check_in",
          deliveryMode: "portal_request",
          status: "draft",
          title: "New founder check-in",
          description: "Weekly founder update.",
          sections: [
            {
              id: "section-1",
              title: "Check-in",
              questions: [
                {
                  id: "momentum",
                  label: "What changed this week?",
                  type: "text",
                  required: true,
                  options: [],
                  saveTarget: {
                    kind: "custom_questionnaire_field",
                    fieldKey: "momentum",
                  },
                },
              ],
            },
          ],
          distribution: {
            cadence: "weekly",
          },
        }),
      }),
      { params: Promise.resolve({ questionnaireSlug: "new-founder-check-in" }) },
    );
    const json = await response.json();

    expect(response.status).toBe(200);
    expect(json.template).toMatchObject({
      questionnaireSlug: "new-founder-check-in",
      kind: "recurring_check_in",
      deliveryMode: "portal_request",
      status: "draft",
      title: "New founder check-in",
    });
    expect(findQuery(db.queries, "accelerator_questionnaire_templates", "upsert", (query) => {
      const values = query.values as Record<string, unknown>;
      return values.questionnaire_slug === "new-founder-check-in"
        && values.kind === "recurring_check_in"
        && values.delivery_mode === "portal_request";
    })).toBeTruthy();
    expect(findQuery(db.queries, "accelerator_founder_campaign_templates", "upsert", (query) => {
      const values = query.values as Record<string, unknown>;
      return values.template_key === "questionnaire:new-founder-check-in"
        && values.purpose === "update_request"
        && values.delivery_channel === "portal";
    })).toBeTruthy();
  });

  it("rejects invalid public-link delivery for non-intake questionnaires", async () => {
    const db = createSupabaseMock((state) => {
      if (state.table === "accelerator_questionnaire_templates" && state.action === "select") {
        return { data: [], error: null };
      }

      return { data: null, error: null };
    });

    getDemoAdminClientMock.mockReturnValue(db);
    requireAcceleratorQuestionnaireRequestRoleMock.mockResolvedValue(buildAuthResult("owner"));

    const { PUT } = await import("@/app/api/accelerator/questionnaires/[questionnaireSlug]/route");
    const response = await PUT(
      new NextRequest("http://localhost/api/accelerator/questionnaires/weekly-pulse-all-cohorts", {
        method: "PUT",
        body: JSON.stringify({
          kind: "recurring_check_in",
          deliveryMode: "public_link",
          status: "draft",
          title: "Weekly pulse · all cohorts",
          sections: [],
        }),
      }),
      { params: Promise.resolve({ questionnaireSlug: "weekly-pulse-all-cohorts" }) },
    );

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual({
      error: "Only public intake questionnaires can use public_link delivery.",
    });
    expect(findQuery(db.queries, "accelerator_questionnaire_templates", "upsert")).toBeFalsy();
  });

  it("syncs a questionnaire-linked campaign template for portal-request automations", async () => {
    const db = createSupabaseMock((state) => {
      if (state.table === "accelerator_questionnaire_templates" && state.action === "select") {
        return { data: [], error: null };
      }

      if (state.table === "accelerator_questionnaire_templates" && state.action === "upsert") {
        return {
          data: buildTemplateRow({
            ...(state.values as Record<string, unknown>),
            kind: "recurring_check_in",
            delivery_mode: "portal_request",
            status: "draft",
            distribution_json: {
              cadence: "weekly",
            },
            sections_json: [
              {
                id: "section-1",
                title: "Weekly pulse",
                questions: [
                  {
                    id: "momentum",
                    label: "What changed this week?",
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
            ],
          }),
          error: null,
        };
      }

      if (state.table === "accelerator_founder_campaign_templates" && state.action === "upsert") {
        return { data: buildCampaignTemplateRow(state.values), error: null };
      }

      return { data: null, error: null };
    });

    getDemoAdminClientMock.mockReturnValue(db);
    requireAcceleratorQuestionnaireRequestRoleMock.mockResolvedValue(buildAuthResult("owner"));

    const { PUT } = await import("@/app/api/accelerator/questionnaires/[questionnaireSlug]/route");
    const response = await PUT(
      new NextRequest("http://localhost/api/accelerator/questionnaires/weekly-pulse-all-cohorts", {
        method: "PUT",
        body: JSON.stringify({
          kind: "recurring_check_in",
          deliveryMode: "portal_request",
          status: "draft",
          title: "Weekly pulse · all cohorts",
          description: "Three quick weekly questions.",
          sections: [
            {
              id: "section-1",
              title: "Weekly pulse",
              questions: [
                {
                  id: "momentum",
                  label: "What changed this week?",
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
          ],
          distribution: {
            cadence: "weekly",
          },
        }),
      }),
      { params: Promise.resolve({ questionnaireSlug: "weekly-pulse-all-cohorts" }) },
    );

    expect(response.status).toBe(200);
    expect(findQuery(db.queries, "accelerator_founder_campaign_templates", "upsert", (query) => {
      const values = query.values as Record<string, unknown>;
      return values.template_key === "questionnaire:weekly-pulse-all-cohorts"
        && values.delivery_channel === "portal"
        && values.purpose === "update_request";
    })).toBeTruthy();
  });

  it("removes the linked campaign template when the questionnaire no longer qualifies for automation", async () => {
    const db = createSupabaseMock((state) => {
      if (state.table === "accelerator_questionnaire_templates" && state.action === "select") {
        return { data: [], error: null };
      }

      if (state.table === "accelerator_questionnaire_templates" && state.action === "upsert") {
        return {
          data: buildTemplateRow({
            ...(state.values as Record<string, unknown>),
            kind: "recurring_check_in",
            delivery_mode: "portal_request",
            status: "draft",
            distribution_json: {},
            sections_json: [
              {
                id: "section-1",
                title: "Weekly pulse",
                questions: [
                  {
                    id: "momentum",
                    label: "What changed this week?",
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
            ],
          }),
          error: null,
        };
      }

      if (state.table === "accelerator_founder_campaign_templates" && state.action === "delete") {
        return { data: [], error: null };
      }

      return { data: null, error: null };
    });

    getDemoAdminClientMock.mockReturnValue(db);
    requireAcceleratorQuestionnaireRequestRoleMock.mockResolvedValue(buildAuthResult("owner"));

    const { PUT } = await import("@/app/api/accelerator/questionnaires/[questionnaireSlug]/route");
    const response = await PUT(
      new NextRequest("http://localhost/api/accelerator/questionnaires/weekly-pulse-all-cohorts", {
        method: "PUT",
        body: JSON.stringify({
          kind: "recurring_check_in",
          deliveryMode: "portal_request",
          status: "draft",
          title: "Weekly pulse · all cohorts",
          description: "Three quick weekly questions.",
          sections: [
            {
              id: "section-1",
              title: "Weekly pulse",
              questions: [
                {
                  id: "momentum",
                  label: "What changed this week?",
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
          ],
          distribution: {},
        }),
      }),
      { params: Promise.resolve({ questionnaireSlug: "weekly-pulse-all-cohorts" }) },
    );

    expect(response.status).toBe(200);
    expect(findQuery(db.queries, "accelerator_founder_campaign_templates", "delete")).toBeTruthy();
  });
});
