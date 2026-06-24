import { describe, expect, it } from "vitest";
import { buildImmigrationDocumentsWidget } from "@/lib/immigration/workspace/documents-widget";
import type { ImmigrationWorkspacePublicSnapshot } from "@/lib/immigration/workspace/types";

function buildSnapshot(args?: {
  documents?: ImmigrationWorkspacePublicSnapshot["workspace"]["documents"];
  productConfig?: ImmigrationWorkspacePublicSnapshot["template"]["productConfig"];
}) {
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
      productConfig: args?.productConfig === undefined ? {
        tenantId: "tenant-1",
        tenantSlug: "immigration-workspace-demo",
        tenantName: "Immigration Workspace Demo",
        brandName: "Immigration Workspace Demo",
        presetKey: "immigration_workspace_accelerator_v1",
        enabledPages: [
          "directory",
          "fleet",
          "requests",
          "results",
          "questionnaires",
          "smartIntakes",
          "ask",
          "rollout",
          "settings",
        ],
        shellPresetKey: "bfn_networking_shell",
        themePresetKey: "bfn_editorial",
        workspaceStructureKey: "immigration_reference_stack_v1",
        widgetSetKey: "immigration_workspace_matter_v2",
        documentsFilterCapabilityPresetKey: "immigration_workspace_default_v1",
        terminologyProfileKey: "immigration_workspace_bracketed_v1",
        intakeMappingProfileKey: "bfn_founder_intake_v1",
        sourceMappingProfileKey: "bfn_airtable_founder_intake_v1",
        notificationPresetKey: "bfn_founder_notifications_v1",
        publicRouteStyle: "default_host",
        securityProfile: "sensitive_documents",
        directoryAccessPolicy: "member_or_portal_holder",
        preset: {
          key: "immigration_workspace_accelerator_v1",
          name: "Immigration Workspace",
          enabledPages: [
            "directory",
            "fleet",
            "requests",
            "results",
            "questionnaires",
            "smartIntakes",
            "ask",
            "rollout",
            "settings",
          ],
          themePresetKey: "bfn_editorial",
          shellPresetKey: "bfn_networking_shell",
          workspaceStructureKey: "immigration_reference_stack_v1",
          widgetSetKey: "immigration_workspace_matter_v2",
          documentsFilterCapabilityPresetKey: "immigration_workspace_default_v1",
          terminologyProfileKey: "immigration_workspace_bracketed_v1",
          intakeMappingProfileKey: "bfn_founder_intake_v1",
          sourceMappingProfileKey: "bfn_airtable_founder_intake_v1",
          notificationPresetKey: "bfn_founder_notifications_v1",
          capabilityPresetKey: "networking_default",
          securityProfile: "sensitive_documents",
          directoryAccessPolicy: "member_or_portal_holder",
          description: "Immigration Workspace",
        },
        paths: {
          founderIntake: "/founder-intake",
          directory: "/directory",
          dashboard: "/immigration-workspace-demo/dashboard",
          campaigns: "/immigration-workspace-demo/dashboard/campaigns",
        },
      } : args.productConfig,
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
      documents: args?.documents ?? [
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
        {
          id: "doc-2",
          personId: "person-1",
          requestId: "request-2",
          label: "Bank statement",
          classification: "financial_proof",
          uploadStatus: "uploaded",
          reviewStatus: "review_needed",
          verificationStatus: "pending",
          processingOutcome: "needs_review",
          fileName: "bank-statement.pdf",
          storagePath: "engagements/matter-1/documents/bank-statement.pdf",
          expiresAt: null,
        },
      ],
      appointments: [],
      reviewTasks: [],
      activity: [],
      cards: [],
      drillTargets: {},
      stageCatalog: [],
      stageSummary: {
        completedCount: 1,
        totalCount: 3,
        activeLabel: "Profile preparation",
      },
    },
  } as unknown as ImmigrationWorkspacePublicSnapshot;
}

