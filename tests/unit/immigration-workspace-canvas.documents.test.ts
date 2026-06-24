// @vitest-environment jsdom

import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ImmigrationWorkspaceCanvas } from "@/components/portal/immigration/ImmigrationWorkspaceCanvas";
import type { ImmigrationWorkspacePublicSnapshot } from "@/lib/immigration/workspace/types";

vi.mock("@/components/portal-system/PortalWorkspaceHeader", () => ({
  PortalWorkspaceHeader: ({
    trailingSupplement,
  }: {
    trailingSupplement?: ReturnType<typeof createElement> | null;
  }) => createElement("div", { "data-testid": "workspace-header" }, "workspace-header", trailingSupplement),
}));

vi.mock("@/components/accelerator/shell/BfnDocumentsWorkspacePage", () => ({
  BfnDocumentsWorkspacePage: ({
    founderName,
    controllerContext,
    branding,
    headerActions,
    documents,
  }: {
    founderName?: string | null;
    controllerContext?: { runtimeFamily?: string | null } | null;
    branding?: { badgeSecondaryLabel?: string | null } | null;
    headerActions?: ReturnType<typeof createElement> | null;
    documents?: { defaultState?: { items?: Array<{ label?: string | null }> } } | null;
  }) => createElement(
    "div",
    { "data-testid": "documents-workspace" },
    `documents-workspace:${founderName ?? "none"}:${branding?.badgeSecondaryLabel ?? "none"}:${controllerContext?.runtimeFamily ?? "none"}:${documents?.defaultState?.items?.map((item) => item.label).join("|") ?? ""}`,
    headerActions,
  ),
}));

function buildSnapshot() {
  return {
    runtimeFamily: "immigration",
    vertical: "immigration_workspace",
    snapshotKind: "immigration_workspace_v2",
    workspaceVersion: 2,
    publishedAt: "2026-05-07T12:00:00.000Z",
    claimEmail: "priya@example.com",
    portalSummary: {
      portalName: "Immigration Workspace Demo",
      clientName: "Priya Singh",
      ownerName: "Case Team",
    },
    template: {
      tenantId: "tenant-1",
      id: "template-1",
      versionId: "template-version-1",
      slug: "startup_portfolio",
      ref: "startup_portfolio",
      name: "Immigration Workspace",
      summary: null,
      version: 1,
      draft: {
        vertical: "accelerator",
        sections: [],
        theme: {},
        widgetFamily: {},
        labels: {},
      },
      productConfig: {
        brandName: "Immigration Workspace Demo",
        workspaceStructureKey: "immigration_reference_stack_v1",
        widgetSetKey: "immigration_workspace_matter_v2",
      },
    },
    workspace: {
      matter: {
        id: "matter-1",
        displayName: "Priya Singh PR File",
        clientName: "Priya Singh",
        matterType: "Express Entry",
        pathway: "Permanent residence",
        stream: "FSW",
        fileNumber: "EE-123",
        jurisdiction: "Canada",
        currentMacroStage: "documents",
        currentStage: "profile_preparation",
        riskStatus: "healthy",
        verificationStatus: "verified",
        deadlineAt: null,
        summary: "Matter summary",
      },
      currentFamilyMemberId: "person-1",
      people: [
        {
          id: "person-1",
          roleKey: "principal_applicant",
          displayName: "Priya Singh",
          relationshipLabel: "Principal applicant",
          email: "priya@example.com",
          citizenship: "India",
          residenceCountry: "Canada",
          accompanying: false,
          checklistProgress: {
            uploadedCount: 1,
            requiredCount: 2,
            openRequestCount: 1,
          },
        },
      ],
      requests: [],
      documents: [
        {
          id: "doc-1",
          personId: "person-1",
          requestId: "request-1",
          label: "Passport",
          classification: "passport",
          uploadStatus: "uploaded",
          reviewStatus: "approved",
          verificationStatus: "verified",
          processingOutcome: "accepted",
          fileName: "passport.pdf",
          storagePath: "engagements/matter-1/documents/passport.pdf",
          expiresAt: null,
        },
      ],
      appointments: [],
      reviewTasks: [],
      activity: [],
      cards: [
        {
          id: "card-documents",
          widgetType: "document_list",
          eyebrow: "Evidence",
          title: "Documents",
          summary: "Tracked documents",
          span: 3,
          tone: "neutral",
          metrics: [],
          items: [],
          drillTargetId: "matter:documents",
        },
      ],
      drillTargets: {
        "matter:documents": {
          id: "matter:documents",
          layer: 1,
          kind: "documents",
          title: "Documents",
          subtitle: null,
          summary: "Documents summary",
          stats: [],
          rows: [],
          children: [],
        },
      },
      stageCatalog: [],
      stageSummary: {
        completedCount: 1,
        totalCount: 3,
        activeLabel: "Profile preparation",
      },
    },
  } as unknown as ImmigrationWorkspacePublicSnapshot;
}

