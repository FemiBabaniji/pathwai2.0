// @vitest-environment jsdom

import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, it } from "vitest";
import { SolutionDesignWorkspaceClient } from "@/components/dashboard/accelerator/solutions-builder/SolutionDesignWorkspaceClient";
import { portalBuilderQuestionnaireInspectorStyles } from "@/components/dashboard/accelerator/solutions-builder/questionnaire/styles/SolutionDesignQuestionnaireInspectorStyles";
import { portalBuilderQuestionnaireLayoutStyles } from "@/components/dashboard/accelerator/solutions-builder/questionnaire/styles/SolutionDesignQuestionnaireLayoutStyles";
import { solutionDesignPortalTakeoverStyles } from "@/components/dashboard/accelerator/solutions-builder/questionnaire/styles/SolutionDesignPortalTakeoverStyles";
import {
  buildClientPortalSolutionDraft,
  serializeClientPortalSolutionDraftForEditor,
} from "@/lib/accelerator/solutions/client-portal-service";
import { buildSolutionPortalBlockDesignerState } from "@/lib/accelerator/workspace-pages/solution-design-model";
import {
  buildAvailableWidgetRows,
  buildSolutionsWorkspaceBackendState,
} from "@/lib/accelerator/workspace-pages/solutions-shared";
import type { AcceleratorSolutionPortalPreviewObject } from "@/lib/accelerator/workspace-pages/solutions-client-contracts";

describe("solution design in-page portal preview mode", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("keeps Preview on the builder route and opens the member portal takeover", async () => {
    (globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    const data = buildReadyDesignData();
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(createElement(SolutionDesignWorkspaceClient, { data }));
    });

    expect(container.querySelector('a[href="#member-preview"]')).toBeNull();
    const frame = container.querySelector(".portal-builder-frame");
    expect(frame?.classList.contains("is-collapsed")).toBe(false);

    const previewButton = findButton(container, "Preview");
    expect(previewButton.getAttribute("aria-controls")).toBe("member-preview");
    expect(previewButton.getAttribute("aria-expanded")).toBe("false");

    await act(async () => {
      previewButton.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
    });

    expect(container.querySelector(".portal-builder-frame")).toBeNull();
    expect(container.querySelector('[data-portal-preview-mode="takeover"]')).not.toBeNull();
    expect(container.textContent).toContain("Exit preview");
    expect(container.textContent).toContain("My portfolio");
    expect(container.textContent).toContain("Seed stage");
    expect(container.textContent).toContain("Good morning, Amara");
    expect(container.textContent).toContain("Kina Health");
    expect(container.textContent).not.toContain("Portal preview");
    expect(container.textContent).not.toContain("Read-only");
    expect(container.textContent).not.toContain("Runtime contract");
    expect(container.textContent).not.toContain("{datapack.");
    expect(container.textContent).not.toContain("{workflow.");
    expect(container.textContent).not.toContain("field 2");
    expect(container.textContent).not.toContain("Projection");
    expect(container.textContent).not.toContain("open To");

    await act(async () => {
      findButton(container, "Exit preview").dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
    });

    expect(container.querySelector(".portal-builder-frame")).not.toBeNull();
    expect(container.querySelector('[data-portal-preview-mode="takeover"]')).toBeNull();

    await act(async () => root.unmount());
  });

  it("opens directly into builder preview for a selected managed object", async () => {
    (globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    const data = buildReadyDesignData({
      initialPortalPreviewOpen: true,
      previewObject: {
        company: "Northwind SaaS",
        displayName: "Ankit Rao",
        firstName: "Ankit",
        initials: "AR",
        managedObjectId: "managed_object_demo_founder_008",
        memberId: "member_008",
        objectClass: "founder/member",
        role: "COO",
        stage: "Series B",
        state: "directory_ready",
        updatedAt: "2026-05-21T00:00:00.000Z",
      },
    });
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(createElement(SolutionDesignWorkspaceClient, { data }));
    });

    expect(container.querySelector('[data-portal-preview-mode="takeover"]')).not.toBeNull();
    expect(container.querySelector(".portal-builder-frame")).toBeNull();
    expect(container.textContent).toContain("Good morning, Ankit");
    expect(container.textContent).toContain("Northwind SaaS · Series B");
    expect(container.textContent).toContain("COO");

    await act(async () => root.unmount());
  });

  it("only shows the portal preview pane when the questionnaire frame is collapsed", () => {
    expect(portalBuilderQuestionnaireInspectorStyles).toContain(".portal-builder-preview-pane {\n    display: none;");
    expect(portalBuilderQuestionnaireInspectorStyles).toContain(
      ".portal-builder-frame.is-collapsed .portal-builder-preview-pane",
    );
    expect(portalBuilderQuestionnaireLayoutStyles).toContain(".portal-builder-frame.is-collapsed {\n    display: grid;");
    expect(solutionDesignPortalTakeoverStyles).toContain(".portal-takeover {\n    position: fixed;");
    expect(solutionDesignPortalTakeoverStyles).toContain("position: fixed;");
    expect(solutionDesignPortalTakeoverStyles).toContain("height: 100vh;");
    expect(solutionDesignPortalTakeoverStyles).toContain("width: 100vw;");
  });

  it("renders the documents workspace as a file library instead of repeating Documents headings", async () => {
    (globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    const data = buildReadyDesignData({ selectedWidgetIds: ["documents"] });
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(createElement(SolutionDesignWorkspaceClient, { data }));
    });

    await act(async () => {
      findButton(container, "Preview").dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
    });
    await act(async () => {
      findButton(container, "Documents").dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
    });

    expect(container.querySelector(".portal-takeover h1")?.textContent).toBe("File library");
    expect(container.textContent).toContain("All files");
    expect(container.querySelector('input[aria-label="Search files"]')).not.toBeNull();
    expect(container.textContent).not.toContain("Customer view");
    expect(container.textContent).not.toContain("Documents workspace");

    await act(async () => root.unmount());
  });
});