describe("immigration documents widget adapter", () => {
  it("builds secure immigration document hrefs and preserves document metadata", () => {
    const widget = buildImmigrationDocumentsWidget({
      snapshot: buildSnapshot(),
      slug: "priya-singh-immigration-workspace",
      token: "share-token-123",
      invite: "invite-token-456",
    });

    expect(widget.defaultState.items).toHaveLength(2);
    const passportItem = widget.defaultState.items.find((item) => item.label === "Passport");
    const reviewItem = widget.defaultState.items.find((item) => item.label === "Bank statement");
    expect(passportItem?.href).toContain("/api/i/portal/priya-singh-immigration-workspace/profile/document-access");
    expect(passportItem?.href).toContain("path=engagements%2Fmatter-1%2Fdocuments%2Fpassport.pdf");
    expect(passportItem?.href).toContain("token=share-token-123");
    expect(passportItem?.href).toContain("invite=invite-token-456");
    expect(passportItem?.documentClassification).toBe("passport");
    expect(passportItem?.description).toContain("Priya Singh");
    expect(reviewItem?.description).toContain("Review needed");
    expect(widget.defaultState.explorer.filterOptions.map((option) => option.id)).toEqual(["all", "pdfs", "docs"]);
  });

  it("keeps the shared documents empty state when the immigration workspace has no live documents", () => {
    const widget = buildImmigrationDocumentsWidget({
      snapshot: buildSnapshot({
        documents: [],
      }),
      slug: "priya-singh-immigration-workspace",
    });

    expect(widget.defaultState.items).toHaveLength(0);
    expect(widget.defaultState.summary).toBe("No case documents have been uploaded yet.");
    expect(widget.drilldownState.sections[0]?.values[0]).toBe("No case documents have been uploaded yet.");
  });

  it("filters out placeholder document requirements that do not have a live uploaded file behind them", () => {
    const widget = buildImmigrationDocumentsWidget({
      snapshot: buildSnapshot({
        documents: [
          {
            id: "doc-placeholder",
            personId: "person-1",
            requestId: "request-1",
            label: "Police certificate",
            classification: "police_certificate",
            uploadStatus: "expected",
            reviewStatus: "pending",
            verificationStatus: "unverified",
            processingOutcome: null,
            fileName: null,
            storagePath: null,
            expiresAt: null,
          },
          {
            id: "doc-live",
            personId: "person-1",
            requestId: "request-2",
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
      }),
      slug: "priya-singh-immigration-workspace",
    });

    expect(widget.defaultState.items).toHaveLength(1);
    expect(widget.defaultState.items[0]?.label).toBe("Passport");
  });

  it("falls back to immigration filter segmentation when older snapshots are missing product config", () => {
    const widget = buildImmigrationDocumentsWidget({
      snapshot: buildSnapshot({
        productConfig: null,
      }),
      slug: "priya-singh-immigration-workspace",
    });

    expect(widget.defaultState.explorer.filterOptions.map((option) => option.id)).toEqual(["all", "pdfs", "docs"]);
  });

  it("honors custom document filter systems supplied through the immigration product config", () => {
    const widget = buildImmigrationDocumentsWidget({
      snapshot: buildSnapshot({
        productConfig: {
          ...buildSnapshot().template.productConfig!,
          documentsFilterSystem: {
            filters: [
              {
                id: "all",
                label: "All",
              },
              {
                id: "identity",
                label: "Identity",
                documentClassifications: ["passport"],
                indexTerms: ["passport", "identity"],
              },
            ],
          },
        },
      }),
      slug: "priya-singh-immigration-workspace",
    });

    expect(widget.defaultState.explorer.filterOptions.map((option) => option.id)).toEqual(["all", "identity"]);
    expect(widget.defaultState.explorer.filterOptions[1]).toMatchObject({
      id: "identity",
      label: "Identity",
      count: 1,
      documentClassifications: ["passport"],
      indexTerms: ["passport", "identity"],
    });
  });

  it("can scope live documents to the selected family member", () => {
    const widget = buildImmigrationDocumentsWidget({
      snapshot: buildSnapshot({
        documents: [
          {
            id: "doc-priya",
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
            id: "doc-spouse",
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
        ],
      }),
      slug: "priya-singh-immigration-workspace",
      personId: "person-2",
    });

    expect(widget.defaultState.items.map((item) => item.label)).toEqual(["Amit passport"]);
  });

  it("can show all members in folder-like document labels when the matter is widened", () => {
    const snapshot = buildSnapshot({
      documents: [
        {
          id: "doc-priya",
          personId: "person-1",
          requestId: "request-1",
          label: "Passport",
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
          id: "doc-spouse",
          personId: "person-2",
          requestId: "request-2",
          label: "Passport",
          classification: "passport",
          uploadStatus: "uploaded",
          reviewStatus: "approved",
          verificationStatus: "verified",
          processingOutcome: "accepted",
          fileName: "amit-passport.pdf",
          storagePath: "engagements/matter-1/documents/amit-passport.pdf",
          expiresAt: null,
        },
      ],
    });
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

    const widget = buildImmigrationDocumentsWidget({
      snapshot,
      slug: "priya-singh-immigration-workspace",
      personId: null,
    });

    expect(widget.defaultState.items.map((item) => item.label)).toEqual([
      "Amit Singh / Passport",
      "Priya Singh / Passport",
    ]);
  });

  it("treats generated form preview artifacts like main workspace documents", () => {
    const widget = buildImmigrationDocumentsWidget({
      snapshot: buildSnapshot({
        documents: [
          {
            id: "generated-preview:output-1",
            personId: "person-1",
            requestId: "request-form-1",
            personLabel: "Priya Singh",
            requestTitle: "Generate IMM 5562",
            label: "IMM 5562 official preview page 1",
            classification: "immigration_form",
            uploadStatus: "uploaded",
            reviewStatus: "approved",
            verificationStatus: "verified",
            processingOutcome: "accepted",
            fileName: "imm5562e-preview-page-1.png",
            storagePath: "engagements/portal-1/smart-intakes/render-runs/run-1/field_write_preview-imm5562e-preview-page-1.png",
            expiresAt: null,
            uploadedVia: "generated_preview",
            updatedAt: "2026-05-08T17:10:00.000Z",
          },
        ],
      }),
      slug: "priya-singh-immigration-workspace",
      token: "share-token-123",
      invite: "invite-token-456",
    });

    expect(widget.defaultState.items).toHaveLength(1);
    expect(widget.defaultState.items[0]).toMatchObject({
      label: "IMM 5562 official preview page 1",
      documentClassification: "immigration_form",
      contentType: "image/png",
    });
    expect(widget.defaultState.items[0]?.description).toContain("Generated preview");
    expect(widget.defaultState.items[0]?.href).toContain("/api/i/portal/priya-singh-immigration-workspace/profile/document-access");
    expect(widget.defaultState.items[0]?.href).toContain("field_write_preview-imm5562e-preview-page-1.png");
  });
});
