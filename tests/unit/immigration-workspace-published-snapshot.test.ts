import { describe, expect, it } from "vitest";
import { resolveAcceleratorTenantProductConfig } from "@/lib/accelerator/productization";
import { STARTUP_PORTFOLIO_TEMPLATE } from "@/lib/accelerator/templates";
import {
  buildImmigrationWorkspacePublishedDescriptor,
  parseImmigrationWorkspacePublishedDescriptor,
  isImmigrationWorkspacePublicSnapshot,
} from "@/lib/immigration/workspace/published-snapshot";

describe("immigration workspace published snapshot", () => {
  it("builds and parses the v2 descriptor", () => {
    const descriptor = buildImmigrationWorkspacePublishedDescriptor({
      publishedAt: "2026-05-10T12:00:00.000Z",
      claimEmail: "client@example.com",
      portalName: "Global Bridge Immigration Workspace",
      clientName: "Sora Health",
      ownerName: "Naomi Clarke",
      template: {
        tenantId: "tenant-1",
        templateId: "template-1",
        versionId: "version-1",
        slug: "startup_portfolio",
        ref: "startup_portfolio",
        name: "Immigration Workspace",
        summary: "Matter-native portal",
        version: 1,
        draft: STARTUP_PORTFOLIO_TEMPLATE,
        productConfig: resolveAcceleratorTenantProductConfig({
          id: "tenant-1",
          slug: "global-bridge",
          name: "Global Bridge Immigration Workspace",
          metadata: {
            accelerator: {
              product: {
                presetKey: "immigration_workspace_accelerator_v1",
              },
            },
          },
          settings: null,
        }),
      },
    });

    expect(parseImmigrationWorkspacePublishedDescriptor(descriptor)).toMatchObject({
      runtimeFamily: "immigration",
      vertical: "immigration_workspace",
      snapshotKind: "immigration_workspace_v2",
      claimEmail: "client@example.com",
      portalSummary: {
        portalName: "Global Bridge Immigration Workspace",
        clientName: "Sora Health",
        ownerName: "Naomi Clarke",
      },
      template: {
        id: "template-1",
        versionId: "version-1",
        slug: "startup_portfolio",
        ref: "startup_portfolio",
        name: "Immigration Workspace",
        productConfig: {
          workspaceStructureKey: "immigration_reference_stack_v1",
          widgetSetKey: "immigration_workspace_matter_v2",
        },
      },
    });
  });

  it("recognizes public snapshots with attached workspace data", () => {
    const descriptor = buildImmigrationWorkspacePublishedDescriptor({
      template: {
        tenantId: "tenant-1",
        templateId: "template-1",
        versionId: "version-1",
        slug: "startup_portfolio",
        ref: "startup_portfolio",
        name: "Immigration Workspace",
        summary: null,
        version: 1,
        draft: STARTUP_PORTFOLIO_TEMPLATE,
        productConfig: null,
      },
    });

    const snapshot = {
      ...descriptor,
      workspace: {
        matter: {
          id: "matter-1",
          displayName: "Global Bridge Immigration Workspace",
          clientName: "Sora Health",
          matterType: "Permanent residence case",
          pathway: "Express Entry",
          stream: "Federal Skilled Worker",
          fileNumber: "CA-ENGACC",
          jurisdiction: "Canada",
          currentMacroStage: "assessment",
          currentStage: "eligibility_assessment",
          riskStatus: "watching",
          verificationStatus: "in_review",
          deadlineAt: null,
          summary: "Matter summary.",
        },
        currentFamilyMemberId: null,
        people: [],
        requests: [],
        documents: [],
        appointments: [],
        reviewTasks: [],
        activity: [],
        cards: [],
        drillTargets: {},
        stageCatalog: [],
        stageSummary: {
          completedCount: 0,
          totalCount: 0,
          activeLabel: "Eligibility assessment",
        },
      },
    };

    expect(isImmigrationWorkspacePublicSnapshot(snapshot)).toBe(true);
  });
});
