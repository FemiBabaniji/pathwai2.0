import { describe, expect, it } from "vitest";
import { hydrateHospitalityRoom } from "@/lib/hospitality/automation-room";
import { getHospitalityTemplate } from "@/lib/hospitality/templates";
import { createSupabaseMock, findQuery } from "../helpers/supabase";

function buildLoadedCorporateTemplate() {
  const template = getHospitalityTemplate("corporate");
  if (!template) {
    throw new Error("Corporate template not found");
  }

  return {
    slug: template.slug,
    ref: "hospitality-corporate-v1",
    name: template.name,
    section: template.section,
    summary: template.summary,
    fleetId: "fleet-1",
    version: 2,
    draft: {
      stages: template.stages,
      intakeFields: template.intakeFields,
      documents: template.documents,
      enrichmentSources: template.enrichmentSources,
      portfolioPreview: template.portfolioPreview,
      listenerConfig: template.listenerConfig,
      automationConfig: template.automationConfig,
    },
  };
}

describe("hospitality room hydration", () => {
  it("hydrates the engagement and provisions transcript source + consent", async () => {
    const db = createSupabaseMock((state) => {
      if (state.table === "engagements" && state.action === "select") {
        return { data: { id: "eng-1", fleet_id: "fleet-1" } };
      }

      if (state.table === "engagements" && state.action === "update") {
        return { data: {} };
      }

      if (state.table === "fleets" && state.action === "select") {
        return { data: { id: "fleet-1", slug: "corporate" } };
      }

      if (state.table === "engagement_observation_sources" && state.action === "upsert") {
        return { data: {} };
      }

      if (state.table === "consent_grants" && state.action === "select") {
        return { data: null };
      }

      if (state.table === "consent_grants" && state.action === "insert") {
        return { data: {} };
      }

      return { data: null };
    });

    const result = await hydrateHospitalityRoom({
      db: db as never,
      tenantId: "tenant-1",
      engagementId: "eng-1",
      template: buildLoadedCorporateTemplate(),
      roomName: "Meridian Labs workspace",
      currentPhase: "qualification",
      actorId: "user-1",
      actorEmail: "david@example.com",
      ownerName: "David Chen",
      seedData: {
        company: "Meridian Labs",
        markets: ["Toronto"],
        volume: 15,
      },
    });

    expect(result.shareToken).toHaveLength(48);
    expect(result.portalState.hospitalityTemplate).toMatchObject({
      ref: "hospitality-corporate-v1",
      slug: "corporate",
      branding: expect.objectContaining({
        colors: expect.objectContaining({
          accent: expect.any(String),
        }),
      }),
      seedData: {
        company: "Meridian Labs",
        markets: ["Toronto"],
        volume: 15,
      },
    });

    const engagementUpdate = findQuery(db.queries, "engagements", "update");
    expect(engagementUpdate?.values).toEqual(expect.objectContaining({
      share_token: expect.any(String),
      fleet_id: "fleet-1",
      persona: "corporate",
      portal_state: expect.objectContaining({
        revenueRoom: expect.any(Object),
        publishedRevenueRoom: expect.any(Object),
      }),
    }));

    const sourceUpsert = findQuery(db.queries, "engagement_observation_sources", "upsert");
    expect(sourceUpsert?.values).toEqual(expect.objectContaining({
      tenant_id: "tenant-1",
      engagement_id: "eng-1",
      source_kind: "meeting_transcript",
      provider: "composio",
      status: "active",
      config_json: expect.objectContaining({
        templateRef: "hospitality-corporate-v1",
      }),
    }));

    const consentInsert = findQuery(db.queries, "consent_grants", "insert");
    expect(consentInsert?.values).toEqual(expect.objectContaining({
      tenant_id: "tenant-1",
      engagement_id: "eng-1",
      source_kind: "meeting_transcript",
      status: "active",
      granted_by: "user-1",
      scope_json: expect.objectContaining({
        templateRef: "hospitality-corporate-v1",
      }),
    }));
  });

  it("preserves an existing share token when rehydrating a saved room", async () => {
    const db = createSupabaseMock((state) => {
      if (state.table === "engagements" && state.action === "select") {
        return { data: { id: "eng-2", fleet_id: "fleet-1" } };
      }

      if (state.table === "engagements" && state.action === "update") {
        return { data: {} };
      }

      if (state.table === "fleets" && state.action === "select") {
        return { data: { id: "fleet-1", slug: "corporate" } };
      }

      if (state.table === "engagement_observation_sources" && state.action === "upsert") {
        return { data: {} };
      }

      if (state.table === "consent_grants" && state.action === "select") {
        return { data: { id: "consent-1" } };
      }

      return { data: null };
    });

    const result = await hydrateHospitalityRoom({
      db: db as never,
      tenantId: "tenant-1",
      engagementId: "eng-2",
      template: buildLoadedCorporateTemplate(),
      roomName: "Aray Park workspace",
      currentPhase: "proposal",
      actorId: "user-1",
      ownerName: "David Chen",
      seedData: {
        company: "Aray Park",
      },
      accessState: {
        shareToken: "existing-share-token",
        shareTokenExpiresAt: "2026-06-01T00:00:00.000Z",
        shareTokenRevokedAt: null,
      },
    });

    expect(result.shareToken).toBe("existing-share-token");

    const engagementUpdate = findQuery(db.queries, "engagements", "update");
    expect(engagementUpdate?.values).toEqual(expect.objectContaining({
      share_token: "existing-share-token",
      share_token_expires_at: "2026-06-01T00:00:00.000Z",
      share_token_revoked_at: null,
    }));
  });
});
