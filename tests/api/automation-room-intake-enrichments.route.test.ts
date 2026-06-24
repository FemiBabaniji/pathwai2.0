import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const requireAutomationAuthMock = vi.fn();
const requireAutomationRoomAccessMock = vi.fn();
const requireIdempotencyKeyMock = vi.fn();
const findAutomationIdempotencyRecordMock = vi.fn();
const storeAutomationIdempotencyRecordMock = vi.fn();
const applyHospitalityIntakeEnrichmentUpdateMock = vi.fn();

vi.mock("@/lib/automation-auth", () => ({
  requireAutomationAuth: requireAutomationAuthMock,
  requireAutomationRoomAccess: requireAutomationRoomAccessMock,
}));

vi.mock("@/lib/automation-idempotency", () => ({
  buildAutomationIdempotencyConflictResponse: vi.fn(() => Response.json({ ok: false }, { status: 409 })),
  buildAutomationIdempotencyReplayResponse: vi.fn(() => Response.json({ ok: true }, { status: 200 })),
  findAutomationIdempotencyRecord: findAutomationIdempotencyRecordMock,
  hashIdempotencyRequest: vi.fn(() => "request-hash"),
  requireIdempotencyKey: requireIdempotencyKeyMock,
  storeAutomationIdempotencyRecord: storeAutomationIdempotencyRecordMock,
}));

vi.mock("@/lib/hospitality/intake-enrichments", () => ({
  applyHospitalityIntakeEnrichmentUpdate: applyHospitalityIntakeEnrichmentUpdateMock,
}));

describe("automation room intake enrichments route", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();

    requireAutomationAuthMock.mockResolvedValue({
      success: true,
      context: {
        db: { tag: "db" },
        tenantId: "tenant-1",
        actingUserId: "user-1",
      },
    });
    requireAutomationRoomAccessMock.mockResolvedValue({
      id: "eng-1",
      tenant_id: "tenant-1",
      slug: "meridian-labs",
      name: "Meridian Labs workspace",
      phase: "qualification",
    });
    requireIdempotencyKeyMock.mockReturnValue("idem-1");
    findAutomationIdempotencyRecordMock.mockResolvedValue(null);
    storeAutomationIdempotencyRecordMock.mockResolvedValue(undefined);
    applyHospitalityIntakeEnrichmentUpdateMock.mockResolvedValue({
      ok: true,
      enrichment: {
        id: "hospitality_inventory_match:inventory_lookup",
        workflowKey: "hospitality_inventory_match",
        sourceLabel: "Inventory Lookup",
        status: "completed",
        executionId: "n8n-exec-1",
        completedAt: "2026-04-19T14:30:00.000Z",
        output: {
          inventorySummary: "4 downtown Toronto units match the brief.",
        },
        error: null,
      },
    });
  });

  it("updates a room enrichment from an n8n callback payload", async () => {
    const { POST } = await import("@/app/api/automation/v1/rooms/[roomId]/intake-enrichments/route");

    const response = await POST(
      new NextRequest("http://localhost/api/automation/v1/rooms/eng-1/intake-enrichments", {
        method: "POST",
        body: JSON.stringify({
          workflowKey: "hospitality_inventory_match",
          status: "completed",
          executionId: "n8n-exec-1",
          completedAt: "2026-04-19T14:30:00.000Z",
          output: {
            inventorySummary: "4 downtown Toronto units match the brief.",
          },
        }),
      }),
      { params: Promise.resolve({ roomId: "eng-1" }) },
    );

    expect(response.status).toBe(200);
    expect(requireAutomationAuthMock).toHaveBeenCalledWith(expect.any(NextRequest), ["rooms:write"]);
    expect(requireAutomationRoomAccessMock).toHaveBeenCalledWith({ tag: "db" }, "tenant-1", "eng-1");
    expect(applyHospitalityIntakeEnrichmentUpdateMock).toHaveBeenCalledWith({
      db: { tag: "db" },
      engagementId: "eng-1",
      tenantId: "tenant-1",
      actorId: "user-1",
      enrichmentId: null,
      workflowKey: "hospitality_inventory_match",
      sourceLabel: null,
      status: "completed",
      executionId: "n8n-exec-1",
      completedAt: "2026-04-19T14:30:00.000Z",
      output: {
        inventorySummary: "4 downtown Toronto units match the brief.",
      },
      error: null,
    });
    expect(storeAutomationIdempotencyRecordMock).toHaveBeenCalledWith(
      { tag: "db" },
      expect.objectContaining({
        tenantId: "tenant-1",
        routeKey: "automation:rooms:eng-1:intake-enrichments:update",
        idempotencyKey: "idem-1",
        responseStatus: 200,
      }),
    );

    await expect(response.json()).resolves.toMatchObject({
      ok: true,
      data: {
        enrichment: expect.objectContaining({
          workflowKey: "hospitality_inventory_match",
          status: "completed",
        }),
      },
    });
  });

  it("rejects payloads that do not identify an enrichment request", async () => {
    const { POST } = await import("@/app/api/automation/v1/rooms/[roomId]/intake-enrichments/route");

    const response = await POST(
      new NextRequest("http://localhost/api/automation/v1/rooms/eng-1/intake-enrichments", {
        method: "POST",
        body: JSON.stringify({
          status: "completed",
          output: {
            inventorySummary: "unused",
          },
        }),
      }),
      { params: Promise.resolve({ roomId: "eng-1" }) },
    );

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toMatchObject({
      ok: false,
      error: {
        code: "VALIDATION_ERROR",
        details: {
          fields: expect.arrayContaining([
            expect.objectContaining({
              path: "enrichmentId",
            }),
          ]),
        },
      },
    });
    expect(applyHospitalityIntakeEnrichmentUpdateMock).not.toHaveBeenCalled();
  });

  it("maps missing enrichment requests to a 404", async () => {
    applyHospitalityIntakeEnrichmentUpdateMock.mockResolvedValue({
      ok: false,
      code: "ENRICHMENT_NOT_FOUND",
      message: "Hospitality intake enrichment request was not found",
    });

    const { POST } = await import("@/app/api/automation/v1/rooms/[roomId]/intake-enrichments/route");
    const response = await POST(
      new NextRequest("http://localhost/api/automation/v1/rooms/eng-1/intake-enrichments", {
        method: "POST",
        body: JSON.stringify({
          enrichmentId: "missing-enrichment",
          status: "completed",
          output: {
            inventorySummary: "unused",
          },
        }),
      }),
      { params: Promise.resolve({ roomId: "eng-1" }) },
    );

    expect(response.status).toBe(404);
    await expect(response.json()).resolves.toMatchObject({
      ok: false,
      error: {
        code: "ENRICHMENT_NOT_FOUND",
      },
    });
  });
});