async function click(element: Element | null | undefined) {
  if (!element) {
    throw new Error("Expected clickable element.");
  }

  await act(async () => {
    element.dispatchEvent(new MouseEvent("click", { bubbles: true }));
  });
}

async function choosePortalSelectOption(trigger: Element | null | undefined, optionText: string) {
  if (!trigger) {
    throw new Error("Expected select trigger.");
  }

  await act(async () => {
    trigger.dispatchEvent(new MouseEvent("click", { bubbles: true }));
  });

  const option = [...document.body.querySelectorAll('[role="option"]')].find((element) => element.textContent?.includes(optionText));
  if (!option) {
    throw new Error(`Expected option ${optionText}.`);
  }

  await act(async () => {
    option.dispatchEvent(new MouseEvent("click", { bubbles: true }));
  });
}

describe("immigration workspace documents widget", () => {
  beforeEach(() => {
    (globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    Object.defineProperty(window.HTMLElement.prototype, "scrollIntoView", {
      configurable: true,
      value: vi.fn(),
    });
  });

  afterEach(() => {
    document.body.innerHTML = "";
    vi.clearAllMocks();
    vi.unstubAllGlobals();
  });

  it("opens the shared documents workspace from the documents widget", async () => {
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(createElement(ImmigrationWorkspaceCanvas, {
        snapshot: buildSnapshot(),
        portalContext: {
          slug: "priya-singh-immigration-workspace",
          token: "share-token-123",
          invite: "invite-token-456",
        },
        controllerContext: {
          dispatchUrl: "/api/controller/dispatch",
          packetId: "portal-1",
          portalId: "portal-1",
          portalSlug: "priya-singh-immigration-workspace",
          tenantSlug: "immigration-workspace-demo",
          runtimeFamily: "immigration",
          token: "share-token-123",
          invite: "invite-token-456",
        },
      }));
    });

    expect(container.querySelector('[data-testid="documents-workspace"]')).toBeNull();

    await click(container.querySelector('button[aria-label="Open Documents"]'));

    expect(container.textContent).toContain("documents-workspace:Priya Singh:Immigration workspace:immigration");

    await act(async () => {
      root.unmount();
    });
  });

  it("opens the booking workspace from the appointment widget page surface", async () => {
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);
    const snapshot = buildSnapshot() as ImmigrationWorkspacePublicSnapshot & {
      workspace: ImmigrationWorkspacePublicSnapshot["workspace"] & {
        cards: Array<ImmigrationWorkspacePublicSnapshot["workspace"]["cards"][number]>;
        appointments: Array<ImmigrationWorkspacePublicSnapshot["workspace"]["appointments"][number]>;
      };
    };

    snapshot.workspace.cards = [
      {
        id: "card-booking",
        widgetType: "appointment_scheduler",
        eyebrow: "Appointments",
        title: "Book a call",
        summary: "Choose a time with your case team.",
        span: 3,
        tone: "accent",
        metrics: [],
        items: [],
        drillTargetId: "matter:booking",
      },
    ];
    snapshot.workspace.appointments = [
      {
        id: "appointment-1",
        requestId: "request-booking-1",
        title: "Review call",
        appointmentType: "consultation",
        status: "scheduled",
        scheduledAt: "2026-05-10T15:00:00.000Z",
        locationLabel: "Virtual",
        bookingUrl: "https://calendly.com/case-team/review-call",
        bookingConfig: {
          provider: "calendly",
          embedUrl: "https://calendly.com/case-team/review-call?embed=1",
          eventTypeId: "event-1",
          hostName: "Case Team",
          helperText: "Use the live calendar to lock your next review call.",
        },
      },
    ];

    await act(async () => {
      root.render(createElement(ImmigrationWorkspaceCanvas, {
        snapshot,
      }));
    });

    expect(container.textContent).not.toContain("Write back to your case");

    await click(container.querySelector('[data-widget="appointment_scheduler"]'));

    expect(container.textContent).toContain("Write back to your case");
    expect(container.querySelector('iframe[title="Booking calendar"]')).not.toBeNull();

    await act(async () => {
      root.unmount();
    });
  });

  it("renders visible immigration cards in widget-set order through the card renderer registry", async () => {
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);
    const snapshot = buildSnapshot() as ImmigrationWorkspacePublicSnapshot & {
      workspace: ImmigrationWorkspacePublicSnapshot["workspace"] & {
        cards: Array<ImmigrationWorkspacePublicSnapshot["workspace"]["cards"][number]>;
      };
    };

    snapshot.workspace.cards = [
      {
        id: "card-documents",
        widgetType: "document_list",
        eyebrow: "Evidence",
        title: "Documents",
        summary: "Tracked documents",
        span: 3,
        tone: "neutral",
        metrics: [],
        items: [],
        drillTargetId: "matter:documents",
      },
      {
        id: "card-stage",
        widgetType: "stage_overview",
        eyebrow: "Stages",
        title: "Stage overview",
        summary: "Case progress",
        span: 3,
        tone: "neutral",
        metrics: [],
        items: [],
        drillTargetId: "matter:stage",
      },
      {
        id: "card-case",
        widgetType: "case_summary",
        eyebrow: "Matter",
        title: "Case summary",
        summary: "Matter summary",
        span: 4,
        tone: "neutral",
        metrics: [],
        items: [],
        drillTargetId: "matter:case",
      },
    ];

    await act(async () => {
      root.render(createElement(ImmigrationWorkspaceCanvas, {
        snapshot,
      }));
    });

    const widgetOrder = [...container.querySelectorAll("[data-widget]")]
      .map((element) => element.getAttribute("data-widget"));

    expect(widgetOrder.slice(0, 3)).toEqual([
      "case_summary",
      "stage_overview",
      "document_list",
    ]);

    await act(async () => {
      root.unmount();
    });
  });

  it("shows admin document generation actions for signed-in portal access when operator APIs are available", async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("/api/i/portal/priya-singh-immigration-workspace/operator-document-generation")) {
        return new Response(JSON.stringify({ forms: [] }), {
          status: 200,
          headers: { "content-type": "application/json" },
        });
      }
      throw new Error(`Unhandled fetch: ${url}`);
    });

    vi.stubGlobal("fetch", fetchMock);

    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(createElement(ImmigrationWorkspaceCanvas, {
        snapshot: buildSnapshot(),
        portalContext: {
          slug: "priya-singh-immigration-workspace",
        },
        controllerContext: {
          dispatchUrl: "/api/controller/dispatch",
          packetId: "portal-1",
          portalId: "portal-1",
          portalSlug: "priya-singh-immigration-workspace",
          tenantSlug: "immigration-workspace-demo",
          runtimeFamily: "immigration",
        },
      }));
    });

    await click(container.querySelector('button[aria-label="Open Documents"]'));

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/i/portal/priya-singh-immigration-workspace/operator-document-generation?personId=person-1",
      expect.objectContaining({ credentials: "same-origin" }),
    );
    expect(container.textContent).toContain("Generate document");

    await act(async () => {
      root.unmount();
    });
  });

  it("lets tenant operators connect a generated PDF and start browser-extension pairing from the opened portal", async () => {
    let connected = false;
    const formSummary = {
      formTemplateId: "form-1",
      formTemplateVersionId: "version-1",
      officialFormCode: "IMM 5562",
      title: "Supplementary travel form",
      versionLabel: "2026.1",
      sourceRequests: [],
      mappedCount: 3,
      resolvedCount: 3,
      missingCount: 0,
      conflictCount: 0,
      unmappedCount: 0,
      readyToGenerate: true,
      blockingReasons: [],
      latestArtifact: null,
    };
    const buildDetail = () => ({
      summary: formSummary,
      sourceRequests: [],
      readyFields: [],
      reviewFields: [],
      missingFields: [],
      unmappedFields: [],
      allFields: [],
      generationHistory: [
        {
          renderRunId: "run-1",
          requestId: "request-1",
          formTemplateVersionId: "version-1",
          status: "ready" as const,
          warningCount: 0,
          queuedAt: "2026-05-08T10:00:00.000Z",
          completedAt: "2026-05-08T10:01:00.000Z",
          pdfOutputId: "output-1",
          pdfFileName: "imm5562e-filled.pdf",
          pdfStoragePath: "engagements/portal-1/smart-intakes/render-runs/run-1/pdf-imm5562e-filled.pdf",
          pdfSignedUrl: "https://example.test/imm5562e-filled.pdf",
          pdfContentSha256: "sha-1",
          previewPdfOutputId: null,
          previewPdfFileName: null,
          previewPdfStoragePath: null,
          previewPdfSignedUrl: null,
          previewPdfContentSha256: null,
          previewPageImages: [],
          extensionConnection: connected
            ? {
                outputId: "output-1",
                connectedAt: "2026-05-08T10:02:00.000Z",
                connectedByLabel: "operator@example.com",
              }
            : null,
        },
      ],
    });
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.includes("/api/i/portal/priya-singh-immigration-workspace/operator-document-generation/version-1")) {
        return new Response(JSON.stringify({ detail: buildDetail() }), {
          status: 200,
          headers: { "content-type": "application/json" },
        });
      }
      if (url.includes("/api/i/portal/priya-singh-immigration-workspace/operator-document-generation")) {
        return new Response(JSON.stringify({ forms: [formSummary] }), {
          status: 200,
          headers: { "content-type": "application/json" },
        });
      }
      if (url === "/api/immigration/operator-workspace/portal-1/form-generation/version-1/artifacts/output-1/connect") {
        connected = true;
        expect(init?.method).toBe("POST");
        return new Response(JSON.stringify({ fileName: "imm5562e-filled.pdf" }), {
          status: 200,
          headers: { "content-type": "application/json" },
        });
      }
      if (url === "/api/immigration/operator-workspace/portal-1/browser-extension/pair") {
        expect(init?.method).toBe("POST");
        return new Response(JSON.stringify({
          pairingCode: "PAIR-CODE-123",
          pairingExpiresAt: "2026-05-08T10:15:00.000Z",
        }), {
          status: 200,
          headers: { "content-type": "application/json" },
        });
      }
      throw new Error(`Unhandled fetch: ${url}`);
    });

    vi.stubGlobal("fetch", fetchMock);

    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(createElement(ImmigrationWorkspaceCanvas, {
        snapshot: buildSnapshot(),
        operatorPortalId: "portal-1",
        portalContext: {
          slug: "priya-singh-immigration-workspace",
        },
        controllerContext: {
          dispatchUrl: "/api/controller/dispatch",
          packetId: "portal-1",
          portalId: "portal-1",
          portalSlug: "priya-singh-immigration-workspace",
          tenantSlug: "immigration-workspace-demo",
          runtimeFamily: "immigration",
        },
      }));
    });

    await click(container.querySelector('button[aria-label="Open Documents"]'));
    await click(
      [...container.querySelectorAll("button")].find((element) => element.textContent?.includes("Generate document")),
    );
    await click(
      [...container.querySelectorAll("button")].find((element) => element.textContent?.includes("IMM 5562")),
    );
    await click(container.querySelector('button[aria-label="Open generated documents"]'));
    await click(
      [...container.querySelectorAll("button")].find((element) => element.textContent === "Connect"),
    );

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/immigration/operator-workspace/portal-1/form-generation/version-1/artifacts/output-1/connect",
      expect.objectContaining({
        method: "POST",
        credentials: "same-origin",
      }),
    );
    expect(container.textContent).toContain("Start pairing");

    await click(
      [...container.querySelectorAll("button")].find((element) => element.textContent?.includes("Start pairing")),
    );

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/immigration/operator-workspace/portal-1/browser-extension/pair",
      expect.objectContaining({
        method: "POST",
        credentials: "same-origin",
      }),
    );
    expect(container.textContent).toContain("PAIR-CODE-123");
    const pairingPayload = container.querySelector("textarea");
    expect((pairingPayload as HTMLTextAreaElement | null)?.value).toBe("http://localhost:3000::PAIR-CODE-123");

    await act(async () => {
      root.unmount();
    });
  });

  it("opens the generated-documents drawer when pairing starts from the documents header action", async () => {
    const formSummary = {
      formTemplateId: "form-1",
      formTemplateVersionId: "version-1",
      officialFormCode: "IMM 5562",
      title: "Supplementary travel form",
      versionLabel: "2026.1",
      sourceRequests: [],
      mappedCount: 3,
      resolvedCount: 3,
      missingCount: 0,
      conflictCount: 0,
      unmappedCount: 0,
      readyToGenerate: true,
      blockingReasons: [],
      latestArtifact: null,
    };
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.includes("/api/i/portal/priya-singh-immigration-workspace/operator-document-generation/version-1")) {
        return new Response(JSON.stringify({
          detail: {
            summary: formSummary,
            sourceRequests: [],
            readyFields: [],
            reviewFields: [],
            missingFields: [],
            unmappedFields: [],
            allFields: [],
            generationHistory: [],
          },
        }), {
          status: 200,
          headers: { "content-type": "application/json" },
        });
      }
      if (url.includes("/api/i/portal/priya-singh-immigration-workspace/operator-document-generation")) {
        return new Response(JSON.stringify({ forms: [formSummary] }), {
          status: 200,
          headers: { "content-type": "application/json" },
        });
      }
      if (url.includes("/api/i/portal/priya-singh-immigration-workspace/browser-extension-status")) {
        return new Response(JSON.stringify({ state: "idle" }), {
          status: 200,
          headers: { "content-type": "application/json" },
        });
      }
      if (url === "/api/immigration/operator-workspace/portal-1/browser-extension/pair") {
        expect(init?.method).toBe("POST");
        return new Response(JSON.stringify({
          pairingCode: "PAIR-CODE-456",
          pairingExpiresAt: "2026-05-08T10:15:00.000Z",
        }), {
          status: 200,
          headers: { "content-type": "application/json" },
        });
      }
      throw new Error(`Unhandled fetch: ${url}`);
    });

    vi.stubGlobal("fetch", fetchMock);

    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(createElement(ImmigrationWorkspaceCanvas, {
        snapshot: buildSnapshot(),
        operatorPortalId: "portal-1",
        portalContext: {
          slug: "priya-singh-immigration-workspace",
        },
        controllerContext: {
          dispatchUrl: "/api/controller/dispatch",
          packetId: "portal-1",
          portalId: "portal-1",
          portalSlug: "priya-singh-immigration-workspace",
          tenantSlug: "immigration-workspace-demo",
          runtimeFamily: "immigration",
        },
      }));
    });

    await click(container.querySelector('button[aria-label="Open Documents"]'));
    await click(
      [...container.querySelectorAll("button")].find((element) => element.textContent?.includes("Pair Chrome")),
    );
    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
      await Promise.resolve();
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
    const startPairingButton = [...document.body.querySelectorAll("button")].find((element) => element.textContent?.includes("Start pairing"));
    if (startPairingButton) {
      await click(startPairingButton);
      await act(async () => {
        await Promise.resolve();
        await Promise.resolve();
        await new Promise((resolve) => setTimeout(resolve, 0));
      });
    }

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/immigration/operator-workspace/portal-1/browser-extension/pair",
      expect.objectContaining({
        method: "POST",
        credentials: "same-origin",
      }),
    );
    expect(container.querySelector('button[aria-label="Close document generation drawer"]')).toBeNull();
    expect(document.body.textContent).toContain("Pair Chrome extension");
    expect(document.body.textContent).toContain("PAIR-CODE-456");
    expect(document.body.textContent).toContain("Pairing code");

    await act(async () => {
      root.unmount();
    });
  });

  it("keeps document generation visible and shows setup errors in the drawer", async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("/api/i/portal/priya-singh-immigration-workspace/operator-document-generation")) {
        return new Response(JSON.stringify({
          code: "schema_missing",
          error: "Smart Intake/XFA storage is not available in this environment yet.",
          missingTables: ["immigration_form_xfa_paths"],
        }), {
          status: 503,
          headers: { "content-type": "application/json" },
        });
      }
      throw new Error(`Unhandled fetch: ${url}`);
    });

    vi.stubGlobal("fetch", fetchMock);

    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(createElement(ImmigrationWorkspaceCanvas, {
        snapshot: buildSnapshot(),
        portalContext: {
          slug: "priya-singh-immigration-workspace",
        },
        controllerContext: {
          dispatchUrl: "/api/controller/dispatch",
          packetId: "portal-1",
          portalId: "portal-1",
          portalSlug: "priya-singh-immigration-workspace",
          tenantSlug: "immigration-workspace-demo",
          runtimeFamily: "immigration",
        },
      }));
    });

    await click(container.querySelector('button[aria-label="Open Documents"]'));

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/i/portal/priya-singh-immigration-workspace/operator-document-generation?personId=person-1",
      expect.objectContaining({ credentials: "same-origin" }),
    );
    expect(container.textContent).toContain("Generate document");

    await click(
      [...container.querySelectorAll("button")].find((element) => element.textContent?.includes("Generate document")),
    );

    expect(container.textContent).toContain("Finish the Smart Intake document stack");
    expect(container.textContent).toContain("This matter-bank generation surface is ready, but the environment still needs the Smart Intake/XFA schema rollout or bank bootstrap before form readiness can load.");
    expect(container.textContent).toContain("public.immigration_form_xfa_paths");

    await act(async () => {
      root.unmount();
    });
  });

  it("filters the documents workspace to the selected family member", async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("/api/i/portal/priya-singh-immigration-workspace/operator-document-generation")) {
        return new Response(JSON.stringify({ forms: [] }), {
          status: 200,
          headers: { "content-type": "application/json" },
        });
      }
      throw new Error(`Unhandled fetch: ${url}`);
    });

    vi.stubGlobal("fetch", fetchMock);

    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);
    const snapshot = buildSnapshot() as ImmigrationWorkspacePublicSnapshot & {
      workspace: ImmigrationWorkspacePublicSnapshot["workspace"] & {
        people: Array<ImmigrationWorkspacePublicSnapshot["workspace"]["people"][number]>;
        documents: Array<ImmigrationWorkspacePublicSnapshot["workspace"]["documents"][number]>;
        cards: Array<ImmigrationWorkspacePublicSnapshot["workspace"]["cards"][number]>;
      };
    };

    snapshot.workspace.people = [
      snapshot.workspace.people[0]!,
      {
        id: "person-2",
        roleKey: "spouse",
        displayName: "Amit Singh",
        relationshipLabel: "Spouse",
        email: "amit@example.com",
        citizenship: "India",
        residenceCountry: "Canada",
        accompanying: true,
        checklistProgress: {
          uploadedCount: 1,
          requiredCount: 1,
          openRequestCount: 0,
        },
      },
    ];
    snapshot.workspace.documents = [
      {
        id: "doc-1",
        personId: "person-1",
        requestId: "request-1",
        label: "Priya passport",
        classification: "passport",
        uploadStatus: "uploaded",
        reviewStatus: "approved",
        verificationStatus: "verified",
        processingOutcome: "accepted",
        fileName: "priya-passport.pdf",
        storagePath: "engagements/matter-1/documents/priya-passport.pdf",
        expiresAt: null,
      },
      {
        id: "doc-2",
        personId: "person-2",
        requestId: "request-2",
        label: "Amit passport",
        classification: "passport",
        uploadStatus: "uploaded",
        reviewStatus: "approved",
        verificationStatus: "verified",
        processingOutcome: "accepted",
        fileName: "amit-passport.pdf",
        storagePath: "engagements/matter-1/documents/amit-passport.pdf",
        expiresAt: null,
      },
    ];
    snapshot.workspace.cards = [
      {
        id: "card-documents",
        widgetType: "document_list",
        eyebrow: "Evidence",
        title: "Documents",
        summary: "Tracked documents",
        span: 3,
        tone: "neutral",
        metrics: [],
        items: [],
        drillTargetId: "matter:documents",
      },
    ];

    await act(async () => {
      root.render(createElement(ImmigrationWorkspaceCanvas, {
        snapshot,
        portalContext: {
          slug: "priya-singh-immigration-workspace",
        },
        controllerContext: {
          dispatchUrl: "/api/controller/dispatch",
          packetId: "portal-1",
          portalId: "portal-1",
          portalSlug: "priya-singh-immigration-workspace",
          tenantSlug: "immigration-workspace-demo",
          runtimeFamily: "immigration",
        },
      }));
    });

    const familySwitcher = container.querySelector('button[aria-label="Family member scope"]');
    expect(familySwitcher).not.toBeNull();

    await choosePortalSelectOption(familySwitcher, "Amit Singh");
    await click(container.querySelector('button[aria-label="Open Documents"]'));

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/i/portal/priya-singh-immigration-workspace/operator-document-generation?personId=person-2",
      expect.objectContaining({ credentials: "same-origin" }),
    );

    expect(container.querySelector('[data-testid="documents-workspace"]')?.textContent).toContain(
      "documents-workspace:Amit Singh:Immigration workspace",
    );
    expect(container.querySelector('[data-testid="documents-workspace"]')?.textContent).toContain("Amit passport");
    expect(container.textContent).not.toContain("Priya passport");

    await act(async () => {
      root.unmount();
    });
  });

  it("supports an all-members documents filter inside the documents page", async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("/api/i/portal/priya-singh-immigration-workspace/operator-document-generation")) {
        return new Response(JSON.stringify({ forms: [] }), {
          status: 200,
          headers: { "content-type": "application/json" },
        });
      }
      throw new Error(`Unhandled fetch: ${url}`);
    });

    vi.stubGlobal("fetch", fetchMock);

    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);
    const snapshot = buildSnapshot() as ImmigrationWorkspacePublicSnapshot & {
      workspace: ImmigrationWorkspacePublicSnapshot["workspace"] & {
        people: Array<ImmigrationWorkspacePublicSnapshot["workspace"]["people"][number]>;
        documents: Array<ImmigrationWorkspacePublicSnapshot["workspace"]["documents"][number]>;
      };
    };

    snapshot.workspace.people = [
      snapshot.workspace.people[0]!,
      {
        id: "person-2",
        roleKey: "spouse",
        displayName: "Amit Singh",
        relationshipLabel: "Spouse",
        email: "amit@example.com",
        citizenship: "India",
        residenceCountry: "Canada",
        accompanying: true,
        checklistProgress: {
          uploadedCount: 1,
          requiredCount: 1,
          openRequestCount: 0,
        },
      },
    ];
    snapshot.workspace.documents = [
      {
        id: "doc-1",
        personId: "person-1",
        requestId: "request-1",
        label: "Priya passport",
        classification: "passport",
        uploadStatus: "uploaded",
        reviewStatus: "approved",
        verificationStatus: "verified",
        processingOutcome: "accepted",
        fileName: "priya-passport.pdf",
        storagePath: "engagements/matter-1/documents/priya-passport.pdf",
        expiresAt: null,
      },
      {
        id: "doc-2",
        personId: "person-2",
        requestId: "request-2",
        label: "Amit passport",
        classification: "passport",
        uploadStatus: "uploaded",
        reviewStatus: "approved",
        verificationStatus: "verified",
        processingOutcome: "accepted",
        fileName: "amit-passport.pdf",
        storagePath: "engagements/matter-1/documents/amit-passport.pdf",
        expiresAt: null,
      },
    ];

    await act(async () => {
      root.render(createElement(ImmigrationWorkspaceCanvas, {
        snapshot,
        portalContext: {
          slug: "priya-singh-immigration-workspace",
        },
        controllerContext: {
          dispatchUrl: "/api/controller/dispatch",
          packetId: "portal-1",
          portalId: "portal-1",
          portalSlug: "priya-singh-immigration-workspace",
          tenantSlug: "immigration-workspace-demo",
          runtimeFamily: "immigration",
        },
      }));
    });

    await click(container.querySelector('button[aria-label="Open Documents"]'));

    const documentsMemberFilter = container.querySelector('button[aria-label="Filter documents by family member"]');
    expect(documentsMemberFilter).not.toBeNull();

    await choosePortalSelectOption(documentsMemberFilter, "All members");

    expect(container.querySelector('[data-testid="documents-workspace"]')?.textContent).toContain("Priya Singh / Priya passport");
    expect(container.querySelector('[data-testid="documents-workspace"]')?.textContent).toContain("Amit Singh / Amit passport");

    await act(async () => {
      root.unmount();
    });
  });
});
