import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createSupabaseMock, findQuery } from "../helpers/supabase";

const requireWorkspaceRoleMock = vi.fn();
const getWorkspaceAdminClientMock = vi.fn();
const resolveRequestTenantIdMock = vi.fn();

vi.mock("@/lib/auth/requireAuth", () => ({
  requireWorkspaceRole: requireWorkspaceRoleMock,
}));

vi.mock("@/lib/workspace-membership", () => ({
  getWorkspaceAdminClient: getWorkspaceAdminClientMock,
}));

vi.mock("@/lib/tenant/resolve", () => ({
  resolveRequestTenantId: resolveRequestTenantIdMock,
}));

function buildLegacyDraft() {
  return {
    stages: [
      {
        slug: "intake",
        label: "Intake",
        role: "intake",
        widgets: ["summary"],
        outputs: ["market_availability_snapshot"],
      },
    ],
    intakeFields: [
      {
        key: "company",
        label: "Company",
        kind: "text",
        required: true,
        source: "intake_form",
      },
    ],
    documents: ["market_availability_snapshot"],
    enrichmentSources: ["Internal inventory"],
    portfolioPreview: [],
    listenerConfig: [],
    automationConfig: [],
  };
}

describe("hospitality templates route", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    resolveRequestTenantIdMock.mockResolvedValue("tenant-1");
    getWorkspaceAdminClientMock.mockResolvedValue(null);
  });

  it("accepts schemaVersion 2 drafts with shell and blocksByStage", async () => {
    let storedDraft: Record<string, unknown> = buildLegacyDraft();

    const supabase = createSupabaseMock((state) => {
      if (state.table === "portal_templates" && state.action === "select") {
        return {
          data: {
            id: "tpl-1",
            draft: storedDraft,
          },
        };
      }

      if (state.table === "portal_templates" && state.action === "update") {
        storedDraft = (state.values as { draft: Record<string, unknown> }).draft;
        return {
          data: {
            id: "tpl-1",
            slug: "corporate",
            draft: storedDraft,
          },
        };
      }

      return { data: null };
    });

    requireWorkspaceRoleMock.mockResolvedValue({
      success: true,
      context: {
        workspaceOwnerId: "owner-1",
        supabase,
      },
    });

    const v2Draft = {
      ...buildLegacyDraft(),
      schemaVersion: 2,
      shell: {
        header: { type: "portal_header", locked: true },
        tabNavigation: { type: "tab_navigation", locked: true },
        footer: { type: "portal_footer", locked: true },
      },
      blocksByStage: {
        intake: [
          {
            id: "hero-1",
            type: "hero",
            props: { headline: "Welcome" },
            children: [
              {
                id: "text-1",
                type: "text",
                props: { value: "Hello world" },
              },
            ],
          },
        ],
      },
    };

    const { PATCH } = await import("@/app/api/hospitality/templates/[slug]/route");
    const response = await PATCH(new NextRequest("http://localhost/api/hospitality/templates/corporate", {
      method: "PATCH",
      body: JSON.stringify({ draft: v2Draft }),
    }), {
      params: Promise.resolve({ slug: "corporate" }),
    });

    expect(response.status).toBe(200);
    const updateQuery = findQuery(supabase.queries, "portal_templates", "update");
    const persistedDraft = (updateQuery?.values as { draft?: Record<string, unknown> } | undefined)?.draft;

    expect(persistedDraft).toMatchObject({
      schemaVersion: 2,
      shell: {
        header: { type: "portal_header", locked: true },
        tabNavigation: { type: "tab_navigation", locked: true },
        footer: { type: "portal_footer", locked: true },
      },
      blocksByStage: {
        intake: [
          {
            id: "hero-1",
            type: "hero",
            props: { headline: "Welcome" },
          },
        ],
      },
    });
  });

  it("preserves existing v2 block fields when a legacy-only draft payload is saved", async () => {
    const existingV2Draft = {
      ...buildLegacyDraft(),
      schemaVersion: 2,
      shell: {
        header: { type: "portal_header", locked: true },
        tabNavigation: { type: "tab_navigation", locked: true },
        footer: { type: "portal_footer", locked: true },
      },
      blocksByStage: {
        intake: [
          {
            id: "hero-1",
            type: "hero",
            props: { headline: "Existing hero" },
          },
        ],
      },
    };

    let storedDraft: Record<string, unknown> = existingV2Draft;

    const supabase = createSupabaseMock((state) => {
      if (state.table === "portal_templates" && state.action === "select") {
        return {
          data: {
            id: "tpl-1",
            draft: storedDraft,
          },
        };
      }

      if (state.table === "portal_templates" && state.action === "update") {
        storedDraft = (state.values as { draft: Record<string, unknown> }).draft;
        return {
          data: {
            id: "tpl-1",
            slug: "corporate",
            draft: storedDraft,
          },
        };
      }

      return { data: null };
    });

    requireWorkspaceRoleMock.mockResolvedValue({
      success: true,
      context: {
        workspaceOwnerId: "owner-1",
        supabase,
      },
    });

    const legacyOnlyDraft = {
      ...buildLegacyDraft(),
      documents: ["proposal_package"],
    };

    const { PATCH } = await import("@/app/api/hospitality/templates/[slug]/route");
    const response = await PATCH(new NextRequest("http://localhost/api/hospitality/templates/corporate", {
      method: "PATCH",
      body: JSON.stringify({ draft: legacyOnlyDraft }),
    }), {
      params: Promise.resolve({ slug: "corporate" }),
    });

    expect(response.status).toBe(200);
    const updateQuery = findQuery(supabase.queries, "portal_templates", "update");
    const persistedDraft = (updateQuery?.values as { draft?: Record<string, unknown> } | undefined)?.draft;

    expect(persistedDraft).toMatchObject({
      schemaVersion: 2,
      documents: ["proposal_package"],
      shell: existingV2Draft.shell,
      blocksByStage: existingV2Draft.blocksByStage,
    });
  });
});
