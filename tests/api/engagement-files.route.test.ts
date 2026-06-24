import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { buildAcceleratorPortalState } from "@/lib/accelerator/projector/build-portal-state";
import { STARTUP_PORTFOLIO_TEMPLATE } from "@/lib/accelerator/templates";
import { createSupabaseMock, findQuery } from "../helpers/supabase";

const requireEngagementWorkspaceRoleMock = vi.fn();
const processHospitalityLifecycleEventMock = vi.fn();

vi.mock("@/lib/auth/requireAuth", () => ({
  requireEngagementWorkspaceRole: requireEngagementWorkspaceRoleMock,
}));

vi.mock("@/lib/hospitality/projector/process-lifecycle-event", () => ({
  processHospitalityLifecycleEvent: processHospitalityLifecycleEventMock,
}));

describe("engagement files route", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
  });

  it("writes operator uploads through lifecycle projection and room blocks", async () => {
    const supabase = createSupabaseMock((state) => {
      if (state.table === "engagements" && state.action === "select") {
        return {
          data: {
            id: "eng-1",
            tenant_id: "tenant-1",
          },
        };
      }

      if (state.table === "engagement_rooms" && state.action === "select") {
        return {
          data: [
            { id: "room-1", key: "documents", visibility: "client_edit" },
          ],
        };
      }

      if (state.table === "engagement_blocks" && state.action === "select") {
        return { data: null };
      }

      if (state.table === "engagement_blocks" && state.action === "insert") {
        return {
          data: {
            id: "block-1",
            room_id: "room-1",
            block_type: "file",
            storage_path: "engagements/eng-1/documents/1714095400-packet.pdf",
            caption: "Signed checklist",
            metadata: {
              portalActorType: "operator",
              fileName: "packet.pdf",
              fileSize: 5,
              mimeType: "application/pdf",
              actionId: "action-1",
            },
            order_index: 0,
            created_by: "user-1",
            created_at: "2026-04-25T10:00:00.000Z",
          },
        };
      }

      return { data: null };
    });
    supabase.rpc = vi.fn().mockResolvedValue({
      data: "engagement-event-1",
      error: null,
    });

    requireEngagementWorkspaceRoleMock.mockResolvedValue({
      success: true,
      context: {
        user: { id: "user-1" },
        supabase,
      },
    });

    const { POST } = await import("@/app/api/engagements/[id]/files/route");
    const form = new FormData();
    form.set("file", new File(["hello"], "packet.pdf", { type: "application/pdf" }));
    form.set("caption", "Signed checklist");
    form.set("actionId", "action-1");
    form.set("actionType", "files");
    form.set("requestDescription", "Upload the checklist");

    const response = await POST(new NextRequest("http://localhost/api/engagements/eng-1/files", {
      method: "POST",
      body: form,
    }), {
      params: Promise.resolve({ id: "eng-1" }),
    });

    expect(response.status).toBe(200);
    expect(requireEngagementWorkspaceRoleMock).toHaveBeenCalledWith("eng-1", ["owner", "editor"]);
    expect(supabase.rpc).toHaveBeenCalledWith("insert_engagement_event", expect.objectContaining({
      p_engagement_id: "eng-1",
      p_event_type: "operator_file_uploaded",
      p_actor_id: "user-1",
      p_actor_type: "user",
    }));
    expect(processHospitalityLifecycleEventMock).toHaveBeenCalledWith(expect.objectContaining({
      engagementId: "eng-1",
      tenantId: "tenant-1",
      eventCode: "operator_file_uploaded",
      eventScope: "operator",
      actorId: "user-1",
      actorType: "user",
      payload: expect.objectContaining({
        roomKey: "documents",
        blockId: "block-1",
        fileName: "packet.pdf",
      }),
    }));
    expect(findQuery(supabase.queries, "engagement_blocks", "insert")).toBeTruthy();
  });

  it("maps accelerator uploads back into the accelerator document packet", async () => {
    const acceleratorSnapshot = buildAcceleratorPortalState({
      template: {
        templateId: "template-1",
        versionId: null,
        slug: "startup_portfolio",
        ref: "startup_portfolio",
        name: "Startup Portfolio",
        summary: "Startup portfolio page for incubator and accelerator tenants.",
        fleetId: null,
        version: 1,
        draft: STARTUP_PORTFOLIO_TEMPLATE,
      },
      engagement: {
        name: "Northline Robotics",
        phase: "intake",
      },
      existingDataPack: {
        founder: {
          name: "Ada Nwosu",
          email: "ada@example.com",
          role: "Founder",
        },
        startup: {
          name: "Northline Robotics",
        },
      },
      tenantBranding: {
        tenantName: "BFN Incubator",
      },
    });

    const supabase = createSupabaseMock((state) => {
      if (state.table === "engagements" && state.action === "select") {
        return {
          data: {
            id: "eng-1",
            tenant_id: "tenant-1",
            client_id: null,
            fleet_id: null,
            name: "Northline Robotics",
            phase: "intake",
            portal_template_version_id: null,
            portal_state: acceleratorSnapshot,
          },
        };
      }

      if (state.table === "engagement_rooms" && state.action === "select") {
        return {
          data: [
            { id: "room-1", key: "documents", visibility: "client_edit" },
          ],
        };
      }

      if (state.table === "engagement_blocks" && state.action === "select") {
        return { data: null };
      }

      if (state.table === "engagement_blocks" && state.action === "insert") {
        return {
          data: {
            id: "block-1",
            room_id: "room-1",
            block_type: "file",
            storage_path: "engagements/eng-1/documents/1714095400-investor-deck.pdf",
            caption: "Latest investor deck",
            metadata: {
              portalActorType: "operator",
              fileName: "investor-deck.pdf",
              fileSize: 5,
              mimeType: "application/pdf",
            },
            order_index: 0,
            created_by: "user-1",
            created_at: "2026-04-25T10:00:00.000Z",
          },
        };
      }

      if (state.table === "engagements" && state.action === "update") {
        return {
          data: state.values,
        };
      }

      return { data: null };
    });
    supabase.rpc = vi.fn().mockResolvedValue({
      data: "engagement-event-1",
      error: null,
    });

    requireEngagementWorkspaceRoleMock.mockResolvedValue({
      success: true,
      context: {
        user: { id: "user-1" },
        supabase,
      },
    });

    const { POST } = await import("@/app/api/engagements/[id]/files/route");
    const form = new FormData();
    form.set("file", new File(["hello"], "investor-deck.pdf", { type: "application/pdf" }));
    form.set("caption", "Latest investor deck");
    form.set("actionType", "deck");

    const response = await POST(new NextRequest("http://localhost/api/engagements/eng-1/files", {
      method: "POST",
      body: form,
    }), {
      params: Promise.resolve({ id: "eng-1" }),
    });

    expect(response.status).toBe(200);
    const portalUpdate = findQuery(supabase.queries, "engagements", "update");
    expect((portalUpdate?.values as Record<string, unknown>).portal_state).toMatchObject({
      vertical: "accelerator",
      acceleratorDataPack: {
        documents: {
          deck: expect.objectContaining({
            label: "investor-deck.pdf",
            kind: "deck",
          }),
          resources: expect.arrayContaining([
            expect.objectContaining({
              label: "investor-deck.pdf",
            }),
          ]),
        },
      },
    });
    expect(processHospitalityLifecycleEventMock).not.toHaveBeenCalled();
  });
});
