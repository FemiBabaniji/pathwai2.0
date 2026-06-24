import { describe, expect, it } from "vitest";
import { buildExplicitBfnAcceleratorProductConfig } from "@/lib/accelerator/productization/bfn-tenant-config";
import { buildImmigrationWorkspacePublishedDescriptor } from "@/lib/immigration/workspace/published-snapshot";
import {
  loadPublishedAcceleratorPortalRuntimeByEngagementId,
  loadPublishedFounderPortalRuntimeByEngagementId,
  loadPublishedImmigrationPortalRuntimeByEngagementId,
  listPublishedPortalEngagementIds,
  loadPublishedPortalRuntimeByEngagementId,
} from "@/lib/portal/load-published-portal-runtime";

type TableName = "portal_instances" | "lifecycle_records" | "engagements" | "tenants";

function createDb(args: {
  portalInstance?: Record<string, unknown> | null;
  portalInstances?: Array<Record<string, unknown>>;
  lifecycleRecord?: Record<string, unknown> | null;
  engagement?: Record<string, unknown> | null;
  tenant?: Record<string, unknown> | null;
}) {
  return {
    from(table: TableName) {
      const filters = new Map<string, unknown>();

      const builder = {
        select() {
          return builder;
        },
        eq(column: string, value: unknown) {
          filters.set(column, value);
          return builder;
        },
        async maybeSingle() {
          if (table === "portal_instances") {
            const engagementId = filters.get("engagement_id");
            const status = filters.get("status");
            const row = args.portalInstance;
            const matches = row
              && row.engagement_id === engagementId
              && row.status === status;

            return { data: matches ? row : null, error: null };
          }

          if (table === "lifecycle_records") {
            const recordId = filters.get("id");
            const row = args.lifecycleRecord;
            const matches = row && row.id === recordId;

            return { data: matches ? row : null, error: null };
          }

          if (table === "engagements") {
            const engagementId = filters.get("id");
            const row = args.engagement;
            const matches = row && row.id === engagementId;

            return { data: matches ? row : null, error: null };
          }

          if (table === "tenants") {
            const tenantId = filters.get("id");
            const row = args.tenant;
            const matches = row && row.id === tenantId;

            return { data: matches ? row : null, error: null };
          }

          return { data: null, error: null };
        },
        in: async (column: string, values: unknown[]) => {
          if (table !== "portal_instances") {
            return { data: [], error: null };
          }

          const status = filters.get("status");
          const rows = (args.portalInstances ?? []).filter((row) => {
            const engagementId = row[column];
            return values.includes(engagementId) && row.status === status;
          });

          return { data: rows, error: null };
        },
      };

      return builder;
    },
  };
}

