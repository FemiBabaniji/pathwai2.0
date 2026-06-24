import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const requireWorkspaceRoleMock = vi.fn();

vi.mock("@/lib/auth/requireAuth", () => ({
  requireWorkspaceRole: requireWorkspaceRoleMock,
}));

describe("workspace settings route", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
  });

  it("returns normalized portal blueprint state and provisioning eligibility", async () => {
    requireWorkspaceRoleMock.mockResolvedValue({
      success: true,
      context: {
        user: { id: "user-1" },
        workspaceOwnerId: "user-1",
        workspaceRole: "owner",
        supabase: {
          from() {
            return {
              select() {
                return this;
              },
              eq() {
                return this;
              },
              maybeSingle: async () => ({
                data: {
                  full_name: "Owner",
                  company: "Acme",
                  portal_template: "advisory",
                  portal_brand_name: "Acme Advisory",
                  portal_accent_color: "#224488",
                  portal_blueprint: {
                    headline: "A bespoke portal for paying clients.",
                    intro: "Start with a reusable shell, then adapt per engagement.",
                    sections: ["Overview", "Milestones"],
                  },
                  billing_status: "active",
                },
                error: null,
              }),
            };
          },
        },
      },
    });

    const { GET } = await import("@/app/api/workspace/settings/route");
    const response = await GET();
    const json = await response.json();

    expect(response.status).toBe(200);
    expect(json.settings.portalTemplate).toBe("advisory");
    expect(json.settings.portalBrandName).toBe("Acme Advisory");
    expect(json.settings.portalBlueprint).toMatchObject({
      template: "advisory",
      accentColor: "#224488",
      sections: ["Overview", "Milestones"],
    });
    expect(json.settings.canProvisionCustomPortal).toBe(true);
  });

  it("persists a normalized portal blueprint on patch", async () => {
    const upsertSpy = vi.fn().mockReturnValue({
      select() {
        return {
          single: async () => ({
            data: {
              full_name: "Owner",
              portal_template: "project_delivery",
              portal_brand_name: "Client Ops Portal",
              portal_accent_color: "#102030",
              portal_blueprint: {
                template: "project_delivery",
                brandName: "Client Ops Portal",
                accentColor: "#102030",
                headline: "Delivery command center.",
                intro: "Paid clients get a project-specific portal shell.",
                sections: ["Overview", "Risks"],
              },
              billing_status: "inactive",
            },
            error: null,
          }),
        };
      },
    });

    requireWorkspaceRoleMock.mockResolvedValue({
      success: true,
      context: {
        user: { id: "user-1" },
        workspaceOwnerId: "user-1",
        workspaceRole: "owner",
        supabase: {
          from() {
            return {
              select() {
                return this;
              },
              eq() {
                return this;
              },
              maybeSingle: async () => ({
                data: { sources: {} },
                error: null,
              }),
              upsert: upsertSpy,
            };
          },
        },
      },
    });

    const { PATCH } = await import("@/app/api/workspace/settings/route");
    const response = await PATCH(new NextRequest("http://localhost/api/workspace/settings", {
      method: "PATCH",
      body: JSON.stringify({
        portalTemplate: "project_delivery",
        portalBrandName: "Client Ops Portal",
        portalAccentColor: "#102030",
        portalBlueprint: {
          headline: "Delivery command center.",
          intro: "Paid clients get a project-specific portal shell.",
          sections: ["Overview", "Risks"],
        },
      }),
    }));
    const json = await response.json();

    expect(response.status).toBe(200);
    expect(upsertSpy).toHaveBeenCalledWith(expect.objectContaining({
      user_id: "user-1",
      portal_template: "project_delivery",
      portal_brand_name: "Client Ops Portal",
      portal_accent_color: "#102030",
      portal_blueprint: expect.objectContaining({
        template: "project_delivery",
        brandName: "Client Ops Portal",
        accentColor: "#102030",
        sections: ["Overview", "Risks"],
      }),
    }), { onConflict: "user_id" });
    expect(json.settings.portalBlueprint.sections).toEqual(["Overview", "Risks"]);
  });
});
