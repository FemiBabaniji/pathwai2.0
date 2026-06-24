import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const requireAutomationAuthMock = vi.fn();
const requireIdempotencyKeyMock = vi.fn();
const findAutomationIdempotencyRecordMock = vi.fn();
const storeAutomationIdempotencyRecordMock = vi.fn();
const createLiveDealRoomMock = vi.fn();
const loadHospitalityTemplateForTenantMock = vi.fn();
const hydrateHospitalityRoomMock = vi.fn();

vi.mock("@/lib/automation-auth", () => ({
  requireAutomationAuth: requireAutomationAuthMock,
}));

vi.mock("@/lib/automation-idempotency", () => ({
  buildAutomationIdempotencyConflictResponse: vi.fn(() => Response.json({ ok: false }, { status: 409 })),
  buildAutomationIdempotencyReplayResponse: vi.fn(() => Response.json({ ok: true }, { status: 200 })),
  findAutomationIdempotencyRecord: findAutomationIdempotencyRecordMock,
  hashIdempotencyRequest: vi.fn(() => "request-hash"),
  requireIdempotencyKey: requireIdempotencyKeyMock,
  storeAutomationIdempotencyRecord: storeAutomationIdempotencyRecordMock,
}));

vi.mock("@/lib/live-deal-room/commands/create-room", () => ({
  createLiveDealRoom: createLiveDealRoomMock,
}));

vi.mock("@/lib/hospitality/automation-room", () => ({
  hydrateHospitalityRoom: hydrateHospitalityRoomMock,
}));

vi.mock("@/lib/hospitality/repositories/template-repository", () => ({
  loadHospitalityTemplateForTenant: loadHospitalityTemplateForTenantMock,
}));

describe("automation rooms hospitality route", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();

    requireIdempotencyKeyMock.mockReturnValue("idem-1");
    findAutomationIdempotencyRecordMock.mockResolvedValue(null);
    storeAutomationIdempotencyRecordMock.mockResolvedValue(undefined);

    requireAutomationAuthMock.mockResolvedValue({
      success: true,
      context: {
        db: { tag: "db" },
        tenantId: "tenant-1",
        automationAccountId: "auto-1",
        actingUserId: "user-1",
      },
    });

    createLiveDealRoomMock.mockResolvedValue({
      kind: "ok",
      engagement: { id: "eng-1" },
      client: { id: "client-1", name: "Meridian Labs" },
      room: {
        id: "eng-1",
        slug: "meridian-labs",
        name: "Meridian Labs",
        phase: "qualification",
        portalUrl: "http://localhost/portal/meridian-labs",
      },
    });

    loadHospitalityTemplateForTenantMock.mockResolvedValue({
      ref: "hospitality-corporate-v1",
      slug: "corporate",
      name: "Corporate Housing Template",
      version: 4,
      draft: {
        listenerConfig: [],
        automationConfig: [],
      },
    });

    hydrateHospitalityRoomMock.mockResolvedValue(undefined);
  });

  it("creates a room and hydrates it from templateRef + seedData", async () => {
    const { POST } = await import("@/app/api/automation/v1/rooms/route");

    const response = await POST(new NextRequest("http://localhost/api/automation/v1/rooms", {
      method: "POST",
      body: JSON.stringify({
        name: "Meridian Labs",
        templateRef: "hospitality-corporate-v1",
        seedData: {
          company: "Meridian Labs",
          contact_name: "Maya Patel",
          markets: ["Toronto"],
          volume: 15,
        },
        owner: {
          name: "David Chen",
          email: "david@example.com",
        },
      }),
    }));

    expect(response.status).toBe(201);
    expect(createLiveDealRoomMock).toHaveBeenCalledWith(expect.objectContaining({
      tenantId: "tenant-1",
      automationAccountId: "auto-1",
      name: "Meridian Labs",
    }));
    expect(loadHospitalityTemplateForTenantMock).toHaveBeenCalledWith({ tag: "db" }, "tenant-1", "hospitality-corporate-v1");
    expect(hydrateHospitalityRoomMock).toHaveBeenCalledWith(expect.objectContaining({
      tenantId: "tenant-1",
      engagementId: "eng-1",
      seedData: {
        company: "Meridian Labs",
        contact_name: "Maya Patel",
        markets: ["Toronto"],
        volume: 15,
      },
    }));

    await expect(response.json()).resolves.toMatchObject({
      ok: true,
      data: {
        room: expect.objectContaining({ id: "eng-1", slug: "meridian-labs" }),
        template: {
          ref: "hospitality-corporate-v1",
          slug: "corporate",
          name: "Corporate Housing Template",
          version: 4,
        },
        warning: null,
      },
    });
    expect(storeAutomationIdempotencyRecordMock).toHaveBeenCalled();
  });

  it("rejects non-object seedData", async () => {
    const { POST } = await import("@/app/api/automation/v1/rooms/route");

    const response = await POST(new NextRequest("http://localhost/api/automation/v1/rooms", {
      method: "POST",
      body: JSON.stringify({
        name: "Meridian Labs",
        templateRef: "hospitality-corporate-v1",
        seedData: ["bad"],
      }),
    }));

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toMatchObject({
      ok: false,
      error: {
        code: "VALIDATION_ERROR",
        details: {
          fields: expect.arrayContaining([
            expect.objectContaining({ path: "seedData" }),
          ]),
        },
      },
    });
    expect(createLiveDealRoomMock).not.toHaveBeenCalled();
  });
});
