import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  getTenantCrudDbMock,
  completeImmigrationBrowserExtensionPairingMock,
  loadImmigrationBrowserExtensionSessionContextMock,
  resolveImmigrationBrowserExtensionPageMock,
  runImmigrationBrowserExtensionAssistantMock,
  confirmImmigrationBrowserExtensionFieldsMock,
  recordImmigrationBrowserExtensionFillEventMock,
} = vi.hoisted(() => ({
  getTenantCrudDbMock: vi.fn(),
  completeImmigrationBrowserExtensionPairingMock: vi.fn(),
  loadImmigrationBrowserExtensionSessionContextMock: vi.fn(),
  resolveImmigrationBrowserExtensionPageMock: vi.fn(),
  runImmigrationBrowserExtensionAssistantMock: vi.fn(),
  confirmImmigrationBrowserExtensionFieldsMock: vi.fn(),
  recordImmigrationBrowserExtensionFillEventMock: vi.fn(),
}));

vi.mock("@/lib/tenant/crud", () => ({
  getTenantCrudDb: getTenantCrudDbMock,
}));

vi.mock("@/lib/immigration/browser-extension/service", () => ({
  completeImmigrationBrowserExtensionPairing: completeImmigrationBrowserExtensionPairingMock,
  loadImmigrationBrowserExtensionSessionContext: loadImmigrationBrowserExtensionSessionContextMock,
  resolveImmigrationBrowserExtensionPage: resolveImmigrationBrowserExtensionPageMock,
  runImmigrationBrowserExtensionAssistant: runImmigrationBrowserExtensionAssistantMock,
  confirmImmigrationBrowserExtensionFields: confirmImmigrationBrowserExtensionFieldsMock,
  recordImmigrationBrowserExtensionFillEvent: recordImmigrationBrowserExtensionFillEventMock,
}));

