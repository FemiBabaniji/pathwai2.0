// @vitest-environment jsdom

import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FounderPortalEditingProvider } from "@/components/accelerator/shell/FounderPortalEditingContext";

const { createClientMock } = vi.hoisted(() => ({
  createClientMock: vi.fn(),
}));

vi.mock("@/lib/supabase/client", () => ({
  createClient: createClientMock,
}));

describe("FounderPortalEditingProvider runtime family routing", () => {
  beforeEach(() => {
    (globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

    createClientMock.mockReturnValue({
      auth: {
        getUser: vi.fn().mockResolvedValue({
          data: {
            user: null,
          },
        }),
        onAuthStateChange: vi.fn(() => ({
          data: {
            subscription: {
              unsubscribe: vi.fn(),
            },
          },
        })),
      },
    });
  });

  afterEach(() => {
    document.body.innerHTML = "";
    vi.clearAllMocks();
    vi.unstubAllGlobals();
  });

  it("uses the immigration profile API when the runtime family is immigration", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        session: {
          available: true,
          canEdit: true,
          reason: null,
          founderClaimed: false,
          savedToAccount: false,
          emailMatchesFounder: false,
          founderEmail: null,
          currentUserEmail: null,
          profile: null,
          discordAgentConfig: null,
          activeProposal: null,
          activeContextSubmission: null,
          requestInbox: [],
          questionnaireSubmissionLog: [],
          changeTimeline: [],
          connection: null,
          rollout: {
            tenantRolloutState: "enabled",
            featureFlags: {},
            experimentAssignments: {},
          },
        },
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(createElement(
        FounderPortalEditingProvider,
        {
          slug: "maple",
          token: "share-token-1",
          invite: null,
          runtimeFamily: "immigration",
          latestChanges: [],
        },
        createElement("div", null, "child"),
      ));
    });

    await act(async () => {
      await new Promise((resolve) => window.setTimeout(resolve, 0));
    });

    expect(fetchMock).toHaveBeenCalled();
    expect(String(fetchMock.mock.calls[0]?.[0] ?? "")).toContain("/api/i/portal/maple/profile");

    await act(async () => {
      root.unmount();
    });
  });
});
