import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { BfnDocumentsWorkspacePage } from "@/components/accelerator/shell/BfnDocumentsWorkspacePage";
import { buildDocumentsEntryFromItems } from "@/lib/accelerator/portfolio";

const {
  useFounderPortalEditingMock,
  dispatchInteractionMock,
} = vi.hoisted(() => ({
  useFounderPortalEditingMock: vi.fn(),
  dispatchInteractionMock: vi.fn(),
}));

vi.mock("@/components/accelerator/shell/FounderPortalEditingContext", () => ({
  useFounderPortalEditing: useFounderPortalEditingMock,
}));

vi.mock("@/components/accelerator/shell/WidgetLibraryDemoDocumentsRail", () => ({
  WidgetLibraryDemoDocumentsRail: () => createElement("div", { "data-testid": "documents-rail" }, "documents-rail"),
}));

vi.mock("@/components/accelerator/shell/usePortalControllerDispatch", () => ({
  usePortalControllerDispatch: () => ({
    dispatchInteraction: dispatchInteractionMock,
  }),
}));

function buildDocumentsEntry() {
  return buildDocumentsEntryFromItems({
    items: [
      {
        label: "Passport",
        description: "Priya Singh · Verified",
        href: "/api/i/portal/priya-singh-immigration-workspace/founder-profile/document-access?path=engagements%2Fmatter-1%2Fdocuments%2Fpassport.pdf",
        kind: "document",
        documentClassification: "passport",
        contentOrigin: "upload",
        contentType: null,
      },
    ],
    sourceLabel: "Immigration workspace",
    editingNotes: [],
    provenanceNotes: [],
  });
}

describe("documents workspace page", () => {
  beforeEach(() => {
    useFounderPortalEditingMock.mockReturnValue({
      canEdit: false,
      statusMessage: null,
      aiPending: false,
      processSavedDocuments: vi.fn(),
    });
  });

  it("keeps the existing BFN chrome by default", () => {
    const html = renderToStaticMarkup(createElement(BfnDocumentsWorkspacePage, {
      documents: buildDocumentsEntry(),
      founderName: "Founder profile",
      startupName: "BFN Startup",
    }));

    expect(html).toContain("U of T");
    expect(html).toContain("BFN Incubator");
    expect(html).toContain("Packet-backed library");
    expect(html).not.toContain("Immigration workspace");
  });

  it("supports immigration branding and only shows the process action when editing is enabled", () => {
    useFounderPortalEditingMock.mockReturnValue({
      canEdit: true,
      statusMessage: "Processed 1 document.",
      aiPending: false,
      processSavedDocuments: vi.fn(),
    });

    const html = renderToStaticMarkup(createElement(BfnDocumentsWorkspacePage, {
      documents: buildDocumentsEntry(),
      founderName: "Priya Singh",
      startupName: "Priya Singh PR File",
      branding: {
        badgePrimaryLabel: "Immigration Workspace Demo",
        badgeSecondaryLabel: "Immigration workspace",
        libraryLabel: "Live matter library",
        showWorkspaceHeader: false,
        subtitle: "Secure uploads, live matter evidence, and processed case documents for Priya Singh PR File.",
        title: "Documents",
      },
    }));

    expect(html).not.toContain("Immigration Workspace Demo");
    expect(html).not.toContain("Live matter library");
    expect(html).toContain("Process documents");
    expect(html).not.toContain("BFN Incubator");
  });
});