describe("immigration browser extension public routes", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    getTenantCrudDbMock.mockReturnValue({ ok: true });
  });

  it("completes extension pairing and returns the scoped session token", async () => {
    completeImmigrationBrowserExtensionPairingMock.mockResolvedValue({
      sessionToken: "session-token",
      sessionExpiresAt: "2026-05-15T12:00:00.000Z",
      context: {
        portalId: "portal-1",
        matterId: "matter-1",
        caseSummary: {
          portalId: "portal-1",
          matterId: "matter-1",
          displayName: "Express Entry PR",
          pathway: "Express Entry",
          stream: null,
          fileNumber: null,
        },
        people: [],
        defaultPersonId: null,
        sessionExpiresAt: "2026-05-15T12:00:00.000Z",
      },
    });

    const { POST } = await import("@/app/api/immigration/browser-extension/pair/complete/route");
    const response = await POST(new NextRequest("http://localhost/api/immigration/browser-extension/pair/complete", {
      method: "POST",
      body: JSON.stringify({
        pairingCode: "PAIR1234",
        clientMetadata: {
          browserLabel: "Chrome on Mac",
          clientLabel: "Work laptop",
        },
      }),
    }));

    expect(response.status).toBe(200);
    expect(response.headers.get("access-control-allow-origin")).toBe("*");
    expect(completeImmigrationBrowserExtensionPairingMock).toHaveBeenCalledWith(expect.objectContaining({
      pairingCode: "PAIR1234",
      clientMetadata: {
        browserLabel: "Chrome on Mac",
        clientLabel: "Work laptop",
      },
    }));
    await expect(response.json()).resolves.toMatchObject({
      sessionToken: "session-token",
    });
  });

  it("answers extension preflight checks for localhost/private-network requests", async () => {
    const { OPTIONS } = await import("@/app/api/immigration/browser-extension/pair/complete/route");
    const response = await OPTIONS(new NextRequest("http://localhost/api/immigration/browser-extension/pair/complete", {
      method: "OPTIONS",
      headers: {
        origin: "chrome-extension://test-extension-id",
        "access-control-request-method": "POST",
        "access-control-request-headers": "authorization, content-type",
        "access-control-request-private-network": "true",
      },
    }));

    expect(response.status).toBe(204);
    expect(response.headers.get("access-control-allow-origin")).toBe("chrome-extension://test-extension-id");
    expect(response.headers.get("access-control-allow-methods")).toBe("POST");
    expect(response.headers.get("access-control-allow-headers")).toBe("authorization, content-type");
    expect(response.headers.get("access-control-allow-private-network")).toBe("true");
  });

  it("loads the extension context for a valid bearer token", async () => {
    loadImmigrationBrowserExtensionSessionContextMock.mockResolvedValue({
      portalId: "portal-1",
      matterId: "matter-1",
      caseSummary: {
        portalId: "portal-1",
        matterId: "matter-1",
        displayName: "Express Entry PR",
        pathway: "Express Entry",
        stream: null,
        fileNumber: null,
      },
      people: [],
      defaultPersonId: null,
      sessionExpiresAt: "2026-05-15T12:00:00.000Z",
    });

    const { GET } = await import("@/app/api/immigration/browser-extension/context/route");
    const response = await GET(new NextRequest("http://localhost/api/immigration/browser-extension/context", {
      headers: {
        authorization: "Bearer session-token",
      },
    }));

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      matterId: "matter-1",
    });
  });

  it("resolves dynamic page suggestions for the active IRCC page", async () => {
    resolveImmigrationBrowserExtensionPageMock.mockResolvedValue({
      pageUrl: "https://onlineservices-servicesenligne.cic.gc.ca/express-entry/family-member/profile",
      pageTitle: "Family member profile",
      pageSignature: "sig-1",
      pageContentHash: "content-1",
      resolvedAt: "2026-05-08T12:00:00.000Z",
      cacheHit: false,
      orderedFieldKeys: ["familyName"],
      suggestions: {
        familyName: {
          fieldKey: "familyName",
          label: "Family name",
          kind: "text",
          locator: { selector: 'input[name="familyName"]', selectorType: "css" },
          status: "fill_ready",
          value: "Singh",
          displayValue: "Singh",
          confidence: 0.94,
          verified: true,
          reason: null,
          sourceCanonicalPath: "spouse.full_name",
          sourceKind: "questionnaire_submission",
          confirmationState: "confirmed_by_client",
          hasConflict: false,
          usedMatterFallback: false,
          normalizedLabel: "family name",
          nearbyTextHash: "hash-1",
          optionSignature: "hash-2",
          evidence: [],
        },
      },
      fillReadyCount: 1,
      suggestOnlyCount: 0,
      unresolvedCount: 0,
    });

    const { POST } = await import("@/app/api/immigration/browser-extension/resolve-page/route");
    const response = await POST(new NextRequest("http://localhost/api/immigration/browser-extension/resolve-page", {
      method: "POST",
      headers: {
        authorization: "Bearer session-token",
      },
      body: JSON.stringify({
        personId: "person-1",
        page: {
          pageUrl: "https://onlineservices-servicesenligne.cic.gc.ca/express-entry/family-member/profile",
          pageTitle: "Family member profile",
          pageSignature: "sig-1",
          pageContentHash: "content-1",
          hostAllowed: true,
          headings: ["Family member profile"],
          fields: [],
        },
      }),
    }));

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      pageSignature: "sig-1",
      suggestions: {
        familyName: expect.objectContaining({
          displayValue: "Singh",
        }),
      },
    });
  });

  it("records accepted field confirmations from the extension side panel", async () => {
    confirmImmigrationBrowserExtensionFieldsMock.mockResolvedValue({ ok: true, confirmedCount: 1 });

    const { POST } = await import("@/app/api/immigration/browser-extension/confirm-fields/route");
    const response = await POST(new NextRequest("http://localhost/api/immigration/browser-extension/confirm-fields", {
      method: "POST",
      headers: {
        authorization: "Bearer session-token",
      },
      body: JSON.stringify({
        personId: "person-1",
        pageUrl: "https://onlineservices-servicesenligne.cic.gc.ca/express-entry/family-member/profile",
        pageSignature: "sig-1",
        confirmations: [{
          fieldKey: "familyName",
          label: "Family name",
          fieldKind: "text",
          normalizedLabel: "family name",
          nearbyTextHash: "hash-1",
          optionSignature: "hash-2",
          canonicalPath: "spouse.full_name",
          acceptedValue: "Singh",
          confidence: 0.94,
          modification: "accepted",
        }],
      }),
    }));

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      ok: true,
      confirmedCount: 1,
    });
  });

  it("records fill events from the extension side panel", async () => {
    recordImmigrationBrowserExtensionFillEventMock.mockResolvedValue({ ok: true });

    const { POST } = await import("@/app/api/immigration/browser-extension/fill-events/route");
    const response = await POST(new NextRequest("http://localhost/api/immigration/browser-extension/fill-events", {
      method: "POST",
      headers: {
        authorization: "Bearer session-token",
      },
      body: JSON.stringify({
        personId: "person-1",
        pageUrl: "https://onlineservices-servicesenligne.cic.gc.ca/express-entry/family-member/profile",
        pageSignature: "sig-1",
        eventType: "filled",
        attemptedCount: 4,
        filledCount: 3,
        skippedCount: 1,
        failedCount: 0,
      }),
    }));

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      ok: true,
    });
  });

  it("runs member-scoped assistant chat for the active browser-extension session", async () => {
    runImmigrationBrowserExtensionAssistantMock.mockResolvedValue({
      answer: "This page is scoped to Priya Singh and still needs the passport fields confirmed.",
      provider: "openai",
      model: "gpt-4o-mini",
      memberSuggestionMessage: null,
      memberSuggestions: [],
      memberSuggestionStatus: "not_requested",
      sourceContextIncluded: true,
      sourcesUsed: [],
      connectionSuggestionCount: 0,
      connectionSuggestions: [],
      mode: "next_step",
      requiresConsultantReview: false,
      nextAction: null,
    });

    const { POST } = await import("@/app/api/immigration/browser-extension/assistant/route");
    const response = await POST(new NextRequest("http://localhost/api/immigration/browser-extension/assistant", {
      method: "POST",
      headers: {
        authorization: "Bearer session-token",
      },
      body: JSON.stringify({
        personId: "person-1",
        messages: [
          {
            role: "user",
            content: "What does this page still need from Priya?",
          },
        ],
        page: {
          pageUrl: "https://onlineservices-servicesenligne.cic.gc.ca/express-entry/family-member/profile",
          pageTitle: "Family member profile",
          pageSignature: "sig-1",
          hostAllowed: true,
          detectedFieldCount: 5,
          fillReadyCount: 2,
          suggestOnlyCount: 1,
          unresolvedCount: 2,
        },
      }),
    }));

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      answer: "This page is scoped to Priya Singh and still needs the passport fields confirmed.",
      mode: "next_step",
    });
  });
});
