import { NextRequest, NextResponse } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  requireAuthMock,
  provisionTenantMock,
} = vi.hoisted(() => ({
  requireAuthMock: vi.fn(),
  provisionTenantMock: vi.fn(),
}));

vi.mock("@/lib/auth/requireAuth", () => ({
  requireAuth: requireAuthMock,
}));

vi.mock("@/lib/tenant/provision", async () => {
  const actual = await vi.importActual<typeof import("@/lib/tenant/provision")>("@/lib/tenant/provision");
  return {
    ...actual,
    provisionTenant: provisionTenantMock,
  };
});

describe("community self-serve provisioning route", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();

    requireAuthMock.mockResolvedValue({
      success: true,
      context: {
        user: { id: "user-1" },
      },
    });
  });

  it("provisions a customer-managed accelerator tenant and returns the onboarding redirect", async () => {
    provisionTenantMock.mockResolvedValue({
      tenant: {
        id: "tenant-1",
        name: "PathWAI Founders Spring 2026",
        slug: "pathwai-founders-spring-2026",
      },
      domains: [
        {
          hostname: "pathwai-founders-spring-2026.coarray.com",
          is_primary: true,
        },
      ],
    });

    const { POST } = await import("@/app/api/community/provision/route");
    const response = await POST(new NextRequest("http://localhost/api/community/provision", {
      method: "POST",
      body: JSON.stringify({
        communityName: "PathWAI Founders Spring 2026",
        selectedPresetId: "accelerator",
        logoUploaded: true,
        config: {
          theme: "warm",
          textSize: "M",
          density: "compact",
          rooms: [
            {
              id: "identity",
              label: "Founder",
              type: "about",
              shared: false,
              visibility: "public",
              blocks: [
                {
                  id: "name",
                  type: "text",
                  label: "Name",
                  prompt: "Founder name",
                  required: true,
                  layout: "headline",
                  slideOrder: 0,
                },
              ],
            },
          ],
          directory: {
            visibility: "community",
            cardFields: ["name", "startup_name"],
            sortFields: ["name"],
            searchFields: ["name", "startup_name"],
            filters: {
              industry: true,
              skills: false,
              stage: true,
            },
          },
        },
      }),
    }));

    expect(response.status).toBe(201);
    await expect(response.json()).resolves.toEqual({
      redirectUrl: "http://pathwai-founders-spring-2026.lvh.me/dashboard/onboarding",
      hostname: "pathwai-founders-spring-2026.coarray.com",
      tenant: {
        id: "tenant-1",
        name: "PathWAI Founders Spring 2026",
        slug: "pathwai-founders-spring-2026",
      },
    });

    expect(provisionTenantMock).toHaveBeenCalledWith(expect.objectContaining({
      name: "PathWAI Founders Spring 2026",
      slug: "pathwai-founders-spring-2026",
      primaryHostname: "pathwai-founders-spring-2026.coarray.com",
      managementMode: "customer_managed",
      verticalPreset: "accelerator",
      ownerUserId: "user-1",
      createdBy: "user-1",
      settingsOverrides: {
        pathwai: {
          surface: "community_create",
          uiScope: "pathwai",
        },
      },
      metadataOverrides: expect.objectContaining({
        pathwai: expect.objectContaining({
          surface: "community_create",
          uiScope: "pathwai",
          selectedPresetId: "accelerator",
          logoUploaded: true,
          communitySetup: expect.objectContaining({
            theme: "warm",
            textSize: "M",
            density: "compact",
          }),
        }),
      }),
    }));
  });

  it("returns auth failures unchanged", async () => {
    requireAuthMock.mockResolvedValue({
      success: false,
      response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    });

    const { POST } = await import("@/app/api/community/provision/route");
    const response = await POST(new NextRequest("http://localhost/api/community/provision", {
      method: "POST",
      body: JSON.stringify({}),
    }));

    expect(response.status).toBe(401);
    await expect(response.json()).resolves.toEqual({ error: "Unauthorized" });
    expect(provisionTenantMock).not.toHaveBeenCalled();
  });

  it("maps duplicate slug errors to conflict responses", async () => {
    provisionTenantMock.mockRejectedValue(new Error("A tenant with that slug already exists"));

    const { POST } = await import("@/app/api/community/provision/route");
    const response = await POST(new NextRequest("http://localhost/api/community/provision", {
      method: "POST",
      body: JSON.stringify({
        communityName: "PathWAI Founders Spring 2026",
        selectedPresetId: "accelerator",
        config: {
          theme: "warm",
          textSize: "M",
          density: "compact",
          rooms: [
            {
              id: "identity",
              label: "Founder",
              type: "about",
              shared: false,
              visibility: "public",
              blocks: [
                {
                  id: "name",
                  type: "text",
                  label: "Name",
                  prompt: "Founder name",
                  required: true,
                  layout: "headline",
                  slideOrder: 0,
                },
              ],
            },
          ],
          directory: {
            visibility: "community",
            cardFields: ["name"],
            sortFields: ["name"],
            searchFields: ["name"],
            filters: {
              industry: true,
              skills: false,
              stage: true,
            },
          },
        },
      }),
    }));

    expect(response.status).toBe(409);
    await expect(response.json()).resolves.toEqual({
      error: "A tenant with that slug already exists",
    });
  });
});
