import { describe, expect, it } from "vitest";
import { buildAssistantRequestUrl } from "@/components/accelerator/shell/WidgetLibraryDemoChatAssistant";

describe("buildAssistantRequestUrl", () => {
  it("falls back to the widget-library demo endpoint without controller context", () => {
    expect(buildAssistantRequestUrl(null)).toBe("/api/widget-library-demo/chat");
  });

  it("uses the live portal assistant endpoint when portal controller context is present", () => {
    expect(buildAssistantRequestUrl({
      dispatchUrl: "/api/controller/dispatch",
      packetId: "packet-123",
      portalId: "portal-123",
      portalSlug: "northline-carbon-labs-3",
      tenantSlug: "bfn-uoft",
      token: "token-abc",
      invite: "invite-xyz",
    })).toBe("/api/t/portal/northline-carbon-labs-3/assistant?token=token-abc&invite=invite-xyz");
  });

  it("uses the immigration assistant endpoint for immigration portals", () => {
    expect(buildAssistantRequestUrl({
      dispatchUrl: "/api/controller/dispatch",
      packetId: "packet-123",
      portalId: "portal-123",
      portalSlug: "priya-singh-immigration-workspace",
      tenantSlug: "immigration-workspace-demo",
      runtimeFamily: "immigration",
      token: "token-abc",
      invite: "invite-xyz",
    })).toBe("/api/i/portal/priya-singh-immigration-workspace/assistant?token=token-abc&invite=invite-xyz");
  });
});
