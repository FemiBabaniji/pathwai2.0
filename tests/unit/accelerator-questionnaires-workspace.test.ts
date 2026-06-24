// @vitest-environment jsdom

import { createElement } from "react";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AcceleratorQuestionnairesWorkspace } from "@/components/dashboard/accelerator/questionnaires/AcceleratorQuestionnairesWorkspace";
import type { AcceleratorTenantWorkspaceUiConfig } from "@/lib/accelerator/workspace-ui";

const UI_CONFIG: AcceleratorTenantWorkspaceUiConfig = {
  ask: {
    assistantName: "Ask",
    processingDescription: "Ask is processing.",
    workingLabel: "Ask is working",
    workingPlaceholder: "Working...",
  },
  questionnaire: {
    aiGenerationDescription: "Draft more questions.",
    dataSourceBaseLabel: "Workspace",
    dataSourceWorkspaceFallback: "Founder pipeline",
    fieldLabel: "Workspace field",
  },
  requests: {
    defaultDescription: "Structured founder request.",
    frameTitle: "Requests workspace",
    sourceReference: "request-reference",
  },
  workspaceLabel: "BFN Incubator",
  workspaceSublabel: "Accelerator",
};

function normalizeText(value: string | null | undefined) {
  return (value ?? "").replace(/\s+/g, " ").trim();
}

async function updateTextControl(control: HTMLInputElement | HTMLTextAreaElement, value: string) {
  const prototype = control instanceof HTMLTextAreaElement
    ? window.HTMLTextAreaElement.prototype
    : window.HTMLInputElement.prototype;
  const setValue = Object.getOwnPropertyDescriptor(prototype, "value")?.set;
  await act(async () => {
    setValue?.call(control, value);
    control.dispatchEvent(new Event("input", { bubbles: true }));
  });
  await act(async () => {
    control.dispatchEvent(new FocusEvent("focusout", { bubbles: true }));
  });
}

function findBlockByLabel(container: HTMLElement, label: string) {
  return Array.from(container.querySelectorAll(".block"))
    .find((block) => normalizeText(block.querySelector(".block-label")?.textContent).includes(label)) as HTMLElement | undefined;
}

function findButtonByText(container: HTMLElement, text: string) {
  return Array.from(container.querySelectorAll("button"))
    .find((button) => normalizeText(button.textContent).includes(text)) as HTMLButtonElement | undefined;
}

async function clickButton(container: HTMLElement, text: string) {
  const button = findButtonByText(container, text);
  expect(button, `Expected button containing "${text}"`).toBeDefined();
  await act(async () => {
    button?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
  });
}

async function selectFromLastAddMenu(container: HTMLElement, optionLabel: "Question" | "Document" | "Request") {
  const menus = Array.from(container.querySelectorAll(".add-menu"));
  const menu = menus.at(-1) as HTMLElement | undefined;
  expect(menu, "Expected at least one add menu").toBeDefined();
  menu?.setAttribute("open", "");
  const option = Array.from(menu?.querySelectorAll(".add-menu-item") ?? [])
    .find((button) => normalizeText(button.textContent).includes(optionLabel)) as HTMLButtonElement | undefined;
  expect(option, `Expected add-menu option "${optionLabel}"`).toBeDefined();
  await act(async () => {
    option?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
  });
}

