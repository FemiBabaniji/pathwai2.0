import { beforeEach, describe, expect, it, vi } from "vitest";

const createLiveDealRoomMock = vi.fn();
const hydrateHospitalityRoomMock = vi.fn();
const loadHospitalityTemplateForTenantMock = vi.fn();

vi.mock("@/lib/live-deal-room/commands/create-room", () => ({
  createLiveDealRoom: createLiveDealRoomMock,
}));

vi.mock("@/lib/hospitality/automation-room", () => ({
  hydrateHospitalityRoom: hydrateHospitalityRoomMock,
}));

vi.mock("@/lib/hospitality/repositories/template-repository", () => ({
  loadHospitalityTemplateForTenant: loadHospitalityTemplateForTenantMock,
}));

describe("createHospitalityPortal", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();

    loadHospitalityTemplateForTenantMock.mockResolvedValue({
      ref: "owner",
      slug: "owner",
      name: "Owner Acquisition Template",
      section: "Ownership",
      summary: "Owner-facing management workflow",
      fleetId: "fleet-owners-1",
      version: 2,
      draft: {
        stages: [],
        intakeFields: [],
        documents: [],
        enrichmentSources: [],
        portfolioPreview: [],
        listenerConfig: [],
        automationConfig: [],
      },
    });

    createLiveDealRoomMock.mockResolvedValue({
      kind: "ok",
      engagement: {
        id: "eng-1",
      },
      room: {
        id: "eng-1",
        slug: "jane-doe-owner-workspace",
        name: "Jane Doe owner workspace",
        phase: "intake",
        portalUrl: "https://app.coarray.test/portal/jane-doe-owner-workspace",
      },
    });

    hydrateHospitalityRoomMock.mockResolvedValue({
      shareToken: "share-123",
      portalState: {},
    });
  });

  it("creates owner portals against the resolved owners fleet", async () => {
    const { createHospitalityPortal } = await import("@/lib/hospitality/create-portal");

    const result = await createHospitalityPortal({
      db: { tag: "db" } as never,
      tenantId: "tenant-1",
      actorId: "user-1",
      actorEmail: "ops@example.com",
      templateRef: "owner",
      name: "Jane Doe owner workspace",
      ownerName: "Jane Doe",
      ownerEmail: "jane@example.com",
      seedData: {
        propertyCount: 1,
      },
    });

    expect(result).toMatchObject({
      kind: "ok",
      portal: {
        id: "eng-1",
        slug: "jane-doe-owner-workspace",
        portalUrl: "https://app.coarray.test/portal/jane-doe-owner-workspace?token=share-123",
        shareToken: "share-123",
      },
    });

    expect(createLiveDealRoomMock).toHaveBeenCalledWith(expect.objectContaining({
      tenantId: "tenant-1",
      fleetId: "fleet-owners-1",
      source: "hospitality_owner_seed",
      enforceActiveEngagementLimit: false,
    }));
    expect(hydrateHospitalityRoomMock).toHaveBeenCalledWith(expect.objectContaining({
      engagementId: "eng-1",
      template: expect.objectContaining({
        fleetId: "fleet-owners-1",
      }),
    }));
  });
});
