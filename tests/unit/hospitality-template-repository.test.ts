import { describe, expect, it } from "vitest";
import {
  buildLoadedHospitalityTemplate,
  buildReadOnlyHospitalityTemplateRows,
  hasHospitalityTemplateUnpublishedChanges,
  loadHospitalityTemplateForTenant,
  mapHospitalityTemplateRowToListItem,
} from "@/lib/hospitality/repositories/template-repository";
import { createSupabaseMock, findQuery } from "../helpers/supabase";

describe("hospitality template repository helpers", () => {
  it("builds read-only template rows from the built-in template catalog", () => {
    const rows = buildReadOnlyHospitalityTemplateRows();

    expect(rows.length).toBeGreaterThan(0);
    expect(rows.map((row) => row.slug)).toEqual(["corporate", "owner", "immigration"]);
    expect(rows.some((row) => row.slug === "owner")).toBe(true);
    expect(rows.every((row) => row.hasUnpublishedChanges === false)).toBe(true);
  });

  it("detects unpublished changes from draft and published payloads", () => {
    expect(hasHospitalityTemplateUnpublishedChanges({ stage: "review" }, { stage: "review" })).toBe(false);
    expect(hasHospitalityTemplateUnpublishedChanges({ stage: "review" }, { stage: "proposal" })).toBe(true);
  });

  it("maps template rows to list items with normalized owner draft data", () => {
    const item = mapHospitalityTemplateRowToListItem({
      id: "template-1",
      tenant_id: "tenant-1",
      slug: "owner",
      name: "Owner Acquisition Template",
      section: "Ownership",
      summary: "Owner-facing review flow",
      is_planned: false,
      fleet_id: null,
      version: 3,
      published_at: "2026-04-24T00:00:00.000Z",
      updated_at: "2026-04-24T00:00:00.000Z",
      draft: {
        stages: [
          { slug: "inquiry", label: "Review", role: "intake", widgets: [], outputs: [] },
          { slug: "revenue_fit", label: "Proposal", role: "scoping", widgets: [], outputs: [] },
          { slug: "management_agreement", label: "Agreement", role: "decision", widgets: [], outputs: [] },
          { slug: "unit_onboarding", label: "Onboarding", role: "delivery", widgets: [], outputs: [] },
        ],
      },
      published: {
        stages: [
          { slug: "inquiry", label: "Review", role: "intake", widgets: [], outputs: [] },
        ],
      },
      branding: { colors: { accent: "#0f172a" } },
    });

    expect(item.slug).toBe("owner");
    expect(item.hasUnpublishedChanges).toBe(true);
    expect(item.draft.stages.map((stage) => stage.label)).toEqual([
      "Review",
      "Proposal",
      "Agreement",
      "Onboarding",
    ]);
    expect(item.branding).toMatchObject({ colors: { accent: "#0f172a" } });
  });

  it("builds a loaded template from built-in fallback data when no row exists", () => {
    const template = buildLoadedHospitalityTemplate({
      templateSlug: "owner",
      templateRef: "owner",
      tenantBranding: { colors: { accent: "#14532d" } },
      bookingEmbedUrl: "https://example.com/book",
    });

    expect(template).not.toBeNull();
    expect(template?.slug).toBe("owner");
    expect(template?.ref).toBe("owner");
    expect(template?.bookingEmbedUrl).toBe("https://example.com/book");
    expect(template?.branding).toMatchObject({ colors: { accent: "#14532d" } });
  });

  it("resolves the owners fleet id for built-in owner templates", async () => {
    const db = createSupabaseMock((state) => {
      if (state.table === "portal_templates" && state.action === "select") {
        return { data: null, error: null };
      }

      if (state.table === "tenants" && state.action === "select") {
        return {
          data: {
            settings: {
              portalBranding: {
                colors: {
                  accent: "#14532d",
                },
              },
            },
            owner_user_id: null,
          },
          error: null,
        };
      }

      if (state.table === "fleets" && state.action === "select") {
        return {
          data: {
            id: "fleet-owners-1",
          },
          error: null,
        };
      }

      return { data: null, error: null };
    });

    const template = await loadHospitalityTemplateForTenant(
      db as never,
      "tenant-1",
      "owner",
    );

    expect(template?.fleetId).toBe("fleet-owners-1");

    const fleetLookup = findQuery(
      db.queries,
      "fleets",
      "select",
      (query) => query.filters.some((filter) => filter.column === "slug" && filter.value === "owners"),
    );
    expect(fleetLookup).toBeTruthy();
  });

  it("prefers active template version payloads when present", () => {
    const template = buildLoadedHospitalityTemplate({
      templateSlug: "owner",
      templateRef: "owner",
      row: {
        id: "template-1",
        tenant_id: "tenant-1",
        slug: "owner",
        name: "Owner Acquisition Template",
        section: "Ownership",
        summary: "Owner-facing review flow",
        fleet_id: null,
        version: 2,
        draft: {
          stages: [{ slug: "inquiry", label: "Legacy Review", role: "intake", widgets: [], outputs: [] }],
        },
        published: {
          stages: [{ slug: "inquiry", label: "Legacy Review", role: "intake", widgets: [], outputs: [] }],
        },
        branding: { colors: { accent: "#14532d" } },
        active_draft_version_id: "version-3",
        active_published_version_id: "version-2",
      },
      versionRow: {
        id: "version-2",
        portal_template_id: "template-1",
        tenant_id: "tenant-1",
        version: 3,
        status: "published",
        template_json: {
          stages: [{ slug: "inquiry", label: "Review", role: "intake", widgets: [], outputs: [] }],
        },
        branding_json: { colors: { accent: "#166534" } },
      },
    });

    expect(template?.templateId).toBe("template-1");
    expect(template?.versionId).toBe("version-2");
    expect(template?.version).toBe(3);
    expect(template?.draft.stages[0]?.label).toBe("Review");
    expect(template?.branding).toMatchObject({ colors: { accent: "#166534" } });
  });
});