function buildReadyDesignData(args: {
  initialPortalPreviewOpen?: boolean;
  previewObject?: AcceleratorSolutionPortalPreviewObject | null;
  selectedWidgetIds?: string[];
} = {}) {
  const availableWidgets = buildAvailableWidgetRows();
  const draft = buildClientPortalSolutionDraft({
    actorUserId: "operator@bfn.test",
    generatedAt: "2026-05-18T12:00:00.000Z",
    selectedWidgetIds: args.selectedWidgetIds ?? availableWidgets.slice(0, 2).map((widget) => widget.widgetId),
    solutionSlug: "bfn-incubator-uoft-portal-app",
    tenantId: "tenant_bfn_uoft",
  });
  const solution = serializeClientPortalSolutionDraftForEditor(draft);
  const previewObject = args.previewObject ?? null;
  const builder = buildSolutionPortalBlockDesignerState({
    previewObject,
    solution,
    tenantName: "BFN UofT",
    widgets: availableWidgets,
  });

  return {
    availableWidgets,
    backend: buildSolutionsWorkspaceBackendState({ configured: true }),
    builder,
    designHref: "/admin/accelerator/solutions/bfn-incubator-uoft-portal-app?tenantSlug=bfn-uoft",
    error: null,
    generatedAt: "2026-05-18T12:00:00.000Z",
    initialPortalPreviewOpen: args.initialPortalPreviewOpen ?? false,
    previewObject,
    solution,
    solutionsHref: "/admin/accelerator/solutions?tenantSlug=bfn-uoft",
    stage: "design" as const,
    stageHrefs: {
      contracts: "/admin/accelerator/solutions/bfn-incubator-uoft-portal-app?tenantSlug=bfn-uoft&stage=contracts",
      design: "/admin/accelerator/solutions/bfn-incubator-uoft-portal-app?tenantSlug=bfn-uoft",
      release: "/admin/accelerator/solutions/bfn-incubator-uoft-portal-app?tenantSlug=bfn-uoft&stage=release",
    },
    tenantName: "BFN UofT",
    tenantSlug: "bfn-uoft",
  };
}

function findButton(container: HTMLElement, label: string) {
  const button = [...container.querySelectorAll("button")]
    .find((candidate) => candidate.textContent?.trim() === label);
  if (!button) throw new Error(`Missing button: ${label}`);
  return button;
}
