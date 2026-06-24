import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  getPortalServiceRoleDbMock,
  postAcceleratorPortalAssistantRouteMock,
  postImmigrationPortalAssistantRouteMock,
} = vi.hoisted(() => ({
  getPortalServiceRoleDbMock: vi.fn(),
  postAcceleratorPortalAssistantRouteMock: vi.fn(),
  postImmigrationPortalAssistantRouteMock: vi.fn(),
}));

vi.mock("@/lib/public-runtime/shared/boundary", () => ({
  getPortalServiceRoleDb: getPortalServiceRoleDbMock,
}));

vi.mock("@/lib/portal-ai/runtime/accelerator/assistant-route", () => ({
  postAcceleratorPortalAssistantRoute: postAcceleratorPortalAssistantRouteMock,
}));

vi.mock("@/lib/portal-ai/runtime/immigration/assistant-route", () => ({
  postImmigrationPortalAssistantRoute: postImmigrationPortalAssistantRouteMock,
}));

describe("public runtime assistant route adapters", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
  });

  it("routes accelerator assistant POST through the accelerator runtime adapter", async () => {
    const db = { kind: "db" };
    const response = new Response(JSON.stringify({ ok: true }));
    getPortalServiceRoleDbMock.mockReturnValue(db);
    postAcceleratorPortalAssistantRouteMock.mockResolvedValue(response);

    const { POST } = await import("@/lib/public-runtime/accelerator/assistant-repository");
    const request = new NextRequest("http://localhost/api/t/portal/sora-health/assistant?token=test");
    const params = Promise.resolve({ slug: "sora-health" });

    const result = await POST(request, { params });

    expect(postAcceleratorPortalAssistantRouteMock).toHaveBeenCalledWith({
      db,
      request,
      params,
    });
    expect(result).toBe(response);
  });

  it("routes immigration assistant POST through the immigration runtime adapter", async () => {
    const db = { kind: "db" };
    const response = new Response(JSON.stringify({ ok: true }));
    getPortalServiceRoleDbMock.mockReturnValue(db);
    postImmigrationPortalAssistantRouteMock.mockResolvedValue(response);

    const { POST } = await import("@/lib/public-runtime/immigration/assistant-repository");
    const request = new NextRequest("http://localhost/api/i/portal/priya/assistant?token=test");
    const params = Promise.resolve({ slug: "priya" });

    const result = await POST(request, { params });

    expect(postImmigrationPortalAssistantRouteMock).toHaveBeenCalledWith({
      db,
      request,
      params,
    });
    expect(result).toBe(response);
  });
});
