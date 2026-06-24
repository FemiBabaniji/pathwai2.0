import { afterEach, describe, expect, it, vi } from "vitest";
import { deliverAcceleratorNotificationBlock } from "@/lib/accelerator/notifications/notification-block-delivery";

describe("notification block delivery", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("updates and publishes through the portal request route when the slug exists", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(new Response(JSON.stringify({
        request: { slug: "results-single-block-question" },
      }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ ok: true }), { status: 200 }));

    const result = await deliverAcceleratorNotificationBlock({
      sourceReference: "results_notification_block:question",
      targetPortalIds: ["portal-1"],
      tenantSlug: "bfn-uoft",
      type: "question",
    });

    expect(result).toEqual({
      route: "portal_request",
      slug: "results-single-block-question",
    });
    expect(fetchMock).toHaveBeenNthCalledWith(1, "/api/accelerator/requests/results-single-block-question", expect.objectContaining({
      body: expect.stringContaining("\"tenantSlug\":\"bfn-uoft\""),
      method: "PUT",
    }));
    expect(fetchMock).toHaveBeenNthCalledWith(2, "/api/accelerator/requests/results-single-block-question/publish", expect.objectContaining({
      method: "POST",
      body: JSON.stringify({ launchMode: "send_now", tenantSlug: "bfn-uoft" }),
    }));
  });

  it("creates then publishes when the portal request slug is missing", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(new Response(JSON.stringify({ error: "missing" }), { status: 404 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({
        request: { slug: "results-single-block-image" },
      }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ ok: true }), { status: 200 }));

    const result = await deliverAcceleratorNotificationBlock({
      route: {
        kind: "portal_request",
        requestBasePath: "/internal/requests",
      },
      targetPortalIds: ["portal-1", "portal-2"],
      type: "image",
    });

    expect(result).toEqual({
      route: "portal_request",
      slug: "results-single-block-image",
    });
    expect(fetchMock).toHaveBeenNthCalledWith(1, "/internal/requests/results-single-block-image", expect.objectContaining({
      method: "PUT",
    }));
    expect(fetchMock).toHaveBeenNthCalledWith(2, "/internal/requests", expect.objectContaining({
      method: "POST",
    }));
    expect(fetchMock).toHaveBeenNthCalledWith(3, "/internal/requests/results-single-block-image/publish", expect.objectContaining({
      method: "POST",
    }));
  });
});
