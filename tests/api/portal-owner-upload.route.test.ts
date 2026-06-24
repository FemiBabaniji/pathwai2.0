import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { buildAcceleratorPublishedSnapshot } from "../unit/tenant-portfolio-index.fixtures";
import { createSupabaseMock, findQuery } from "../helpers/supabase";

const getDemoAdminClientMock = vi.fn();
const createLiveDealRoomObservationMock = vi.fn();
const processHospitalityLifecycleEventMock = vi.fn();

vi.mock("@/lib/supabase/admin", () => ({
  getDemoAdminClient: getDemoAdminClientMock,
}));

vi.mock("@/lib/live-deal-room/commands/create-observation", () => ({
  createLiveDealRoomObservation: createLiveDealRoomObservationMock,
}));

vi.mock("@/lib/hospitality/projector/process-lifecycle-event", () => ({
  processHospitalityLifecycleEvent: processHospitalityLifecycleEventMock,
}));

describe("portal owner upload route", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
  });

  it("routes owner uploads through the shared observation writeback flow", async () => {
    const supabase = createSupabaseMock((state) => {
      if (state.table === "engagements" && state.action === "select") {
        return {
          data: {
            id: "eng-1",
            tenant_id: "tenant-1",
            share_token: "secret-token",
          },
        };
      }

      if (state.table === "engagement_observation_sources" && state.action === "select") {
        return { data: { id: "source-1" } };
      }

      if (state.table === "consent_grants" && state.action === "select") {
        return { data: { id: "consent-1" } };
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
            caption: null,
            metadata: {
              portalActorType: "owner",
              fileName: "packet.pdf",
              fileSize: 5,
              mimeType: "application/pdf",
            },
            order_index: 0,
            created_at: "2026-04-27T10:00:00.000Z",
          },
        };
      }

      return { data: null };
    });
    supabase.rpc = vi.fn().mockResolvedValue({
      data: "engagement-event-1",
      error: null,
    });

    getDemoAdminClientMock.mockReturnValue(supabase);
    createLiveDealRoomObservationMock.mockResolvedValue({
      ok: true,
      observation: { id: "observation-1" },
      warning: null,
    });

    const { POST } = await import("@/app/api/portal/owner/upload/route");
    const form = new FormData();
    form.set("engagementId", "eng-1");
    form.set("token", "secret-token");
    form.set("file", new File(["hello"], "packet.pdf", { type: "application/pdf" }));

    const response = await POST(new NextRequest("http://localhost/api/portal/owner/upload", {
      method: "POST",
      body: form,
    }));

    expect(response.status).toBe(201);
    await expect(response.json()).resolves.toMatchObject({
      ok: true,
      blockId: "block-1",
      observationId: "observation-1",
    });
    expect(findQuery(supabase.queries, "engagement_blocks", "insert")).toBeTruthy();
    expect(supabase.rpc).toHaveBeenCalledWith("insert_engagement_event", expect.objectContaining({
      p_engagement_id: "eng-1",
      p_event_type: "client_file_uploaded",
      p_actor_type: "client",
    }));
    expect(processHospitalityLifecycleEventMock).toHaveBeenCalledWith(expect.objectContaining({
      engagementId: "eng-1",
      eventCode: "client_file_uploaded",
      eventScope: "customer",
      payload: expect.objectContaining({
        roomKey: "documents",
        blockId: "block-1",
        fileName: "packet.pdf",
      }),
    }));
    expect(createLiveDealRoomObservationMock).toHaveBeenCalledWith(expect.objectContaining({
      engagementId: "eng-1",
      sourceKind: "portal_upload",
      observationType: "portal_upload",
      provider: "coarray_portal",
      content: expect.objectContaining({
        filename: "packet.pdf",
        mime_type: "application/pdf",
        block_id: "block-1",
        storage_path: expect.stringContaining("engagements/eng-1/documents/"),
      }),
    }));
  });

  it("fails closed when the upload token does not match", async () => {
    const supabase = createSupabaseMock((state) => {
      if (state.table === "engagements" && state.action === "select") {
        return {
          data: {
            id: "eng-1",
            tenant_id: "tenant-1",
            share_token: "secret-token",
          },
        };
      }

      return { data: null };
    });

    getDemoAdminClientMock.mockReturnValue(supabase);

    const { POST } = await import("@/app/api/portal/owner/upload/route");
    const form = new FormData();
    form.set("engagementId", "eng-1");
    form.set("token", "wrong-token");
    form.set("file", new File(["hello"], "packet.pdf", { type: "application/pdf" }));

    const response = await POST(new NextRequest("http://localhost/api/portal/owner/upload", {
      method: "POST",
      body: form,
    }));

    expect(response.status).toBe(404);
    expect(createLiveDealRoomObservationMock).not.toHaveBeenCalled();
  });

  it("blocks legacy owner uploads for accelerator portals", async () => {
    const supabase = createSupabaseMock((state) => {
      if (state.table === "engagements" && state.action === "select") {
        return {
          data: {
            id: "eng-1",
            tenant_id: "tenant-1",
            share_token: "secret-token",
            portal_state: buildAcceleratorPublishedSnapshot({
              startupName: "Maple Pathway",
              founderName: "Priya Sharma",
            }),
          },
        };
      }

      return { data: null };
    });

    getDemoAdminClientMock.mockReturnValue(supabase);

    const { POST } = await import("@/app/api/portal/owner/upload/route");
    const form = new FormData();
    form.set("engagementId", "eng-1");
    form.set("token", "secret-token");
    form.set("file", new File(["hello"], "packet.pdf", { type: "application/pdf" }));

    const response = await POST(new NextRequest("http://localhost/api/portal/owner/upload", {
      method: "POST",
      body: form,
    }));

    expect(response.status).toBe(410);
    await expect(response.json()).resolves.toEqual({
      error: "Legacy owner portal uploads are not available for accelerator or immigration portals.",
    });
    expect(createLiveDealRoomObservationMock).not.toHaveBeenCalled();
  });

  it("falls back to legacy client-view document rooms when no client-edit room exists", async () => {
    const supabase = createSupabaseMock((state) => {
      if (state.table === "engagements" && state.action === "select") {
        return {
          data: {
            id: "eng-1",
            tenant_id: "tenant-1",
            share_token: "secret-token",
          },
        };
      }

      if (state.table === "engagement_observation_sources" && state.action === "select") {
        return { data: { id: "source-1" } };
      }

      if (state.table === "consent_grants" && state.action === "select") {
        return { data: { id: "consent-1" } };
      }

      if (state.table === "engagement_rooms" && state.action === "select") {
        return {
          data: [
            { id: "room-legacy", key: "documents", visibility: "client_view" },
          ],
        };
      }

      if (state.table === "engagement_blocks" && state.action === "select") {
        return { data: null };
      }

      if (state.table === "engagement_blocks" && state.action === "insert") {
        return {
          data: {
            id: "block-legacy",
            room_id: "room-legacy",
            block_type: "file",
            storage_path: "engagements/eng-1/documents/1714095400-packet.pdf",
            caption: null,
            metadata: {
              portalActorType: "owner",
              fileName: "packet.pdf",
              fileSize: 5,
              mimeType: "application/pdf",
            },
            order_index: 0,
            created_at: "2026-04-27T10:00:00.000Z",
          },
        };
      }

      return { data: null };
    });
    supabase.rpc = vi.fn().mockResolvedValue({
      data: "engagement-event-1",
      error: null,
    });

    getDemoAdminClientMock.mockReturnValue(supabase);
    createLiveDealRoomObservationMock.mockResolvedValue({
      ok: true,
      observation: { id: "observation-legacy" },
      warning: null,
    });

    const { POST } = await import("@/app/api/portal/owner/upload/route");
    const form = new FormData();
    form.set("engagementId", "eng-1");
    form.set("token", "secret-token");
    form.set("file", new File(["hello"], "packet.pdf", { type: "application/pdf" }));

    const response = await POST(new NextRequest("http://localhost/api/portal/owner/upload", {
      method: "POST",
      body: form,
    }));

    expect(response.status).toBe(201);
    await expect(response.json()).resolves.toMatchObject({
      ok: true,
      blockId: "block-legacy",
      observationId: "observation-legacy",
    });
  });
});
