import { describe, expect, it } from "vitest";
import { syncHospitalityLifecycleProjection } from "@/lib/hospitality/projector/instance-sync";
import { createSupabaseMock, findQuery } from "../helpers/supabase";

describe("hospitality lifecycle writeback", () => {
  it("appends the lifecycle event before saving the portal instance version", async () => {
    const supabase = createSupabaseMock((state) => {
      if (state.table === "engagements" && state.action === "select") {
        return {
          data: {
            fleet_id: "fleet-corporate-1",
          },
        };
      }

      if (state.table === "fleets" && state.action === "select") {
        return {
          data: {
            slug: "corporate",
          },
        };
      }

      if (state.table === "lifecycle_definitions" && state.action === "select") {
        return {
          data: {
            id: "definition-1",
            tenant_id: "tenant-1",
            fleet_id: "fleet-corporate-1",
            slug: "corporate",
            name: "Corporate Lifecycle",
            record_type: "corporate_account",
            description: null,
            is_system: false,
            active_version_id: "definition-version-1",
          },
        };
      }

      if (state.table === "lifecycle_definition_versions" && state.action === "select") {
        return {
          data: {
            id: "definition-version-1",
            lifecycle_definition_id: "definition-1",
            tenant_id: "tenant-1",
            version: 1,
            status: "published",
            definition_json: { stages: [{ key: "intro", label: "Intro" }] },
            schema_version: 1,
            published_at: "2026-04-25T12:00:00.000Z",
          },
        };
      }

      if (state.table === "lifecycle_records" && state.action === "select") {
        return {
          data: {
            id: "record-1",
            tenant_id: "tenant-1",
            engagement_id: "eng-1",
            lifecycle_definition_version_id: "definition-version-1",
            record_type: "corporate_account",
            current_stage_key: "intro",
            qualification_status: "in_review",
            readiness_status: "not_ready",
            state_json: {},
          },
        };
      }

      if (state.table === "qualification_assessments" && state.action === "select") {
        return { data: [] };
      }

      if (state.table === "lifecycle_records" && state.action === "upsert") {
        return {
          data: {
            id: "record-1",
            ...(state.values as Record<string, unknown>),
          },
        };
      }

      if (state.table === "lifecycle_events" && state.action === "insert") {
        return {
          data: {
            id: "lifecycle-event-1",
            created_at: "2026-04-25T12:01:00.000Z",
            ...(state.values as Record<string, unknown>),
          },
        };
      }

      if (state.table === "portal_instances" && state.action === "select") {
        return { data: null };
      }

      if (state.table === "portal_instances" && state.action === "insert") {
        return {
          data: {
            id: "instance-1",
            created_at: "2026-04-25T12:01:00.000Z",
            updated_at: "2026-04-25T12:01:00.000Z",
            ...(state.values as Record<string, unknown>),
          },
        };
      }

      if (state.table === "portal_instance_versions" && state.action === "insert") {
        return {
          data: {
            id: "instance-version-1",
            created_at: "2026-04-25T12:01:00.000Z",
            ...(state.values as Record<string, unknown>),
          },
        };
      }

      return { data: null };
    });

    const result = await syncHospitalityLifecycleProjection({
      db: supabase as never,
      engagementId: "eng-1",
      tenantId: "tenant-1",
      portalState: {
        hospitalityTemplate: {
          slug: "corporate",
          versionId: "template-version-1",
        },
        hospitalityDataPack: {
          currentStage: "delivery",
        },
        revenueRoom: {
          currentStage: "delivery",
          stageConfigs: {},
        },
      },
      rooms: [],
      actorId: "user-1",
      lifecycleEvent: {
        eventCode: "client_file_uploaded",
        eventScope: "customer",
        payload: { blockId: "block-1" },
        actorType: "client",
        engagementEventId: "engagement-event-1",
      },
    });

    expect(result.lifecycleEvent?.id).toBe("lifecycle-event-1");

    const recordUpsert = findQuery(supabase.queries, "lifecycle_records", "upsert");
    const lifecycleEventInsert = findQuery(supabase.queries, "lifecycle_events", "insert");
    const portalInstanceVersionInsert = findQuery(supabase.queries, "portal_instance_versions", "insert");

    expect(recordUpsert?.values).toMatchObject({
      id: "eng-1",
      engagement_id: "eng-1",
      tenant_id: "tenant-1",
    });
    expect(lifecycleEventInsert?.values).toMatchObject({
      lifecycle_record_id: "eng-1",
      event_code: "client_file_uploaded",
      transition_from_stage: "intro",
      engagement_event_id: "engagement-event-1",
    });
    expect((lifecycleEventInsert?.values as Record<string, unknown>).transition_to_stage).toBe(
      (recordUpsert?.values as Record<string, unknown>).current_stage_key,
    );
    expect(portalInstanceVersionInsert?.values).toMatchObject({
      portal_instance_id: "instance-1",
      projected_from_lifecycle_event_id: "lifecycle-event-1",
      created_by: "user-1",
    });
  });

  it("projects persisted document groups into public portal packages", async () => {
    const supabase = createSupabaseMock((state) => {
      if (state.table === "engagements" && state.action === "select") {
        return {
          data: {
            fleet_id: "fleet-owners-1",
          },
        };
      }

      if (state.table === "fleets" && state.action === "select") {
        return {
          data: {
            slug: "owners",
          },
        };
      }

      if (state.table === "lifecycle_definitions" && state.action === "select") {
        return {
          data: {
            id: "definition-1",
            tenant_id: "tenant-1",
            fleet_id: "fleet-owners-1",
            slug: "owner",
            name: "Owner Lifecycle",
            record_type: "owner_property",
            description: null,
            is_system: false,
            active_version_id: "definition-version-1",
          },
        };
      }

      if (state.table === "lifecycle_definition_versions" && state.action === "select") {
        return {
          data: {
            id: "definition-version-1",
            lifecycle_definition_id: "definition-1",
            tenant_id: "tenant-1",
            version: 1,
            status: "published",
            definition_json: { stages: [{ key: "revenue_fit", label: "Revenue fit" }] },
            schema_version: 1,
            published_at: "2026-04-25T12:00:00.000Z",
          },
        };
      }

      if (state.table === "lifecycle_records" && state.action === "select") {
        return {
          data: {
            id: "record-1",
            tenant_id: "tenant-1",
            engagement_id: "eng-1",
            lifecycle_definition_version_id: "definition-version-1",
            record_type: "owner_property",
            current_stage_key: "revenue_fit",
            qualification_status: "qualified",
            readiness_status: "ready_with_inputs",
            state_json: {},
          },
        };
      }

      if (state.table === "qualification_assessments" && state.action === "select") {
        return { data: [] };
      }

      if (state.table === "lifecycle_records" && state.action === "upsert") {
        return {
          data: {
            id: "record-1",
            ...(state.values as Record<string, unknown>),
          },
        };
      }

      if (state.table === "portal_instances" && state.action === "select") {
        return { data: null };
      }

      if (state.table === "portal_instances" && state.action === "insert") {
        return {
          data: {
            id: "instance-1",
            created_at: "2026-04-25T12:01:00.000Z",
            updated_at: "2026-04-25T12:01:00.000Z",
            ...(state.values as Record<string, unknown>),
          },
        };
      }

      if (state.table === "portal_instance_versions" && state.action === "insert") {
        return {
          data: {
            id: "instance-version-1",
            created_at: "2026-04-25T12:01:00.000Z",
            ...(state.values as Record<string, unknown>),
          },
        };
      }

      return { data: null };
    });

    const result = await syncHospitalityLifecycleProjection({
      db: supabase as never,
      engagementId: "eng-1",
      tenantId: "tenant-1",
      portalState: {
        hospitalityTemplate: {
          slug: "owner",
          versionId: "template-version-1",
        },
        hospitalityDataPack: {
          currentStage: "recommendation",
        },
        hospitalityLifecycle: {
          recordState: {
            documentGroups: [
              {
                id: "pkg-1",
                label: "Proposal package",
                stageLabel: "Revenue fit",
                documentIds: ["file:block-1"],
              },
            ],
          },
        },
        revenueRoom: {
          currentStage: "recommendation",
          stageConfigs: {},
        },
      },
      rooms: [
        {
          id: "room-1",
          key: "deliverables",
          label: "Deliverables",
          visibility: "client_view",
          blocks: [
            {
              id: "block-1",
              blockType: "file",
              caption: "Owner brief",
              metadata: {
                fileName: "owner-brief.pdf",
                mimeType: "application/pdf",
              },
              createdAt: "2026-04-25T12:04:00.000Z",
            },
          ],
        },
      ],
    });

    expect((result.portalState.hospitalityLifecycle as Record<string, unknown>).portalPackages).toEqual([
      {
        id: "pkg-1",
        label: "Proposal package",
        stageLabel: "Revenue fit",
        purpose: "The main package customers review when deciding whether to move forward with the current engagement.",
        documents: [
          expect.objectContaining({
            id: "file:block-1",
            title: "owner-brief.pdf",
            formatLabel: "PDF",
            statusLabel: "Attached",
            sourceLabel: "Deliverables",
          }),
        ],
      },
    ]);
  });

  it("drops public portal packages when groups do not resolve to live file blocks", async () => {
    const supabase = createSupabaseMock((state) => {
      if (state.table === "engagements" && state.action === "select") {
        return {
          data: {
            fleet_id: "fleet-owners-1",
          },
        };
      }

      if (state.table === "fleets" && state.action === "select") {
        return {
          data: {
            slug: "owners",
          },
        };
      }

      if (state.table === "lifecycle_definitions" && state.action === "select") {
        return {
          data: {
            id: "definition-1",
            tenant_id: "tenant-1",
            fleet_id: "fleet-owners-1",
            slug: "owner",
            name: "Owner Lifecycle",
            record_type: "owner_property",
            description: null,
            is_system: false,
            active_version_id: "definition-version-1",
          },
        };
      }

      if (state.table === "lifecycle_definition_versions" && state.action === "select") {
        return {
          data: {
            id: "definition-version-1",
            lifecycle_definition_id: "definition-1",
            tenant_id: "tenant-1",
            version: 1,
            status: "published",
            definition_json: { stages: [{ key: "revenue_fit", label: "Revenue fit" }] },
            schema_version: 1,
            published_at: "2026-04-25T12:00:00.000Z",
          },
        };
      }

      if (state.table === "lifecycle_records" && state.action === "select") {
        return {
          data: {
            id: "record-1",
            tenant_id: "tenant-1",
            engagement_id: "eng-1",
            lifecycle_definition_version_id: "definition-version-1",
            record_type: "owner_property",
            current_stage_key: "revenue_fit",
            qualification_status: "qualified",
            readiness_status: "ready_with_inputs",
            state_json: {},
          },
        };
      }

      if (state.table === "qualification_assessments" && state.action === "select") {
        return { data: [] };
      }

      if (state.table === "lifecycle_records" && state.action === "upsert") {
        return {
          data: {
            id: "record-1",
            ...(state.values as Record<string, unknown>),
          },
        };
      }

      if (state.table === "portal_instances" && state.action === "select") {
        return { data: null };
      }

      if (state.table === "portal_instances" && state.action === "insert") {
        return {
          data: {
            id: "instance-1",
            created_at: "2026-04-25T12:01:00.000Z",
            updated_at: "2026-04-25T12:01:00.000Z",
            ...(state.values as Record<string, unknown>),
          },
        };
      }

      if (state.table === "portal_instance_versions" && state.action === "insert") {
        return {
          data: {
            id: "instance-version-1",
            created_at: "2026-04-25T12:01:00.000Z",
            ...(state.values as Record<string, unknown>),
          },
        };
      }

      return { data: null };
    });

    const result = await syncHospitalityLifecycleProjection({
      db: supabase as never,
      engagementId: "eng-1",
      tenantId: "tenant-1",
      portalState: {
        hospitalityTemplate: {
          slug: "owner",
          versionId: "template-version-1",
        },
        hospitalityDataPack: {
          currentStage: "recommendation",
        },
        hospitalityLifecycle: {
          recordState: {
            documentGroups: [
              {
                id: "pkg-1",
                label: "Proposal package",
                stageLabel: "Revenue fit",
                documentIds: ["draft:run-1", "file:missing-block"],
              },
            ],
          },
          portalPackages: [
            {
              id: "stale-pkg",
              label: "Stale package",
              stageLabel: "Revenue fit",
              purpose: "Should be removed when no live files resolve.",
              documents: [
                {
                  id: "draft:stale",
                  title: "Stale seeded file",
                  sourceKind: "file",
                  formatLabel: "PDF",
                  statusLabel: "seeded",
                },
              ],
            },
          ],
        },
        revenueRoom: {
          currentStage: "recommendation",
          stageConfigs: {},
        },
      },
      rooms: [],
    });

    expect((result.portalState.hospitalityLifecycle as Record<string, unknown>).portalPackages).toBeUndefined();
  });

  it("resolves the cleaner lifecycle from the engagement fleet", async () => {
    const supabase = createSupabaseMock((state) => {
      if (state.table === "engagements" && state.action === "select") {
        return {
          data: {
            fleet_id: "fleet-cleaners-1",
          },
        };
      }

      if (state.table === "fleets" && state.action === "select") {
        return {
          data: {
            slug: "cleaners",
          },
        };
      }

      if (state.table === "lifecycle_definitions" && state.action === "select") {
        return {
          data: {
            id: "definition-cleaner-1",
            tenant_id: "tenant-1",
            fleet_id: "fleet-cleaners-1",
            slug: "cleaner",
            name: "Cleaner Lifecycle",
            record_type: "cleaner_assignment",
            description: null,
            is_system: false,
            active_version_id: "definition-version-cleaner-1",
          },
        };
      }

      if (state.table === "lifecycle_definition_versions" && state.action === "select") {
        return {
          data: {
            id: "definition-version-cleaner-1",
            lifecycle_definition_id: "definition-cleaner-1",
            tenant_id: "tenant-1",
            version: 1,
            status: "published",
            definition_json: { stages: [{ key: "assigned", label: "Assigned" }] },
            schema_version: 1,
            published_at: "2026-04-25T12:00:00.000Z",
          },
        };
      }

      if (state.table === "lifecycle_records" && state.action === "select") {
        return {
          data: null,
        };
      }

      if (state.table === "qualification_assessments" && state.action === "select") {
        return { data: [] };
      }

      if (state.table === "lifecycle_records" && state.action === "upsert") {
        return {
          data: {
            id: "record-cleaner-1",
            ...(state.values as Record<string, unknown>),
          },
        };
      }

      if (state.table === "portal_instances" && state.action === "select") {
        return { data: null };
      }

      if (state.table === "portal_instances" && state.action === "insert") {
        return {
          data: {
            id: "instance-cleaner-1",
            created_at: "2026-04-25T12:01:00.000Z",
            updated_at: "2026-04-25T12:01:00.000Z",
            ...(state.values as Record<string, unknown>),
          },
        };
      }

      if (state.table === "portal_instance_versions" && state.action === "insert") {
        return {
          data: {
            id: "instance-version-cleaner-1",
            created_at: "2026-04-25T12:01:00.000Z",
            ...(state.values as Record<string, unknown>),
          },
        };
      }

      return { data: null };
    });

    await syncHospitalityLifecycleProjection({
      db: supabase as never,
      engagementId: "eng-cleaner-1",
      tenantId: "tenant-1",
      portalState: {
        hospitalityTemplate: {
          slug: "cleaner",
          versionId: "template-version-cleaner-1",
        },
        hospitalityDataPack: {
          currentStage: "recommendation",
        },
        revenueRoom: {
          currentStage: "recommendation",
          stageConfigs: {},
        },
      },
      rooms: [],
    });

    const recordUpsert = findQuery(supabase.queries, "lifecycle_records", "upsert");

    expect(recordUpsert?.values).toMatchObject({
      engagement_id: "eng-cleaner-1",
      record_type: "cleaner_assignment",
      current_stage_key: "assigned",
    });
  });

  it("uses fleet-configured stage order as the next-stage authority for hospitality owner portals", async () => {
    const supabase = createSupabaseMock((state) => {
      if (state.table === "engagements" && state.action === "select") {
        return {
          data: {
            fleet_id: "fleet-owners-1",
          },
        };
      }

      if (state.table === "fleets" && state.action === "select") {
        return {
          data: {
            slug: "owners",
          },
        };
      }

      if (state.table === "fleet_overrides" && state.action === "select") {
        return {
          data: [
            {
              tenant_id: "tenant-1",
              fleet_id: "fleet-owners-1",
              ownership_key: "field.fleet.stage_order",
              value_json: [
                "inquiry",
                "management_agreement",
                "revenue_fit",
                "unit_onboarding",
                "active_management",
              ],
            },
          ],
        };
      }

      if (state.table === "lifecycle_definitions" && state.action === "select") {
        return {
          data: {
            id: "definition-1",
            tenant_id: "tenant-1",
            fleet_id: "fleet-owners-1",
            slug: "owner",
            name: "Owner Lifecycle",
            record_type: "owner_property",
            description: null,
            is_system: false,
            active_version_id: "definition-version-1",
          },
        };
      }

      if (state.table === "lifecycle_definition_versions" && state.action === "select") {
        return {
          data: {
            id: "definition-version-1",
            lifecycle_definition_id: "definition-1",
            tenant_id: "tenant-1",
            version: 1,
            status: "published",
            definition_json: { stages: [{ key: "inquiry", label: "Inquiry" }] },
            schema_version: 1,
            published_at: "2026-04-25T12:00:00.000Z",
          },
        };
      }

      if (state.table === "lifecycle_records" && state.action === "select") {
        return {
          data: {
            id: "record-1",
            tenant_id: "tenant-1",
            engagement_id: "eng-1",
            lifecycle_definition_version_id: "definition-version-1",
            record_type: "owner_property",
            current_stage_key: "inquiry",
            qualification_status: "in_review",
            readiness_status: "not_ready",
            state_json: {},
          },
        };
      }

      if (state.table === "qualification_assessments" && state.action === "select") {
        return { data: [] };
      }

      if (state.table === "lifecycle_records" && state.action === "upsert") {
        return {
          data: {
            id: "record-1",
            ...(state.values as Record<string, unknown>),
          },
        };
      }

      if (state.table === "portal_instances" && state.action === "select") {
        return { data: null };
      }

      if (state.table === "portal_instances" && state.action === "insert") {
        return {
          data: {
            id: "instance-1",
            created_at: "2026-04-25T12:01:00.000Z",
            updated_at: "2026-04-25T12:01:00.000Z",
            ...(state.values as Record<string, unknown>),
          },
        };
      }

      if (state.table === "portal_instance_versions" && state.action === "insert") {
        return {
          data: {
            id: "instance-version-1",
            created_at: "2026-04-25T12:01:00.000Z",
            ...(state.values as Record<string, unknown>),
          },
        };
      }

      return { data: null };
    });

    const result = await syncHospitalityLifecycleProjection({
      db: supabase as never,
      engagementId: "eng-1",
      tenantId: "tenant-1",
      portalState: {
        hospitalityTemplate: {
          slug: "owner",
          versionId: "template-version-1",
        },
        hospitalityLifecycle: {
          currentPublicStageId: "inquiry",
          currentRenderBucket: "discovery",
          definition: {
            key: "owner",
            label: "Owner lifecycle",
            publicStages: [
              {
                id: "revenue_fit",
                label: "Revenue fit",
                renderBucket: "recommendation",
              },
            ],
          },
        },
        hospitalityDataPack: {
          currentStage: "recommendation",
        },
        revenueRoom: {
          currentStage: "recommendation",
          stageConfigs: {},
        },
      },
      rooms: [],
    });

    const recordUpsert = findQuery(supabase.queries, "lifecycle_records", "upsert");

    expect(recordUpsert?.values).toMatchObject({
      engagement_id: "eng-1",
      current_stage_key: "inquiry",
    });
    expect(result.portalState.hospitalityLifecycle).toMatchObject({
      currentPublicStageId: "inquiry",
      currentRenderBucket: "discovery",
      controllerDecision: expect.objectContaining({
        stageKey: "inquiry",
        nextStageKey: "management_agreement",
        nextStageLabel: "Management agreement",
      }),
    });
  });

  it("auto-advances the hospitality stage when controller gates pass and fleet policy enables auto-advance", async () => {
    const supabase = createSupabaseMock((state) => {
      if (state.table === "engagements" && state.action === "select") {
        return {
          data: {
            fleet_id: "fleet-owners-1",
          },
        };
      }

      if (state.table === "fleets" && state.action === "select") {
        return {
          data: {
            slug: "owners",
          },
        };
      }

      if (state.table === "fleet_overrides" && state.action === "select") {
        return {
          data: [
            {
              tenant_id: "tenant-1",
              fleet_id: "fleet-owners-1",
              ownership_key: "field.fleet.stage_order",
              value_json: [
                "inquiry",
                "management_agreement",
                "revenue_fit",
                "unit_onboarding",
                "active_management",
              ],
            },
            {
              tenant_id: "tenant-1",
              fleet_id: "fleet-owners-1",
              ownership_key: "field.fleet.auto_advance_on_gate_met",
              value_json: true,
            },
            {
              tenant_id: "tenant-1",
              fleet_id: "fleet-owners-1",
              ownership_key: "field.fleet.gate_requirements",
              value_json: {
                inquiry: {
                  gates: [
                    {
                      id: "profile_complete",
                      required: true,
                      condition: {
                        operator: "min_count",
                        value: 2,
                      },
                    },
                  ],
                },
              },
            },
          ],
        };
      }

      if (state.table === "lifecycle_definitions" && state.action === "select") {
        return {
          data: {
            id: "definition-1",
            tenant_id: "tenant-1",
            fleet_id: "fleet-owners-1",
            slug: "owner",
            name: "Owner Lifecycle",
            record_type: "owner_property",
            description: null,
            is_system: false,
            active_version_id: "definition-version-1",
          },
        };
      }

      if (state.table === "lifecycle_definition_versions" && state.action === "select") {
        return {
          data: {
            id: "definition-version-1",
            lifecycle_definition_id: "definition-1",
            tenant_id: "tenant-1",
            version: 1,
            status: "published",
            definition_json: { stages: [{ key: "inquiry", label: "Inquiry" }] },
            schema_version: 1,
            published_at: "2026-04-25T12:00:00.000Z",
          },
        };
      }

      if (state.table === "lifecycle_records" && state.action === "select") {
        return {
          data: {
            id: "record-1",
            tenant_id: "tenant-1",
            engagement_id: "eng-1",
            lifecycle_definition_version_id: "definition-version-1",
            record_type: "owner_property",
            current_stage_key: "inquiry",
            qualification_status: "in_review",
            readiness_status: "not_ready",
            state_json: {},
          },
        };
      }

      if (state.table === "qualification_assessments" && state.action === "select") {
        return { data: [] };
      }

      if (state.table === "lifecycle_records" && state.action === "upsert") {
        return {
          data: {
            id: "record-1",
            ...(state.values as Record<string, unknown>),
          },
        };
      }

      if (state.table === "lifecycle_events" && state.action === "insert") {
        return {
          data: {
            id: `lifecycle-event-${Math.random()}`,
            created_at: "2026-04-25T12:01:00.000Z",
            ...(state.values as Record<string, unknown>),
          },
        };
      }

      if (state.table === "portal_instances" && state.action === "select") {
        return { data: null };
      }

      if (state.table === "portal_instances" && state.action === "insert") {
        return {
          data: {
            id: "instance-1",
            created_at: "2026-04-25T12:01:00.000Z",
            updated_at: "2026-04-25T12:01:00.000Z",
            ...(state.values as Record<string, unknown>),
          },
        };
      }

      if (state.table === "portal_instance_versions" && state.action === "insert") {
        return {
          data: {
            id: "instance-version-1",
            created_at: "2026-04-25T12:01:00.000Z",
            ...(state.values as Record<string, unknown>),
          },
        };
      }

      return { data: null };
    });

    const result = await syncHospitalityLifecycleProjection({
      db: supabase as never,
      engagementId: "eng-1",
      tenantId: "tenant-1",
      portalState: {
        hospitalityTemplate: {
          slug: "owner",
          versionId: "template-version-1",
          seedData: {
            owner_name: "Fife Owner",
            property_address: "21 King St W, Toronto",
            target_yield: "$5,500/mo",
          },
        },
        hospitalityLifecycle: {
          currentPublicStageId: "inquiry",
          currentRenderBucket: "discovery",
        },
        hospitalityDataPack: {
          currentStage: "discovery",
        },
        revenueRoom: {
          currentStage: "discovery",
          stageConfigs: {},
        },
      },
      rooms: [],
      actorId: "user-1",
      lifecycleEvent: {
        eventCode: "client_context_submitted",
        eventScope: "customer",
        payload: {
          contextType: "owner_profile",
        },
        actorType: "client",
        engagementEventId: "engagement-event-1",
      },
    });

    const lifecycleRecordUpserts = supabase.queries.filter((query) => (
      query.table === "lifecycle_records" && query.action === "upsert"
    ));
    const lifecycleEventInserts = supabase.queries.filter((query) => (
      query.table === "lifecycle_events" && query.action === "insert"
    ));

    expect(lifecycleRecordUpserts).toHaveLength(2);
    expect((lifecycleRecordUpserts[0]?.values as Record<string, unknown>).current_stage_key).toBe("inquiry");
    expect((lifecycleRecordUpserts[1]?.values as Record<string, unknown>).current_stage_key).toBe("management_agreement");
    expect(lifecycleEventInserts).toHaveLength(2);
    expect((lifecycleEventInserts[0]?.values as Record<string, unknown>).event_code).toBe("client_context_submitted");
    expect((lifecycleEventInserts[0]?.values as Record<string, unknown>).transition_to_stage).toBe("inquiry");
    expect((lifecycleEventInserts[1]?.values as Record<string, unknown>).event_code).toBe("controller_stage_advanced");
    expect((lifecycleEventInserts[1]?.values as Record<string, unknown>).transition_from_stage).toBe("inquiry");
    expect((lifecycleEventInserts[1]?.values as Record<string, unknown>).transition_to_stage).toBe("management_agreement");
    expect(result.portalState.hospitalityLifecycle).toMatchObject({
      currentPublicStageId: "management_agreement",
      currentRenderBucket: "decision",
      controllerDecision: expect.objectContaining({
        stageKey: "management_agreement",
      }),
    });
    expect(result.lifecycleEvent?.eventCode).toBe("controller_stage_advanced");
  });

  it("rejects lifecycle projection when the engagement has no fleet binding", async () => {
    const supabase = createSupabaseMock((state) => {
      if (state.table === "engagements" && state.action === "select") {
        return {
          data: {
            fleet_id: null,
          },
        };
      }

      return { data: null };
    });

    await expect(syncHospitalityLifecycleProjection({
      db: supabase as never,
      engagementId: "eng-missing-fleet",
      tenantId: "tenant-1",
      portalState: {
        hospitalityTemplate: {
          slug: "owner",
          versionId: "template-version-1",
        },
        hospitalityDataPack: {
          currentStage: "discovery",
        },
        revenueRoom: {
          currentStage: "discovery",
          stageConfigs: {},
        },
      },
      rooms: [],
    })).rejects.toThrow("requires engagement eng-missing-fleet to have a fleet_id");
  });

  it("keeps the immigration lifecycle on the fleet-bound legacy definition lane", async () => {
    const supabase = createSupabaseMock((state) => {
      if (state.table === "engagements" && state.action === "select") {
        return {
          data: {
            fleet_id: "fleet-immigration-1",
          },
        };
      }

      if (state.table === "fleets" && state.action === "select") {
        return {
          data: {
            slug: "immigration-cases",
          },
        };
      }

      if (state.table === "lifecycle_definitions" && state.action === "select") {
        return {
          data: {
            id: "definition-immigration-1",
            tenant_id: "tenant-global-bridge",
            fleet_id: "fleet-immigration-1",
            slug: "immigration",
            name: "Immigration Lifecycle",
            record_type: "immigration_case",
            description: null,
            is_system: false,
            active_version_id: "definition-version-immigration-1",
          },
        };
      }

      if (state.table === "lifecycle_definition_versions" && state.action === "select") {
        return {
          data: {
            id: "definition-version-immigration-1",
            lifecycle_definition_id: "definition-immigration-1",
            tenant_id: "tenant-global-bridge",
            version: 1,
            status: "published",
            definition_json: { stages: [{ key: "assessment", label: "Assessment" }] },
            schema_version: 1,
            published_at: "2026-04-25T12:00:00.000Z",
          },
        };
      }

      if (state.table === "lifecycle_records" && state.action === "select") {
        return {
          data: null,
        };
      }

      if (state.table === "qualification_assessments" && state.action === "select") {
        return { data: [] };
      }

      if (state.table === "lifecycle_records" && state.action === "upsert") {
        return {
          data: {
            id: "record-immigration-1",
            ...(state.values as Record<string, unknown>),
          },
        };
      }

      return { data: null };
    });

    await syncHospitalityLifecycleProjection({
      db: supabase as never,
      engagementId: "eng-immigration-1",
      tenantId: "tenant-global-bridge",
      portalState: {
        hospitalityTemplate: {
          slug: "immigration",
        },
        hospitalityDataPack: {
          currentStage: "discovery",
        },
        revenueRoom: {
          currentStage: "discovery",
          stageConfigs: {},
        },
      },
      rooms: [],
    });

    const recordUpsert = findQuery(supabase.queries, "lifecycle_records", "upsert");

    expect(recordUpsert?.values).toMatchObject({
      engagement_id: "eng-immigration-1",
      record_type: "immigration_case",
      current_stage_key: "under_review",
    });
  });
});
