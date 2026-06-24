import { beforeEach, describe, expect, it, vi } from "vitest";
import { loadFleetWorkspaceSeedFromDb } from "@/lib/hospitality/fleet-workspace/page-data";
import { createSupabaseMock } from "../../helpers/supabase";

const { loadHospitalityTemplateForTenantMock } = vi.hoisted(() => ({
  loadHospitalityTemplateForTenantMock: vi.fn(),
}));

vi.mock("@/lib/hospitality/repositories/template-repository", () => ({
  loadHospitalityTemplateForTenant: loadHospitalityTemplateForTenantMock,
}));

describe("fleet workspace page data", () => {
  beforeEach(() => {
    loadHospitalityTemplateForTenantMock.mockReset();
    loadHospitalityTemplateForTenantMock.mockResolvedValue(null);
  });

  it("loads live owner engagements from the owners fleet binding", async () => {
    loadHospitalityTemplateForTenantMock.mockResolvedValue({
      ref: "hospitality-owner-v1",
      slug: "owner",
      name: "Owner portal",
      section: "Ownership",
      summary: "Owner lifecycle portal template",
      fleetId: "fleet-owners-1",
      version: 3,
      draft: {
        stages: [],
        intakeFields: [],
        documents: [],
        enrichmentSources: [],
        portfolioPreview: [],
        listenerConfig: [],
        automationConfig: [],
      },
      branding: null,
      bookingEmbedUrl: null,
    });

    const db = createSupabaseMock((state) => {
      if (state.table === "fleets" && state.action === "select") {
        return {
          data: {
            id: "fleet-owners-1",
            slug: "owners",
            name: "Owners",
            description: "Owner pipeline",
            status: "active",
            updated_at: "2026-04-27T12:00:00.000Z",
          },
          error: null,
        };
      }

      if (state.table === "lifecycle_definitions" && state.action === "select") {
        return { data: null, error: null };
      }

      if (state.table === "fleet_overrides" && state.action === "select") {
        return {
          data: [
            {
              tenant_id: "tenant-1",
              fleet_id: "fleet-owners-1",
              ownership_key: "field.fleet.response_sla_hours",
              value_json: 6,
              updated_by: "user-1",
              updated_at: "2026-04-27T12:00:00.000Z",
            },
            {
              tenant_id: "tenant-1",
              fleet_id: "fleet-owners-1",
              ownership_key: "field.fleet.default_owner_label",
              value_json: "Coverage team",
              updated_by: "user-1",
              updated_at: "2026-04-27T12:00:00.000Z",
            },
            {
              tenant_id: "tenant-1",
              fleet_id: "fleet-owners-1",
              ownership_key: "field.fleet.auto_advance_on_gate_met",
              value_json: false,
              updated_by: "user-1",
              updated_at: "2026-04-27T12:00:00.000Z",
            },
            {
              tenant_id: "tenant-1",
              fleet_id: "fleet-owners-1",
              ownership_key: "field.fleet.idle_threshold_days",
              value_json: 10,
              updated_by: "user-1",
              updated_at: "2026-04-27T12:00:00.000Z",
            },
          ],
          error: null,
        };
      }

      if (state.table === "engagements" && state.action === "select") {
        return {
          data: [
            {
              id: "eng-1",
              slug: "jane-doe-owner-workspace",
              name: "Jane Doe owner workspace",
              phase: "intake",
              client_id: null,
              owner_id: "user-1",
              updated_at: "2026-04-27T12:00:00.000Z",
            },
          ],
          error: null,
        };
      }

      if (state.table === "lifecycle_records" && state.action === "select") {
        return { data: [], error: null };
      }

      return { data: null, error: null };
    });

    const seed = await loadFleetWorkspaceSeedFromDb({
      db: db as never,
      tenantId: "tenant-1",
      tenantRole: "admin",
      viewerId: "user-1",
      audience: "owners",
    });

    expect(seed.fleet).toMatchObject({
      id: "fleet-owners-1",
      slug: "owners",
      name: "Owners",
    });
    expect(seed.engagements).toEqual([
      expect.objectContaining({
        id: "eng-1",
        slug: "jane-doe-owner-workspace",
        name: "Jane Doe owner workspace",
        fleetSlug: "owners",
      }),
    ]);
    expect(seed.policy).toMatchObject({
      responseSlaHours: 6,
      defaultOwnerLabel: "Coverage team",
      autoAdvanceOnGateMet: false,
      idleThresholdDays: 10,
    });
    expect(seed.portalTemplate).toMatchObject({
      ref: "hospitality-owner-v1",
      slug: "owner",
    });
    expect(loadHospitalityTemplateForTenantMock).toHaveBeenCalledWith(
      db,
      "tenant-1",
      "hospitality-owner-v1",
    );
  });
});