describe("AcceleratorQuestionnairesWorkspace", () => {
  afterEach(() => {
    document.body.innerHTML = "";
    vi.restoreAllMocks();
  });

  it("creates a questionnaire and adds question, document, and request blocks inside the same builder UI", async () => {
    (globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(createElement(AcceleratorQuestionnairesWorkspace, {
        creationEntryMode: "draft",
        mode: "campaignCreation",
        tenantSlug: "bfn-uoft",
        templates: [],
        transport: {
          templateApiBasePath: "/api/accelerator/questionnaires",
        },
        uiConfig: UI_CONFIG,
      }));
    });

    expect(container.textContent).toContain("New questionnaire");
    expect(container.textContent).toContain("Save changes");
    expect(container.textContent).toContain("New question");
    expect(container.querySelector(".insp")).toBeNull();

    await selectFromLastAddMenu(container, "Document");

    const documentBlock = Array.from(container.querySelectorAll(".block"))
      .find((block) => normalizeText(block.textContent).includes("New document request")) as HTMLElement | undefined;
    expect(documentBlock).toBeDefined();

    await act(async () => {
      documentBlock?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });

    expect(container.textContent).toContain("Accepted types");
    expect(container.textContent).toContain("Max files");

    await selectFromLastAddMenu(container, "Request");

    const requestBlock = Array.from(container.querySelectorAll(".block"))
      .find((block) => normalizeText(block.textContent).includes("New help request")) as HTMLElement | undefined;
    expect(requestBlock).toBeDefined();

    await act(async () => {
      requestBlock?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });

    expect(container.textContent).toContain("Request block");
    expect(container.textContent).toContain("Add field");

    await selectFromLastAddMenu(container, "Question");

    const questionBlockCount = Array.from(container.querySelectorAll(".block-label"))
      .filter((label) => normalizeText(label.textContent).includes("New question"))
      .length;

    expect(questionBlockCount).toBeGreaterThanOrEqual(2);

    await act(async () => {
      root.unmount();
    });
  });

  it("lets operators edit question and document copy directly from the inspector", async () => {
    (globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(createElement(AcceleratorQuestionnairesWorkspace, {
        creationEntryMode: "draft",
        mode: "campaignCreation",
        tenantSlug: "bfn-uoft",
        templates: [],
        transport: {
          templateApiBasePath: "/api/accelerator/questionnaires",
        },
        uiConfig: UI_CONFIG,
      }));
    });

    expect(container.querySelector(".insp")).toBeNull();

    const initialQuestionBlock = findBlockByLabel(container, "New question");
    expect(initialQuestionBlock).toBeDefined();
    await act(async () => {
      initialQuestionBlock?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });

    const promptInput = container.querySelector('input[aria-label="Prompt"]') as HTMLInputElement | null;
    const helpTextarea = container.querySelector('textarea[aria-label="Help text"]') as HTMLTextAreaElement | null;
    expect(promptInput).not.toBeNull();
    expect(helpTextarea).not.toBeNull();

    await updateTextControl(promptInput as HTMLInputElement, "What should we know before review?");
    await updateTextControl(helpTextarea as HTMLTextAreaElement, "Share the most important context for the operator team.");

    const updatedQuestionBlock = findBlockByLabel(container, "What should we know before review?");
    expect(updatedQuestionBlock).toBeDefined();
    expect(updatedQuestionBlock?.textContent).toContain("Share the most important context for the operator team.");

    await selectFromLastAddMenu(container, "Document");

    const documentBlock = findBlockByLabel(container, "New document request");
    expect(documentBlock).toBeDefined();

    await act(async () => {
      documentBlock?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });

    const documentTitleInput = container.querySelector('input[aria-label="Title"]') as HTMLInputElement | null;
    const documentHelpTextarea = container.querySelector('textarea[aria-label="Help text"]') as HTMLTextAreaElement | null;
    expect(documentTitleInput).not.toBeNull();
    expect(documentHelpTextarea).not.toBeNull();

    await updateTextControl(documentTitleInput as HTMLInputElement, "Upload your signed SAFE");
    await updateTextControl(documentHelpTextarea as HTMLTextAreaElement, "PDF preferred. Include the latest fully executed version.");

    const updatedDocumentBlock = findBlockByLabel(container, "Upload your signed SAFE");
    expect(updatedDocumentBlock).toBeDefined();
    expect(updatedDocumentBlock?.textContent).toContain("PDF preferred. Include the latest fully executed version.");

    await act(async () => {
      root.unmount();
    });
  });

  it("opens a concrete questionnaire preview from the builder", async () => {
    (globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(createElement(AcceleratorQuestionnairesWorkspace, {
        creationEntryMode: "draft",
        mode: "campaignCreation",
        tenantSlug: "bfn-uoft",
        templates: [],
        transport: {
          templateApiBasePath: "/api/accelerator/questionnaires",
        },
        uiConfig: UI_CONFIG,
      }));
    });

    await clickButton(container, "Preview");

    expect(container.textContent).toContain("BFN · founder questionnaire");
    expect(container.textContent).toContain("Saved as draft");
    expect(container.textContent).toContain("New questionnaire");
    expect(container.textContent).toContain("New question");

    await act(async () => {
      root.unmount();
    });
  });

  it("saves the edited questionnaire before handing it to campaign scheduling", async () => {
    (globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const requestBody = JSON.parse(String(init?.body ?? "{}")) as Record<string, unknown>;
      const slug = decodeURIComponent(String(input).split("/").at(-1) ?? "new-questionnaire");
      return {
        ok: true,
        json: async () => ({
          template: {
            ...requestBody,
            id: "questionnaire-saved",
            tenantId: "bfn-uoft",
            questionnaireSlug: slug,
            createdBy: null,
            updatedBy: null,
            createdAt: null,
            updatedAt: null,
          },
        }),
      };
    });
    vi.stubGlobal("fetch", fetchMock);
    const navigations: string[] = [];
    const handleNavigation = (event: Event) => {
      const customEvent = event as CustomEvent<{ href: string }>;
      navigations.push(customEvent.detail.href);
      event.preventDefault();
    };
    window.addEventListener("accelerator:questionnaire-campaign-navigation", handleNavigation);

    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(createElement(AcceleratorQuestionnairesWorkspace, {
        campaignsHref: "/bfn-uoft/dashboard/campaigns",
        creationEntryMode: "draft",
        mode: "campaignCreation",
        tenantSlug: "bfn-uoft",
        templates: [],
        transport: {
          templateApiBasePath: "/api/accelerator/questionnaires",
        },
        uiConfig: UI_CONFIG,
      }));
    });

    const initialQuestionBlock = findBlockByLabel(container, "New question");
    expect(initialQuestionBlock).toBeDefined();
    await act(async () => {
      initialQuestionBlock?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });

    const questionField = container.querySelector('textarea[aria-label="Member-facing question"]') as HTMLTextAreaElement | null;
    expect(questionField).not.toBeNull();
    await updateTextControl(questionField as HTMLTextAreaElement, "Which milestone should we help unblock?");

    await clickButton(container, "Continue to campaign");
    await act(async () => {
      await new Promise((resolve) => window.setTimeout(resolve, 0));
    });

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/accelerator/questionnaires/new-questionnaire",
      expect.objectContaining({
        method: "PUT",
      }),
    );
    const savedBody = JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body ?? "{}")) as {
      tenantSlug?: string | null;
      sections: Array<{ blocks: Array<{ field?: { label?: string } }> }>;
    };
    expect(savedBody.tenantSlug).toBe("bfn-uoft");
    expect(savedBody.sections[0]?.blocks[0]?.field?.label).toBe("Which milestone should we help unblock?");
    expect(navigations).toEqual([
      "/bfn-uoft/dashboard/campaigns?open=1&purpose=update_request&questionnaire=new-questionnaire&automation=weekly",
    ]);

    await act(async () => {
      root.unmount();
    });
    window.removeEventListener("accelerator:questionnaire-campaign-navigation", handleNavigation);
  });
});