describe("loadPublishedPortalRuntimeByEngagementId", () => {
  it("returns null when there is no published portal instance", async () => {
    const { data, error } = await loadPublishedPortalRuntimeByEngagementId({
      db: createDb({}) as never,
      engagementId: "eng-1",
    });

    expect(error).toBeNull();
    expect(data).toBeNull();
  });

  it("loads the published portal instance and normalizes the published snapshot", async () => {
    const { data, error } = await loadPublishedPortalRuntimeByEngagementId({
      db: createDb({
        portalInstance: {
          id: "instance-1",
          tenant_id: "tenant-1",
          engagement_id: "eng-1",
          lifecycle_record_id: "record-1",
          portal_template_version_id: "template-1",
          status: "published",
          current_version: 2,
          published_snapshot_json: {
            publishedAt: "2026-04-25T12:00:00.000Z",
            revenueRoom: {
              currentStage: "legacy_draft_stage",
            },
            publishedRevenueRoom: {
              currentStage: "proposal_ready",
            },
            publishedRevenueRoomPresentation: {
              stageOverrides: { proposal_ready: { headline: "Ready" } },
            },
          },
        },
        lifecycleRecord: {
          id: "record-1",
          tenant_id: "tenant-1",
          engagement_id: "eng-1",
          lifecycle_definition_version_id: "definition-1",
          record_type: "owner_property",
          current_stage_key: "proposal_ready",
          qualification_status: "qualified",
          readiness_status: "ready_with_inputs",
          state_json: {
            blockers: [],
            documents: [],
          },
          created_at: "2026-04-25T12:00:00.000Z",
          updated_at: "2026-04-25T12:00:00.000Z",
        },
      }) as never,
      engagementId: "eng-1",
      includeLifecycleRecord: true,
    });

    expect(error).toBeNull();
    expect(data?.portalInstance.id).toBe("instance-1");
    expect(data?.lifecycleRecord?.id).toBe("record-1");
    expect(data?.publishedSnapshot).toMatchObject({
      runtimeFamily: "hospitality",
      publishedAt: "2026-04-25T12:00:00.000Z",
      publishedRevenueRoom: {
        currentStage: "proposal_ready",
      },
      publishedRevenueRoomPresentation: {
        stageOverrides: { proposal_ready: { headline: "Ready" } },
      },
    });
  });

  it("lists published engagement ids from portal_instances only", async () => {
    const { data, error } = await listPublishedPortalEngagementIds({
      db: createDb({
        portalInstances: [
          { engagement_id: "eng-1", status: "published" },
          { engagement_id: "eng-2", status: "draft" },
          { engagement_id: "eng-3", status: "published" },
        ],
      }) as never,
      engagementIds: ["eng-1", "eng-2", "eng-3", "eng-4"],
    });

    expect(error).toBeNull();
    expect(Array.from(data).sort()).toEqual(["eng-1", "eng-3"]);
  });

  it("loads founder-family runtime only from explicit published runtime authority", async () => {
    const { data, error } = await loadPublishedFounderPortalRuntimeByEngagementId({
      db: createDb({
        engagement: {
          id: "eng-2",
          tenant_id: "tenant-bfn",
          portal_template_version_id: "template-version-2",
          published_runtime_family: "accelerator",
          published_runtime_json: {
            runtimeFamily: "accelerator",
            publishedAt: "2026-04-29T12:00:00.000Z",
            vertical: "accelerator",
            template: {
              slug: "startup_portfolio",
              versionId: "template-version-2",
              version: 2,
              productConfig: buildExplicitBfnAcceleratorProductConfig({
                brandName: "BFN Incubator UofT",
              }),
            },
            acceleratorDataPack: {
              founder: {
                name: "Avery Chen",
                role: "Founder",
                email: "avery@northwind.ai",
                bio: null,
                location: null,
                link: null,
              },
              startup: {
                name: "Northwind AI",
                oneLiner: "Applied AI for industrial maintenance",
                overview: null,
                problem: null,
                solution: null,
                market: null,
                stage: null,
                location: null,
                founded: null,
                teamSize: null,
                website: null,
                demoUrl: null,
                logoUrl: null,
              },
              pitch: {
                summary: null,
                ask: null,
                deckSummary: null,
              },
              traction: {
                summary: null,
                metrics: [],
              },
              team: {
                founders: [],
                members: [],
                advisors: [],
              },
              documents: {
                deck: null,
                resources: [],
              },
              fleet: {
                id: null,
                slug: null,
                name: null,
                cohort: null,
                program: null,
              },
              branding: {
                tenantName: "BFN Incubator UofT",
                accentColor: null,
                logoUrl: null,
              },
            },
            acceleratorPresentation: {
              title: "Northwind AI",
              sections: [],
            },
          },
        },
      }) as never,
      engagementId: "eng-2",
    });

    expect(error).toBeNull();
    expect(data?.publishedSnapshot).toMatchObject({
      runtimeFamily: "accelerator",
      vertical: "accelerator",
      template: {
        slug: "startup_portfolio",
        productConfig: {
          presetKey: "bfn_networking",
        },
      },
    });
    expect(data?.portalInstance.portalTemplateVersionId).toBe("template-version-2");
  });

  it("keeps the canonical accelerator loader on the current founder runtime contract", async () => {
    const { data, error } = await loadPublishedAcceleratorPortalRuntimeByEngagementId({
      db: createDb({
        engagement: {
          id: "eng-2",
          tenant_id: "tenant-bfn",
          portal_template_version_id: "template-version-2",
          portal_state: {
            publishedAt: "2026-04-29T12:00:00.000Z",
            vertical: "accelerator",
            template: {
              slug: "startup_portfolio",
              versionId: "template-version-2",
              version: 2,
            },
            acceleratorDataPack: {
              founder: {
                name: "Avery Chen",
                role: "Founder",
                email: "avery@northwind.ai",
                bio: null,
                location: null,
                link: null,
              },
              startup: {
                name: "Northwind AI",
                oneLiner: "Applied AI for industrial maintenance",
                overview: null,
                problem: null,
                solution: null,
                market: null,
                stage: null,
                location: null,
                founded: null,
                teamSize: null,
                website: null,
                demoUrl: null,
                logoUrl: null,
              },
              pitch: {
                summary: null,
                ask: null,
                deckSummary: null,
              },
              traction: {
                summary: null,
                metrics: [],
              },
              team: {
                founders: [],
                members: [],
                advisors: [],
              },
              documents: {
                deck: null,
                resources: [],
              },
              fleet: {
                id: null,
                slug: null,
                name: null,
                cohort: null,
                program: null,
              },
              branding: {
                tenantName: "BFN Incubator UofT",
                accentColor: null,
                logoUrl: null,
              },
            },
            acceleratorPresentation: {
              title: "Northwind AI",
              sections: [],
            },
          },
        },
        tenant: {
          id: "tenant-bfn",
          slug: "bfn-uoft",
          name: "BFN Incubator UofT",
          metadata: {
            accelerator: {
              product: buildExplicitBfnAcceleratorProductConfig({
                brandName: "BFN Incubator UofT",
              }),
            },
          },
          settings: {},
        },
      }) as never,
      engagementId: "eng-2",
    });

    expect(error).toBeNull();
    expect(data).toBeNull();
  });

  it("loads immigration workspace descriptors from explicit published runtime authority", async () => {
    const { data, error } = await loadPublishedImmigrationPortalRuntimeByEngagementId({
      db: createDb({
        engagement: {
          id: "eng-3",
          tenant_id: "tenant-imm",
          portal_template_version_id: "template-version-3",
          published_runtime_family: "immigration",
          published_runtime_json: buildImmigrationWorkspacePublishedDescriptor({
            publishedAt: "2026-04-29T12:00:00.000Z",
            claimEmail: "maya@example.com",
            portalName: "Residency Bridge",
            clientName: "Maya Singh",
            template: {
              tenantId: "tenant-imm",
              templateId: "template-3",
              versionId: "template-version-3",
              slug: "startup_portfolio",
              ref: "startup_portfolio",
              name: "Immigration Workspace",
              summary: null,
              version: 3,
              draft: {
                vertical: "accelerator",
                sections: [],
              },
            },
          }),
        },
      }) as never,
      engagementId: "eng-3",
    });

    expect(error).toBeNull();
    expect(data?.publishedSnapshot).toMatchObject({
      runtimeFamily: "immigration",
      template: {
        versionId: "template-version-3",
      },
    });
  });
});
