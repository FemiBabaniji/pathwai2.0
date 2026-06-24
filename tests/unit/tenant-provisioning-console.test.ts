// @vitest-environment jsdom

import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TenantProvisioningConsole } from "@/components/admin/TenantProvisioningConsole";

function clickButtonByText(container: HTMLElement, text: string) {
  const button = Array.from(container.querySelectorAll("button")).find((candidate) => (
    candidate.textContent?.includes(text) || candidate.getAttribute("aria-label")?.includes(text)
  ));
  expect(button).toBeTruthy();
  button?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
}

function createJsonResponse(payload: unknown) {
  return {
    ok: true,
    json: async () => payload,
  };
}

describe("TenantProvisioningConsole", () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    (globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(async () => {
    await act(async () => {
      root.unmount();
    });
    document.body.innerHTML = "";
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  it("prefills Global Bridge as an immigration workspace and submits the top-level provisioning type", async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(createJsonResponse({ tenants: [] }))
      .mockResolvedValueOnce(createJsonResponse({
        tenant: { id: "tenant-global-bridge", slug: "global-bridge" },
        domains: [{ hostname: "global-bridge.coarray.com" }],
      }))
      .mockResolvedValueOnce(createJsonResponse({ tenants: [] }));
    vi.stubGlobal("fetch", fetchMock);

    await act(async () => {
      root.render(createElement(TenantProvisioningConsole));
    });

    await act(async () => {
      clickButtonByText(container, "Prefill Global Bridge");
    });

    await act(async () => {
      clickButtonByText(container, "Create tenant");
    });

    expect(fetchMock).toHaveBeenNthCalledWith(2, "/api/admin/tenants", expect.objectContaining({
      method: "POST",
      credentials: "include",
    }));

    const request = fetchMock.mock.calls[1]?.[1] as RequestInit;
    const payload = JSON.parse(String(request.body)) as {
      name: string;
      slug: string;
      primaryHostname: string;
      additionalHostnames: string[];
      notes: string | null;
      provisioningType: string;
      verticalPreset: string;
    };

    expect(payload).toMatchObject({
      name: "Global Bridge",
      slug: "global-bridge",
      additionalHostnames: ["global-bridge.coarray.com"],
      provisioningType: "immigration_workspace",
      verticalPreset: "immigration",
    });
    expect(payload.notes).toContain("reusable Immigration Workspace runtime baseline");
    expect(payload.primaryHostname).toContain("global-bridge");
    expect(payload.verticalPreset).toBe("immigration");
  });
});
