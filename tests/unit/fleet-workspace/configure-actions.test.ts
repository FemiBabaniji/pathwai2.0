// @vitest-environment jsdom

import { act } from "react";
import { createElement } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/hooks/useBreakpoint", () => ({
  useBreakpoint: () => "lg",
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    refresh: vi.fn(),
  }),
}));

import { FleetConfigureLifecycle } from "@/components/dashboard/fleet-workspace/FleetConfigureLifecycle";
import { normalizeFleetConfigureDraft } from "@/lib/hospitality/fleet-workspace/configure-lifecycle";
import {
  buildFleetAuditEvent,
  buildFleetConfigureLifecycleSeed,
  buildFleetSurfacePolicy,
} from "./fixtures";

describe("fleet configure lifecycle actions", () => {
  beforeEach(() => {
    (globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    sessionStorage.clear();
  });

  afterEach(() => {
    document.body.innerHTML = "";
    vi.restoreAllMocks();
    sessionStorage.clear();
  });

  it("posts the fleet surface policy through the audited save-session route", async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);

      if (url === "/api/engagements/eng-owner-1/rooms") {
        return {
          ok: true,
          json: async () => ({ rooms: [] }),
        };
      }

      if (url === "/api/engagements/eng-owner-1/references") {
        return {
          ok: true,
          json: async () => ({ references: [] }),
        };
      }

      if (url === "/api/engagements/eng-owner-1/document-runs?limit=10") {
        return {
          ok: true,
          json: async () => ({ runs: [] }),
        };
      }

      if (url === "/api/engagements/eng-owner-1/whatsapp-listener") {
        return {
          ok: true,
          json: async () => ({ listener: null, workspaceChannel: null, recentMessages: [] }),
        };
      }

      if (url === "/api/records/record-owner-1/document-groups") {
        return {
          ok: true,
          json: async () => ({ record: { stateJson: { documentGroups: [] } }, groups: [] }),
        };
      }

      if (url === "/api/fleet-config") {
        return {
          ok: true,
          json: async () => ({ result: { sessionId: "session-1" } }),
        };
      }

      if (url === "/api/fleet-config?fleetId=fleet-owners") {
        return {
          ok: true,
          json: async () => ({
            overrides: {
              "field.fleet.stage_labels": {
                inquiry: "Warm intake",
              },
            },
            audit: [
              buildFleetAuditEvent({
                diffs: [
                  {
                    ownershipKey: "field.fleet.stage_labels",
                    before: null,
                    after: {
                      inquiry: "Warm intake",
                    },
                    clear: false,
                  },
                ],
              }),
            ],
          }),
        };
      }

      throw new Error(`Unexpected fetch: ${url}`);
    });

    vi.stubGlobal("fetch", fetchMock);

    const initialSeed = buildFleetConfigureLifecycleSeed({
      initialPolicy: buildFleetSurfacePolicy(),
    });
    const restoredDraft = normalizeFleetConfigureDraft({
      seed: initialSeed.workspace,
      policy: buildFleetSurfacePolicy({
        stageLabels: {
          inquiry: "Warm intake",
        },
      }),
    });
    sessionStorage.setItem(
      "fleet-configure-draft:fleet-owners",
      JSON.stringify(restoredDraft),
    );

    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(createElement(FleetConfigureLifecycle, {
        initialSeed,
      }));
    });

    const saveButton = Array.from(container.querySelectorAll("button")).find((button) => (
      button.textContent?.includes("Save changes")
    )) as HTMLButtonElement | undefined;
    expect(saveButton).toBeDefined();
    expect(saveButton?.disabled).toBe(false);

    await act(async () => {
      saveButton?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });

    const fetchCalls = fetchMock.mock.calls as unknown as Array<[string, { method?: string; body?: string } | undefined]>;
    const saveCall = fetchCalls.find(([url, options]) => (
      url === "/api/fleet-config" && options?.method === "POST"
    ));
    const refreshCall = fetchCalls.find(([url, options]) => (
      url === "/api/fleet-config?fleetId=fleet-owners" && options?.method === "GET"
    ));

    expect(saveCall).toBeDefined();
    expect(refreshCall).toBeDefined();
    expect(saveCall?.[1]?.body).toContain('"ownershipKey":"field.fleet.stage_labels"');
    expect(saveCall?.[1]?.body).toContain('"Warm intake"');

    await act(async () => {
      root.unmount();
    });
  });
});
