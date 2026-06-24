import { readdirSync, readFileSync } from "fs";
import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { SolutionDesignEditorCanvas } from "@/components/dashboard/accelerator/solutions-builder/SolutionDesignEditorPrimitives";
import { SolutionDesignPreviewPanel } from "@/components/dashboard/accelerator/solutions-builder/SolutionDesignPreviewPrimitives";
import { SolutionTokenizedText } from "@/components/dashboard/accelerator/solutions-builder/SolutionTokenizedText";
import { SolutionMetricContractsWorkspace } from "@/components/dashboard/accelerator/solutions-builder/SolutionMetricContractsWorkspace";
import {
  buildReleaseProvisioningModelFromResult,
  SolutionReleaseReviewWorkspace,
  type PublishReleaseProvisioningResult,
} from "@/components/dashboard/accelerator/solutions-builder/SolutionReleaseReviewWorkspace";
import { SolutionSourceSetupPanel } from "@/components/dashboard/accelerator/solutions-builder/SolutionSourceSetupPanel";
import { AcceleratorSolutionsWorkspacePageView } from "@/components/dashboard/accelerator/workspace-pages/AcceleratorSolutionsWorkspacePageView";
import {
  buildClientPortalSolutionDraft,
  serializeClientPortalSolutionDraftForEditor,
} from "@/lib/accelerator/solutions/client-portal-service";
import {
  buildPortalBlockRuntimeLanguage,
  buildPortalBlockRuntimeLanguageReaderContract,
  buildPortalBlockRuntimeLanguageManifest,
  compilePortalBlockRuntimeLanguage,
  parsePortalBlockRuntimeLanguage,
  serializePortalBlockRuntimeLanguage,
} from "@/lib/accelerator/portal-builder/block-runtime-language";
import { publishPortalBlueprint } from "@/lib/accelerator/portal-builder/runtime";
import { buildAcceleratorReleaseGraph } from "@/lib/accelerator/state-engine/release-graph";
import {
  buildSuperAdminTemplateMetadata,
  resolveSuperAdminSolutionTemplate,
} from "@/lib/accelerator/platform/super-admin-solution-template-catalog";
import { assertSuperAdminSolutionTemplateContracts } from "@/lib/accelerator/platform/super-admin-solution-template-audit";
import { buildSuperAdminSolutionDraftRequestBody } from "@/lib/accelerator/platform/super-admin-solutions-ui-model";
import { buildSolutionPortalBlockDesignerState } from "@/lib/accelerator/workspace-pages/solution-design-model";
import { buildAcceleratorSolutionsWorkspacePageData } from "@/lib/accelerator/workspace-pages/solutions-data";
import {
  buildAvailableWidgetRows,
  buildSolutionsWorkspaceBackendState,
} from "@/lib/accelerator/workspace-pages/solutions-shared";

describe("accelerator operator solution workspace UI", () => {
  it("models the real Temporal provisioning result with app, artifact, portal, access, and sync facts", () => {
    const result: PublishReleaseProvisioningResult = {
      generatedAppHref: "/app/portal/portal_live?releaseId=release_live",
      generatedAppUrl: "http://lvh.me:3000/app/portal/portal_live?releaseId=release_live",
      tenantPortal: {
        name: null,
        phase: "published",
        portalId: "portal_live",
        slug: "live-portal",
        url: "https://live-portal.example.com",
      },
      portalInstance: {
        blueprintReleaseId: "release_live",
        portalId: "portal_live",
        portalInstanceId: "portal_instance_live",
        runtimeState: "active",
        selectedUserCount: 3,
      },
      portalApp: {
        appId: "portal_app_live",
        blueprintReleaseId: "release_live",
        ingestionPrimitive: "accelerator.source.capture",
        selectedUserCount: 3,
        setupPrimitive: "accelerator.portal.instantiate_solution",
      },
      temporal: {
        workflowId: "accelerator.workflow.portal_app_provisioning:live",
        runId: "run-live",
        workflowType: "accelerator.workflow.portal_app_provisioning",
        taskQueue: "accelerator-primitives",
      },
      dataSources: [{
        configuredBy: "operator",
        connectionState: "connected",
        connectorAuthMode: "oauth",
        connectorId: "airtable",
        credentialsRef: "vault://airtable/live",
        displayName: "Airtable live",
        intakeBlockStringHash: "hash-live",
        intakeContractId: "contract-live",
        intakePlanId: "plan-live",
        intakeQuestionnaireId: "questionnaire-live",
        intakeRequestBlockId: "request-live",
        instantiationRequirementId: "requirement-live",
        mappingId: "mapping-live",
        sourceKind: "airtable",
        sourceRef: "airtable://base/live",
        widgetRequirementCount: 4,
      }],
      packageArtifact: {
        archiveByteLength: 2048,
        archiveMediaType: "application/zip",
        archiveSha256: "sha256-live",
        artifactId: "artifact-live",
        objectStoreKey: "accelerator/artifact-live.zip",
        objectStoreUri: "file:///var/accelerator/artifact-live.zip",
        storageProvider: "filesystem",
        storageStatus: "stored",
      },
      memberAccess: {
        failedCount: 0,
        invitationCount: 3,
        jobResults: [{
          accessJobId: "access-live-1",
          jobKind: "membership",
          targetUserId: "member-live-1",
          status: "completed",
          reason: null,
        }],
        membershipCount: 3,
        mode: "activated",
        productionReady: true,
        relationshipTupleCount: 3,
        skippedCount: 0,
      },
      negationAudit: {
        blockingWeaknesses: [],
        productionReady: true,
      },
      sharedWidgetSync: {
        jobs: [{ syncJobId: "sync-live", widgetId: "documents", instanceId: "documents-1", status: "pending" }],
        persistedCounts: {
          artifacts: 1,
          memberAccessJobs: 9,
          sharedWidgetSyncJobs: 1,
        },
        result: {
          queuedAt: "2026-05-16T13:21:00.000Z",
          queuedWidgetCount: 2,
        },
        status: "queued",
      },
    };

    const model = buildReleaseProvisioningModelFromResult(result);
    const factLabels = model.facts.map((fact) => fact.label);

    expect(factLabels).toEqual(expect.arrayContaining([
      "App URL",
      "Tenant portal",
      "Portal instance",
      "Portal app",
      "Package artifact",
      "Artifact URI",
      "Member access",
      "Member access jobs",
      "Sync status",
      "Widget sync jobs",
    ]));
    expect(model.facts.find((fact) => fact.label === "Tenant portal")?.value).toContain("portal_live");
    expect(model.facts.find((fact) => fact.label === "Portal app")?.value).toContain("accelerator.source.capture");
    expect(model.facts.find((fact) => fact.label === "Package artifact")?.value).toContain("stored via filesystem");
    expect(model.facts.find((fact) => fact.label === "Member access")?.value).toContain("ready");
    expect(model.facts.find((fact) => fact.label === "Member access jobs")?.value).toContain("1 members");
    expect(model.facts.find((fact) => fact.label === "Sync status")?.value).toContain("queued");
    expect(model.facts.find((fact) => fact.label === "Widget sync jobs")?.value).toContain("1 widgets");
  });

  it("renders source setup as the operator surface for questionnaire intake and external bindings", () => {
    const widgets = buildAvailableWidgetRows();
    const draft = buildClientPortalSolutionDraft({
      actorUserId: "operator@example.com",
      sourceKinds: ["airtable"],
      tenantId: "tenant-bfn",
    });
    const solution = serializeClientPortalSolutionDraftForEditor(draft);
    const builder = buildSolutionPortalBlockDesignerState({
      solution,
      tenantName: "BFN UofT",
      widgets,
    });
    const html = renderToStaticMarkup(createElement(SolutionSourceSetupPanel, {
      builder,
      busy: false,
      onClose: () => undefined,
      onSave: () => undefined,
      selectedSourceMappingId: solution.sourceMappings[0]?.mappingId ?? null,
      solution,
      tenantSlug: "bfn-uoft",
    }));

    expect(html).toContain("Source questionnaire");
    expect(html).toContain("Portal blocks");
    expect(html).toContain("Airtable intake");
    expect(html).toContain("Embedded request mini-form");
    expect(html).toContain("Airtable");
    expect(html).not.toContain("Source ref");
    expect(html).not.toContain("Credential ref");
    expect(html).not.toContain("qblk:v1:");
    expect(html).toContain("Save changes");
  });

  it("renders the backend-backed Super Admin solutions table surface without the removed mock builder", () => {
    const data = buildAcceleratorSolutionsWorkspacePageData({
      actorId: "operator@example.com",
      generatedAt: "2026-05-16T00:00:00.000Z",
      tenantId: "tenant-bfn",
      tenantName: "BFN UofT",
      tenantSlug: "bfn-uoft",
    });

    const html = renderToStaticMarkup(createElement(AcceleratorSolutionsWorkspacePageView, { data }));

    expect(data.solutionsHref).toBe("/admin/accelerator/solutions?tenantSlug=bfn-uoft");
	    expect(data.gateAudits.find((gate) => gate.gateId === "phase-6")).toMatchObject({
	      status: "blocked",
	      evidence: expect.stringContaining("signed caller authorization"),
	    });
    expect((data.sourceWirings as readonly { requiresSourceEventBeforeObjectWrite: boolean }[])
      .every((wiring) => wiring.requiresSourceEventBeforeObjectWrite)).toBe(true);
    expect(data.clientPortal.availableWidgets.length).toBeGreaterThan(0);
    expect(data.backend.primitiveMap.map((entry) => entry.primitive)).toContain("accelerator.solution.create_draft");
    expect(data.backend.primitiveMap.map((entry) => entry.primitive)).toContain(
      "accelerator.portal.block.configure -> accelerator.portal.blueprint_update",
    );
    expect(data.backend.primitiveMap.map((entry) => entry.primitive)).toContain(
      "accelerator.solution.publish_release -> accelerator.portal.instantiate_solution",
    );
    expect(html).toContain("Superadmin");
    expect(html).toContain("Accelerator");
    expect(html).toContain("operator@example.com");
    expect(html).toContain("Solutions");
    expect(html).toContain("Templates, tenant bindings, and instantiation runs");
    expect(html).toContain("New solution");
    expect(html).toContain("Import");
    expect(html).toContain("Open navigation");
    expect(html).toContain("min-width:860px");
    expect(html).toContain("No solutions match this view");
    expect(html).not.toContain("Templates, tenant bindings, and instantiation runs for BFN UofT");
    expect(html).not.toContain("Mock builder removed");
    expect(html).not.toContain("Green route shell");
    expect(html).not.toContain("Static portal builder canvas");
    expect(html).not.toContain("Operator production solution builder");
    expect(html).not.toContain("Portal builder");
    expect(html).not.toContain("Responsive canvas");
    expect(html).not.toContain("Release center");
    expect(html).not.toContain("#F4F7F3");
    expect(html).not.toContain("#173A2A");
    expect(html).not.toContain("#102218");
  });

  it("enforces the negation engineer decomposition rule for Solutions workspace files", () => {
    const files = [
      ...listTopLevelSourceFiles("src/components/dashboard/accelerator/solutions-builder"),
      ...listTopLevelSourceFiles("src/components/dashboard/accelerator/ui")
        .filter((file) => file.includes("AcceleratorWorkspace")),
      "src/components/dashboard/accelerator/workspace-pages/AcceleratorSolutionDesignWorkspacePageView.tsx",
      "src/lib/accelerator/workspace-pages/solutions-data.ts",
      "src/lib/accelerator/workspace-pages/solution-design-data.ts",
      "src/lib/accelerator/workspace-pages/solutions-shared.ts",
    ];

    for (const file of files) {
      expect(readFileSync(file, "utf8").split("\n").length, `${file} must stay under 350 lines`).toBeLessThanOrEqual(350);
    }

    const dashboardSource = readFileSync(
      "src/components/dashboard/accelerator/solutions-builder/SuperAdminSolutionsDashboard.tsx",
      "utf8",
    );
    expect(dashboardSource).toContain("CreateSolutionDialog");
    expect(dashboardSource).toContain("AcceleratorWorkspaceIndexTableSurface");
    expect(dashboardSource).toContain("AcceleratorWorkspaceDashboardShell");
    expect(dashboardSource).toContain("AcceleratorWorkspaceTopbar");
    expect(dashboardSource).toContain("AcceleratorWorkspaceMobileNavigationButton");
    expect(dashboardSource).toContain("buildSuperAdminSolutionsTopbarModel");
    expect(dashboardSource).toContain("buildSuperAdminSolutionsPageHeaderModel");
    expect(dashboardSource).toContain("buildSuperAdminSolutionsTableModel");
    expect(dashboardSource).not.toContain("SolutionsDashboardHeader");
    expect(dashboardSource).not.toContain("SolutionsDashboardTable");
    expect(dashboardSource).not.toContain("AcceleratorWorkspaceTableRow");
    expect(dashboardSource).not.toContain("AcceleratorWorkspaceTemplateCard");

    const indexSurfaceSource = readFileSync(
      "src/components/dashboard/accelerator/ui/AcceleratorWorkspaceIndexTableSurface.tsx",
      "utf8",
    );
    expect(indexSurfaceSource).toContain("AcceleratorWorkspacePageHeader");
    expect(indexSurfaceSource).toContain("AcceleratorWorkspaceActionButton");
    expect(indexSurfaceSource).toContain("AcceleratorWorkspaceTableControls");
    expect(indexSurfaceSource).toContain("AcceleratorWorkspaceEntityDataTable");
    expect(indexSurfaceSource).toContain("AcceleratorWorkspaceIndexTableSurfaceModel");
    expect(indexSurfaceSource).not.toContain("Solutions");
    expect(indexSurfaceSource).not.toContain("SuperAdmin");

    const sidebarSource = readFileSync(
      "src/components/dashboard/accelerator/solutions-builder/SuperAdminSolutionsDashboardSidebar.tsx",
      "utf8",
    );
    expect(sidebarSource).toContain("AcceleratorWorkspaceSuperAdminSidebar");
    expect(sidebarSource).toContain("buildSuperAdminSolutionsNavigationModel");
    expect(sidebarSource).not.toContain("groups={[");
    expect(sidebarSource).not.toContain("lucide-react");
    expect(sidebarSource).not.toContain("className=");

    const superAdminSidebarSource = readFileSync(
      "src/components/dashboard/accelerator/ui/AcceleratorWorkspaceSuperAdminSidebar.tsx",
      "utf8",
    );
    expect(superAdminSidebarSource).toContain("SuperAdminNavigationModel");
    expect(superAdminSidebarSource).toContain("AcceleratorWorkspaceReferenceSidebar");

    const superAdminNavigationSource = readFileSync(
      "src/lib/accelerator/platform/super-admin-navigation.ts",
      "utf8",
    );
    expect(superAdminNavigationSource).toContain("buildSuperAdminSolutionsNavigationModel");
    expect(superAdminNavigationSource).not.toContain("lucide-react");
    expect(superAdminNavigationSource).not.toContain("<");

    const entityTablePrimitiveSource = readFileSync(
      "src/components/dashboard/accelerator/ui/AcceleratorWorkspaceEntityDataTable.tsx",
      "utf8",
    );
    expect(entityTablePrimitiveSource).toContain("AcceleratorWorkspaceEntityTableModel");
    expect(entityTablePrimitiveSource).toContain("AcceleratorWorkspaceTableEntity");
    expect(entityTablePrimitiveSource).toContain("renderStatus");

    const indexPrimitiveModelSource = readFileSync(
      "src/lib/accelerator/workspace-index-primitives.ts",
      "utf8",
    );
    expect(indexPrimitiveModelSource).toContain("AcceleratorWorkspaceIndexTableSurfaceModel");
    expect(indexPrimitiveModelSource).not.toContain("Solutions");
    expect(indexPrimitiveModelSource).not.toContain("SuperAdmin");

    const dialogSource = readFileSync(
      "src/components/dashboard/accelerator/solutions-builder/CreateSolutionDialog.tsx",
      "utf8",
    );
    expect(dialogSource).toContain("buildCreateSolutionDialogModel");
    expect(dialogSource).toContain("buildCreateSolutionDialogSeed");
    expect(dialogSource).not.toContain("Member portfolio");
    expect(dialogSource).not.toContain("Client engagement");
    expect(dialogSource).not.toContain("Start from template");
    const dialogPartsSource = readFileSync(
      "src/components/dashboard/accelerator/solutions-builder/CreateSolutionDialogParts.tsx",
      "utf8",
    );
    expect(dialogPartsSource).toContain("New demo tenant name");
    expect(dialogPartsSource).toContain("Demo tenant slug");
    expect(dialogPartsSource).not.toContain("New tenant name");

    const solutionsUiModelSource = readFileSync(
      "src/lib/accelerator/platform/super-admin-solutions-ui-model.ts",
      "utf8",
    );
    expect(solutionsUiModelSource).toContain("SUPER_ADMIN_SOLUTIONS_COLUMNS");
    expect(solutionsUiModelSource).toContain("SUPER_ADMIN_SOLUTION_TEMPLATES");
    expect(solutionsUiModelSource).toContain("buildSuperAdminSolutionDraftRequestBody");
    expect(solutionsUiModelSource).not.toContain("lucide-react");
    expect(solutionsUiModelSource).not.toContain(" from \"react\"");
    expect(solutionsUiModelSource).not.toContain("className=");
    expect(solutionsUiModelSource).not.toContain("</");

    const dialogPrimitiveSource = readFileSync(
      "src/components/dashboard/accelerator/ui/AcceleratorWorkspaceDialog.tsx",
      "utf8",
    );
    const workspaceTokenSource = readFileSync(
      "src/components/dashboard/accelerator/ui/AcceleratorWorkspaceTokens.ts",
      "utf8",
    );
    expect(dialogPrimitiveSource).toContain("workspaceDialogClassNames");
    expect(dialogPrimitiveSource).toContain("workspaceTemplateCardStyle");
    expect(workspaceTokenSource).toContain("max-w-[640px]");
    expect(workspaceTokenSource).toContain("min-h-[116px]");
    expect(dialogPrimitiveSource).not.toContain("max-w-[780px]");
    expect(dialogPrimitiveSource).not.toContain("min-h-[176px]");
    expect(dialogPrimitiveSource).not.toContain("text-[26px]");

    const designPageSource = readFileSync(
      "src/components/dashboard/accelerator/workspace-pages/AcceleratorSolutionDesignWorkspacePageView.tsx",
      "utf8",
    );
    const designClientSource = readFileSync(
      "src/components/dashboard/accelerator/solutions-builder/SolutionDesignWorkspaceClient.tsx",
      "utf8",
    );
    expect(designPageSource).toContain("SolutionDesignWorkspaceClient");
    expect(designClientSource).toContain("SolutionDesignEditorCanvas");
    expect(designClientSource).toContain("SolutionDesignPreviewPanel");
    expect(designPageSource).not.toContain("function BuilderField");
    expect(designPageSource).not.toContain("function PreviewCard");
  });

  it("keeps portal widget styling data-less and separate from runtime information", () => {
    const stylePrimitiveSource = readFileSync(
      "src/components/dashboard/accelerator/ui/AcceleratorWorkspaceWidgetStylePrimitives.ts",
      "utf8",
    );
    const widgetPreviewSource = readFileSync(
      "src/components/dashboard/accelerator/ui/AcceleratorWorkspaceWidgetPreview.tsx",
      "utf8",
    );
    const previewPanelSource = readFileSync(
      "src/components/dashboard/accelerator/solutions-builder/SolutionDesignPreviewPrimitives.tsx",
      "utf8",
    );
    const tokenInspectorSource = readFileSync(
      "src/components/dashboard/accelerator/solutions-builder/SolutionDesignTokenInspector.tsx",
      "utf8",
    );
    const widgetRegistrySource = readFileSync(
      "src/components/dashboard/accelerator/solutions-builder/SolutionDesignPortalWidgetRegistry.ts",
      "utf8",
    );
    const widgetAdapterSource = readFileSync(
      "src/components/dashboard/accelerator/solutions-builder/SolutionDesignPortalWidgetAdapters.tsx",
      "utf8",
    );
    const widgetSystemCardSource = readFileSync(
      "src/components/dashboard/accelerator/ui/portal-widget-system/card.tsx",
      "utf8",
    );
    const widgetSystemWorkspaceSource = readFileSync(
      "src/components/dashboard/accelerator/ui/portal-widget-system/workspace.tsx",
      "utf8",
    );
    const widgetSystemSidebarSource = readFileSync(
      "src/components/dashboard/accelerator/ui/portal-widget-system/sidebar.tsx",
      "utf8",
    );
    const builderTokenSource = readFileSync(
      "src/components/dashboard/accelerator/ui/AcceleratorWorkspaceBuilderTokens.ts",
      "utf8",
    );
    const rawReferenceSource = readFileSync(
      "docs/ACCELERATOR_PORTAL_EDITOR_SYSTEM_REFERENCE_RAW.html",
      "utf8",
    );

    expect(stylePrimitiveSource).toContain("workspaceWidgetCardClassName");
    expect(stylePrimitiveSource).toContain("workspaceWidgetIconClassName");
    expect(stylePrimitiveSource).not.toMatch(/ReactNode|createElement|lucide-react|sourceRows|blockRow|contractLanguage|temporalRoute|data-token/);
    expect(stylePrimitiveSource).not.toMatch(/datapack|workflow|projection|canon_bank|data_bank|accelerator\./);

    expect(widgetPreviewSource).toContain("workspaceWidgetCardClassName");
    expect(widgetPreviewSource).toContain("workspaceWidgetIconClassName");
    expect(widgetPreviewSource).not.toContain("workspaceWidgetToneClassNames");

    expect(previewPanelSource).toContain("SolutionDesignPortalWidgetCard");
    expect(previewPanelSource).toContain("SolutionDesignPortalWidgetWorkspace");
    expect(previewPanelSource).not.toContain("function PreviewWidgetBlock");
    expect(previewPanelSource).not.toContain("function PreviewWorkspaceRender");
    expect(tokenInspectorSource).toContain("sidebarSurfaceForPreviewBlock");
    expect(tokenInspectorSource).toContain("PortalWidgetSidebarSection");
    expect(tokenInspectorSource).not.toContain("function InspectorSection");
    expect(tokenInspectorSource).not.toContain("function ContractLine");

    expect(widgetRegistrySource).toContain("PortalWidgetSurfaceDefinition");
    expect(widgetRegistrySource).toContain("compact:");
    expect(widgetRegistrySource).toContain("sidebar:");
    expect(widgetRegistrySource).toContain("workspace:");
    expect(widgetRegistrySource).toContain("FOUNDER_DEFINITION");
    expect(widgetRegistrySource).toContain("{datapack.member.displayName} · {datapack.startup.name}");
    expect(widgetRegistrySource).toContain("title: \"{datapack.member.displayName}\"");
    expect(widgetRegistrySource).toContain("metaRows:");
    expect(widgetAdapterSource).toContain("buildPortalWidgetCompactDraft");
    expect(widgetAdapterSource).toContain("buildPortalWidgetWorkspaceModel");
    expect(widgetAdapterSource).toContain("buildPortalWidgetSidebarSurface");

    expect(widgetSystemCardSource).toContain("PortalWidgetCardMechanism");
    expect(widgetSystemCardSource).toContain("PortalFeatureWidgetCard");
    expect(widgetSystemWorkspaceSource).toContain("PortalWidgetWorkspaceMechanism");
    expect(widgetSystemSidebarSource).toContain("PortalWidgetSidebarSection");

    for (const source of [
      widgetPreviewSource,
      previewPanelSource,
      tokenInspectorSource,
      widgetSystemCardSource,
      widgetSystemWorkspaceSource,
      widgetSystemSidebarSource,
    ]) {
      expect(source).not.toMatch(/Good morning, Sarah|Sarah Rivera|Amara Okafor|Kina Health|Demo Tenant/);
      expect(source).not.toMatch(/\{datapack\.|\{workflow\.|\{projection\./);
    }

    expect(rawReferenceSource).toContain("grid-template-columns: repeat(4, 1fr)");
    expect(rawReferenceSource).toContain(".feature-card");
    expect(rawReferenceSource).toContain(".inspector");
    expect(builderTokenSource).toContain("gridDesktop: \"grid-cols-4\"");
    expect(builderTokenSource).toContain("rounded-[20px]");
    expect(builderTokenSource).toContain("featureAvatar");
    expect(builderTokenSource).toContain("workspaceHeader");

    const TokenizedText = SolutionTokenizedText as (props: {
      activeToken: string | null;
      children?: ReactNode;
      widgetId: string;
    }) => ReactNode;
    const tokenizedMarkup = renderToStaticMarkup(createElement(
      TokenizedText,
      { activeToken: null, widgetId: "founder_snapshot" },
      ["Good morning, ", "{datapack.member.firstName}"],
    ));
    expect(tokenizedMarkup).toContain("data-token=\"datapack.member.firstName\"");
  });

  it("makes the current Solutions page the seed for reusable workspace UI tokens", () => {
    const tokenSource = readFileSync(
      "src/components/dashboard/accelerator/ui/AcceleratorWorkspaceTokens.ts",
      "utf8",
    );
    expect(tokenSource).toContain("workspaceLayoutClassNames");
    expect(tokenSource).toContain("workspaceTopbarClassNames");
    expect(tokenSource).toContain("workspaceSidebarClassNames");
    expect(tokenSource).toContain("workspacePageHeaderClassNames");
    expect(tokenSource).toContain("workspaceActionButtonSizeClassNames");
    expect(tokenSource).toContain("workspaceTableToolbarClassNames");
    expect(tokenSource).toContain("workspaceTableClassNames");
    expect(tokenSource).toContain("workspaceDialogClassNames");
    expect(tokenSource).toContain("workspaceBadgeClassNames");

    const tokenizedPrimitiveFiles = [
      "src/components/dashboard/accelerator/ui/AcceleratorWorkspaceBadges.tsx",
      "src/components/dashboard/accelerator/ui/AcceleratorWorkspaceButtons.tsx",
      "src/components/dashboard/accelerator/ui/AcceleratorWorkspaceDialog.tsx",
      "src/components/dashboard/accelerator/ui/AcceleratorWorkspaceHeader.tsx",
      "src/components/dashboard/accelerator/ui/AcceleratorWorkspaceIndexTableSurface.tsx",
      "src/components/dashboard/accelerator/ui/AcceleratorWorkspaceLayout.tsx",
      "src/components/dashboard/accelerator/ui/AcceleratorWorkspaceSidebar.tsx",
      "src/components/dashboard/accelerator/ui/AcceleratorWorkspaceTable.tsx",
      "src/components/dashboard/accelerator/ui/AcceleratorWorkspaceTableToolbar.tsx",
    ];

    for (const file of tokenizedPrimitiveFiles) {
      const source = readFileSync(file, "utf8");
      expect(source, `${file} must import the Solutions seed token file`).toContain("AcceleratorWorkspaceTokens");
      expect(source, `${file} must not own raw Tailwind class strings`).not.toMatch(/className="[^"]+/);
      expect(source, `${file} must not own literal color tokens`).not.toMatch(/#[0-9A-Fa-f]{3,8}|rgba\(/);
    }

    const indexSurfaceSource = readFileSync(
      "src/components/dashboard/accelerator/ui/AcceleratorWorkspaceIndexTableSurface.tsx",
      "utf8",
    );
    expect(indexSurfaceSource).toContain("workspaceIndexSurfaceDefaults.searchPlaceholder");
    expect(indexSurfaceSource).not.toContain("\"Search\"");
  });

  it("keeps solution templates as real instantiation starter contracts", () => {
    const data = buildAcceleratorSolutionsWorkspacePageData({
      actorId: "operator@example.com",
      generatedAt: "2026-05-16T00:00:00.000Z",
      tenantId: "tenant-bfn",
      tenantName: "BFN UofT",
      tenantSlug: "bfn-uoft",
    });
    const honoreeTemplate = resolveSuperAdminSolutionTemplate("honoree_member_portfolio");
    const body = buildSuperAdminSolutionDraftRequestBody({
      data,
      input: {
        selectedWidgetIds: [...honoreeTemplate.widgetIds],
        solutionSlug: "honoree-member-portal",
        sourceKinds: [...honoreeTemplate.sourceKinds],
        templateIntent: honoreeTemplate.id,
        tenantSlug: "bfn-uoft",
        title: "Honoree member portal",
      },
    });

    expect(assertSuperAdminSolutionTemplateContracts()).toBe(true);
    expect(resolveSuperAdminSolutionTemplate("bfn_member_portfolio")).toMatchObject({
      objectClass: "member",
      portalKind: "member_portal",
      portalTemplateKey: "bfn.member_portfolio",
    });
    expect(honoreeTemplate).toMatchObject({
      objectClass: "honoree_member",
      portalKind: "member_portal",
      portalTemplateKey: "accelerator.honoree_member_portfolio",
    });
    expect(buildSuperAdminTemplateMetadata(honoreeTemplate)).toMatchObject({
      portalObjectClass: "honoree_member",
      portalTemplateKind: "member_portal",
      tenantPresetKey: "generic_accelerator",
    });
    expect(body).toMatchObject({
      objectClass: "honoree_member",
      solutionType: "member_portal",
      metadata: {
        portalTemplateKey: "accelerator.honoree_member_portfolio",
        templateIntent: "honoree_member_portfolio",
      },
    });
  });

  it("keeps backend-wired Solutions pages free of local styling", () => {
    const files = [
      "src/components/dashboard/accelerator/solutions-builder/CreateSolutionDialog.tsx",
      "src/components/dashboard/accelerator/solutions-builder/SolutionDesignEditorPrimitives.tsx",
      "src/components/dashboard/accelerator/solutions-builder/SolutionDesignPageHeader.tsx",
      "src/components/dashboard/accelerator/solutions-builder/SolutionDesignPreviewPrimitives.tsx",
      "src/components/dashboard/accelerator/solutions-builder/SolutionDesignWorkspaceClient.tsx",
      "src/components/dashboard/accelerator/solutions-builder/SolutionMetricContractsWorkspace.tsx",
      "src/components/dashboard/accelerator/solutions-builder/SolutionReleaseReviewWorkspace.tsx",
      "src/components/dashboard/accelerator/solutions-builder/SuperAdminSolutionsDashboard.tsx",
      "src/components/dashboard/accelerator/solutions-builder/SuperAdminSolutionsDashboardSidebar.tsx",
      "src/components/dashboard/accelerator/workspace-pages/AcceleratorSolutionDesignWorkspacePageView.tsx",
    ];

    for (const file of files) {
      const source = readFileSync(file, "utf8");
      expect(source, `${file} must compose workspace primitives instead of local className styles`).not.toContain("className=");
      expect(source, `${file} must not own inline style props`).not.toContain("style=");
      expect(source, `${file} must not own literal color tokens`).not.toMatch(/#[0-9A-Fa-f]{3,6}/);
    }
  });

  it("keeps Super Admin client surfaces out of server-only Solutions loaders", () => {
    const files = [
      "src/components/dashboard/accelerator/solutions-builder/CreateSolutionDialog.tsx",
      "src/components/dashboard/accelerator/solutions-builder/SolutionDesignEditorPrimitives.tsx",
      "src/components/dashboard/accelerator/solutions-builder/SolutionDesignPreviewPrimitives.tsx",
      "src/components/dashboard/accelerator/solutions-builder/SolutionDesignWorkspaceClient.tsx",
      "src/components/dashboard/accelerator/solutions-builder/SolutionMetricContractsWorkspace.tsx",
      "src/components/dashboard/accelerator/solutions-builder/SolutionReleaseReviewWorkspace.tsx",
      "src/components/dashboard/accelerator/solutions-builder/SuperAdminSolutionsDashboard.tsx",
      "src/components/dashboard/accelerator/solutions-builder/SuperAdminSolutionsDashboardSidebar.tsx",
      "src/lib/accelerator/platform/super-admin-solutions-ui-model.ts",
      "src/components/dashboard/accelerator/workspace-pages/AcceleratorSolutionsWorkspacePageView.tsx",
      "src/components/dashboard/accelerator/workspace-pages/AcceleratorSolutionDesignWorkspacePageView.tsx",
      "src/lib/accelerator/workspace-pages/solution-design-model.ts",
    ];

    for (const file of files) {
      const source = readFileSync(file, "utf8");
      expect(source, `${file} must import client DTOs, not server loaders`).not.toContain("workspace-pages/solutions-data");
      expect(source, `${file} must import client DTOs, not server loaders`).not.toContain("workspace-pages/solution-design-data");
      expect(source, `${file} must not pull portal-builder runtime into the client`).not.toContain("workspace-pages/solutions-shared");
      expect(source, `${file} must use the explicit DTO contract`).toContain("solutions-client-contracts");
    }
  });

  it("compiles portal block runtime language as an instantiation primitive contract", () => {
    const language = buildPortalBlockRuntimeLanguage({
      actionPrimitiveIds: ["accelerator.request.create"],
      mappingMode: "direct",
      projectionPrimitiveId: "accelerator.projection.materialize_outbox",
      runtimeKind: "action_workflow",
      sourceBindingKind: "airtable",
      widgetId: "founder.profile",
    });
    const parsed = parsePortalBlockRuntimeLanguage(language.runtime_dsl);
    const compiled = compilePortalBlockRuntimeLanguage(parsed, language.language_hash);
    const readerContract = buildPortalBlockRuntimeLanguageReaderContract(language);

    expect(parsed).toMatchObject({
      action: "action.accelerator.request.create",
      data_bank: "data_bank.workflow.direct",
      input: "input.airtable",
      projection_runtime: "runtime.temporal.action",
      render: "render.founder.profile",
      widget: "founder.profile",
    });
    expect(parsed.render_surfaces.join(",")).toBe("compact,sidebar,workspace");
    expect(parsed.subblocks.map((subblock) => subblock.id)).toContain("experience");
    expect(parsed.subblocks).toContainEqual(expect.objectContaining({
      id: "experience.role",
      parent: "experience",
      path: "founder.profile.experience.role",
      token_root: "datapack.founder.experience[].role",
    }));
    expect(language.runtime_dsl).toContain("subblock.experience");
    expect(language.runtime_dsl).toContain("subblock.experience.role parent experience path founder.profile.experience.role");
    expect(serializePortalBlockRuntimeLanguage(parsed)).toBe(language.runtime_dsl);
    expect(compiled).toMatchObject({
      instantiationPrimitiveId: "accelerator.portal.instantiate_solution",
      materializeProjectionPrimitiveId: "accelerator.projection.materialize_outbox",
      readRuntimeSnapshotPrimitiveId: "accelerator.snapshot.read_runtime",
      releaseGraphNodeType: "widget_runtime_contract",
      temporalWorkflowType: "accelerator.workflow.source_event_ingestion",
    });
    expect(readerContract).toMatchObject({
      dataEngineRead: "accelerator.data_engine.read_runtime_language",
      instantiationPrimitive: "accelerator.portal.instantiate_solution",
      latentAiMcpResource: "mcp.accelerator.portal_runtime_language",
      portalPrimitiveRead: "accelerator.portal.read_widget_runtime_language",
      widget: "founder.profile",
    });
    expect(readerContract.surfaces.join(",")).toBe("compact,sidebar,workspace");
    expect(readerContract.subblocks.length).toBeGreaterThan(0);
    expect(() => parsePortalBlockRuntimeLanguage("widget.bad { render render.bad.compact; }")).toThrow();
  });

  it("ties every visible block row to one primitive widget contract", () => {
    const draft = buildClientPortalSolutionDraft({
      actorUserId: "operator@example.com",
      generatedAt: "2026-05-16T00:00:00.000Z",
      selectedWidgetIds: ["venture_summary", "documents", "latest_activity"],
      solutionSlug: "mipad-network",
      sourceKinds: ["airtable", "document_workspace"],
      tenantId: "tenant-bfn",
    });
    const widgets = buildAvailableWidgetRows();
    const solution = serializeClientPortalSolutionDraftForEditor(draft);
    const builder = buildSolutionPortalBlockDesignerState({
      solution,
      tenantName: "MIPAD",
      widgets,
    });
    const contractLanguageManifest = buildPortalBlockRuntimeLanguageManifest({
      blockInstances: draft.blueprint.blockInstances,
      functionBindings: draft.functionBindings,
    });
    const publishedRuntime = publishPortalBlueprint({
      blueprint: draft.blueprint,
      functionBindings: draft.functionBindings,
      publishedAt: "2026-05-16T00:00:00.000Z",
      sourceMappings: draft.sourceMappings,
    });
    const releaseGraph = buildAcceleratorReleaseGraph({
      boundAt: "2026-05-16T00:00:00.000Z",
      input: {
        blueprint: draft.blueprint,
        blueprintRelease: publishedRuntime.release,
        connectorBindings: draft.connectorBindings,
        functionBindings: draft.functionBindings,
        instantiatedAt: "2026-05-16T00:00:00.000Z",
        portalId: "portal_mipad_network",
        solutionId: draft.solutionId,
        solutionSlug: draft.solutionSlug,
        sourceMappings: draft.sourceMappings,
      },
      portalId: "portal_mipad_network",
    });
    const runtimeContractNodes = releaseGraph.nodes.filter((node) => node.nodeType === "widget_runtime_contract");
    const html = renderToStaticMarkup(createElement(SolutionDesignEditorCanvas, { builder }));
    const previewHtml = renderToStaticMarkup(createElement(SolutionDesignPreviewPanel, {
      data: {
        availableWidgets: widgets,
        backend: buildSolutionsWorkspaceBackendState({ configured: true }),
        builder,
        designHref: "/admin/accelerator/solutions/mipad-network?tenantSlug=bfn-uoft",
        error: null,
        generatedAt: "2026-05-16T00:00:00.000Z",
        solution,
        solutionsHref: "/admin/accelerator/solutions?tenantSlug=bfn-uoft",
        stage: "design",
        stageHrefs: {
          contracts: "/admin/accelerator/solutions/mipad-network?tenantSlug=bfn-uoft&stage=contracts",
          design: "/admin/accelerator/solutions/mipad-network?tenantSlug=bfn-uoft",
          release: "/admin/accelerator/solutions/mipad-network?tenantSlug=bfn-uoft&stage=release",
        },
        tenantName: "MIPAD",
        tenantSlug: "bfn-uoft",
      },
      selectedWidgetId: "venture_summary",
      selection: {
        drilledToken: null,
        mode: "dashboard",
        widgetId: "venture_summary",
      },
      viewport: "tablet",
    }));
    const contractsHtml = renderToStaticMarkup(createElement(SolutionMetricContractsWorkspace, {
      data: {
        availableWidgets: widgets,
        backend: buildSolutionsWorkspaceBackendState({ configured: true }),
        builder,
        designHref: "/admin/accelerator/solutions/mipad-network?tenantSlug=bfn-uoft",
        error: null,
        generatedAt: "2026-05-16T00:00:00.000Z",
        solution,
        solutionsHref: "/admin/accelerator/solutions?tenantSlug=bfn-uoft",
        stage: "contracts",
        stageHrefs: {
          contracts: "/admin/accelerator/solutions/mipad-network?tenantSlug=bfn-uoft&stage=contracts",
          design: "/admin/accelerator/solutions/mipad-network?tenantSlug=bfn-uoft",
          release: "/admin/accelerator/solutions/mipad-network?tenantSlug=bfn-uoft&stage=release",
        },
        tenantName: "MIPAD",
        tenantSlug: "bfn-uoft",
      },
    }));
    const releaseHtml = renderToStaticMarkup(createElement(SolutionReleaseReviewWorkspace, {
      data: {
        availableWidgets: widgets,
        backend: buildSolutionsWorkspaceBackendState({ configured: true }),
        builder,
        designHref: "/admin/accelerator/solutions/mipad-network?tenantSlug=bfn-uoft",
        error: null,
        generatedAt: "2026-05-16T00:00:00.000Z",
        solution,
        solutionsHref: "/admin/accelerator/solutions?tenantSlug=bfn-uoft",
        stage: "release",
        stageHrefs: {
          contracts: "/admin/accelerator/solutions/mipad-network?tenantSlug=bfn-uoft&stage=contracts",
          design: "/admin/accelerator/solutions/mipad-network?tenantSlug=bfn-uoft",
          release: "/admin/accelerator/solutions/mipad-network?tenantSlug=bfn-uoft&stage=release",
        },
        tenantName: "MIPAD",
        tenantSlug: "bfn-uoft",
      },
    }));

    expect(builder.blockRows).toHaveLength(3);
    expect(builder.blockRows.every((block) => block.contractPrimitive.startsWith("accelerator."))).toBe(true);
    expect(builder.blockRows.every((block) => block.contractLanguage.input.startsWith("input."))).toBe(true);
    expect(builder.blockRows.every((block) => block.contractLanguage.data_bank.startsWith("data_bank."))).toBe(true);
    expect(builder.blockRows.every((block) => /^(projection|runtime)\./.test(block.contractLanguage.projection_runtime))).toBe(true);
    expect(builder.blockRows.every((block) => block.contractLanguage.render.startsWith("render."))).toBe(true);
    expect(builder.blockRows.every((block) => block.contractLanguage.action.startsWith("action.accelerator."))).toBe(true);
    expect(builder.blockRows.every((block) => block.contractLanguage.runtime_dsl.includes(`widget.${block.widgetId} {`))).toBe(true);
    expect(builder.blockRows.every((block) => block.contractLanguage.runtime_dsl.includes(`${block.contractLanguage.render}.compact + ${block.contractLanguage.render}.sidebar + ${block.contractLanguage.render}.workspace`))).toBe(true);
    expect(builder.blockRows.every((block) => block.contractLanguage.runtime_dsl.includes("subblock."))).toBe(true);
    expect(builder.blockRows.every((block) => block.contractLanguage.runtime_dsl.includes(" parent "))).toBe(true);
    expect(builder.blockRows.every((block) => block.contractLanguage.runtime_dsl.includes(" path "))).toBe(true);
    expect(builder.blockRows.every((block) => block.contractLanguage.runtime_dsl.includes(block.contractLanguage.canon_bank))).toBe(true);
    expect(builder.blockRows.every((block) => block.contractLanguage.schema === "accelerator.portal_block_runtime_language")).toBe(true);
    expect(builder.blockRows.every((block) => block.contractLanguage.version === 1)).toBe(true);
    expect(builder.blockRows.every((block) => block.contractLanguage.language_hash.length === 64)).toBe(true);
    expect(builder.blockRows.every((block) => block.contractLanguage.render_surfaces.join(",") === "compact,sidebar,workspace")).toBe(true);
    expect(builder.blockRows.every((block) => block.contractLanguage.subblocks.length > 0)).toBe(true);
    expect(builder.blockRows.every((block) => block.contractLanguage.compiled.instantiationPrimitiveId === "accelerator.portal.instantiate_solution")).toBe(true);
    expect(builder.blockRows.every((block) => block.contractLanguage.compiled.readRuntimeSnapshotPrimitiveId === "accelerator.snapshot.read_runtime")).toBe(true);
    expect(builder.blockRows.every((block) => block.contractLanguage.compiled.temporalWorkflowType === "accelerator.workflow.source_event_ingestion")).toBe(true);
    expect(contractLanguageManifest.manifest_hash).toHaveLength(64);
    expect(contractLanguageManifest.languages).toHaveLength(draft.blueprint.blockInstances.length);
    expect(publishedRuntime.release.contractLanguageManifestHash).toBe(contractLanguageManifest.manifest_hash);
    expect(releaseGraph.nodes.some((node) => (
      node.nodeType === "portal_blueprint_release"
        && node.metadata.contractLanguageManifestHash === contractLanguageManifest.manifest_hash
    ))).toBe(true);
    expect(runtimeContractNodes).toHaveLength(draft.blueprint.blockInstances.length);
    expect(runtimeContractNodes.every((node) => node.metadata.schema === "accelerator.portal_block_runtime_language")).toBe(true);
    expect(runtimeContractNodes.every((node) => node.metadata.compiled && typeof node.metadata.languageHash === "string")).toBe(true);
    expect(builder.blockRows.map((block) => block.contractLanguage.action)).not.toContain("action.none");
    expect(builder.blockRows.every((block) => block.contractLanguage.canon_bank.startsWith("canon_bank."))).toBe(true);
    expect(builder.blockRows.every((block) => block.contractLanguage.summary.includes(" -> "))).toBe(true);
    expect(builder.blockRows.every((block) => block.contractLanguage.summary.includes(block.contractLanguage.data_bank))).toBe(true);
    expect(builder.blockRows.every((block) => block.contractLanguage.summary.includes(block.contractLanguage.canon_bank))).toBe(true);
    expect(builder.blockRows.every((block) => block.contractLanguage.summary.includes("subblocks."))).toBe(true);
    expect(builder.previewBlocks.every((block) => block.gridCell.gridSystem === "accelerator.portal.grid_v1")).toBe(true);
    expect(builder.previewBlocks.every((block) => block.gridCell.contractLanguage.action.startsWith("action.accelerator."))).toBe(true);
    expect(builder.previewBlocks.map((block) => block.gridCell.spans.desktop)).toContain(2);
    expect(builder.previewBlocks.every((block) => block.gridCell.spans.desktop <= 4)).toBe(true);
    expect(builder.previewBlocks.every((block) => block.gridCell.spans.mobile >= 1)).toBe(true);
    expect(builder.metricContracts).toHaveLength(6);
    expect(builder.metricContracts.every((contract) => contract.primitive === "accelerator.solution.define_metrics")).toBe(true);
    expect(builder.metricContracts.every((contract) => contract.writesTo === "solution_metric_contracts")).toBe(true);
    expect(builder.metricContracts.map((contract) => contract.metricKey)).toEqual([
      "source_freshness",
      "projection_freshness",
      "document_coverage",
      "request_completion",
      "citation_accuracy",
      "operator_replay_rate",
    ]);
    expect(builder.runtimeRoutes.instantiatePrimitiveId).toBe("accelerator.portal.instantiate_solution");
    expect(builder.runtimeRoutes.readRuntimeSnapshotPrimitiveId).toBe("accelerator.snapshot.read_runtime");
    expect(builder.previewRun.previewRunId).toMatch(/^portal_builder_preview_/);
    expect(builder.previewRun.blueprintHash).toHaveLength(64);
    expect(builder.availableBlockRows.every((block) => block.contractPrimitive.startsWith("accelerator."))).toBe(true);
    expect(builder.availableBlockRows.every((block) => block.appCategory && block.appCategoryLabel)).toBe(true);
    expect(builder.availableBlockRows.every((block) => !("appManifest" in block))).toBe(true);
    expect(builder.blockRows.every((block) => !("appManifest" in block))).toBe(true);
    expect(html.match(/data-primitive-contract=/g)).toHaveLength(builder.blockRows.length);
    expect(html.match(/data-widget-library-contract=/g)).toHaveLength(builder.blockRows.length);
    expect(html).toContain("react_component_registry");
    expect(html).toContain("compact + sidebar + workspace");
    expect(html).toContain("accelerator.portal_block_runtime_language");
    expect(html).toContain("subblocks.");
    expect(html).toContain("input.airtable");
    expect(html).toContain("data_bank.datapack.direct");
    expect(previewHtml).toContain('data-portal-instantiation-primitive="accelerator.portal.instantiate_solution"');
    expect(previewHtml).toContain('data-runtime-snapshot-primitive="accelerator.snapshot.read_runtime"');
    expect(previewHtml).toContain("data-preview-run-id=\"portal_builder_preview_");
    expect(previewHtml).toContain(`data-blueprint-hash="${builder.previewRun.blueprintHash}"`);
    expect(previewHtml).toContain('data-preview-viewport="tablet"');
    expect(previewHtml).toContain('data-grid-system="accelerator.portal.grid_v1"');
    expect(previewHtml).toContain("data-grid-order=");
    expect(previewHtml).toContain("data-contract-language=");
    expect(previewHtml).toContain("data-language-hash=");
    expect(previewHtml).toContain("accelerator.portal_block_runtime_language");
    expect(previewHtml).toContain(builder.temporalRoute.contractLanguageManifestHash);
    expect(previewHtml).toContain("Good morning,");
    expect(previewHtml).toContain('data-token="datapack.member.firstName"');
    expect(previewHtml).toContain("data-token-editable=");
    expect(previewHtml).toContain("Add widget from library");
    expect(previewHtml).not.toContain("Widget library ·");
    expect(previewHtml).toContain("{datapack.member.displayName}");
    expect(previewHtml).toContain('data-editor-state="dashboard"');
    expect(previewHtml).toContain("action.accelerator.");
    expect(previewHtml).toContain("render.venture_summary.compact + render.venture_summary.sidebar + render.venture_summary.workspace");
    expect(previewHtml).toContain("accelerator.workflow.source_event_ingestion");
    expect(previewHtml).not.toContain("Good morning, Sarah");
    expect(previewHtml).not.toContain("Sarah Rivera");
    expect(previewHtml).toContain("My portfolio");
    expect(contractsHtml).toContain("Metric contracts");
    expect(contractsHtml).toContain("Thresholds the runtime must satisfy");
    expect(contractsHtml).toContain('data-contract-table="solution_metric_contracts"');
    expect(contractsHtml).toContain('data-primitive="accelerator.solution.define_metrics"');
    expect(contractsHtml).toContain("Source freshness");
    expect(contractsHtml).toContain("Projection freshness");
    expect(contractsHtml).toContain("Operator replay rate");
    expect(releaseHtml).toContain("Readiness");
    expect(releaseHtml).toContain("Widget data contracts mapped");
    expect(releaseHtml).toContain("Source intake questionnaire");
    expect(releaseHtml).toContain("source_intake:");
    expect(releaseHtml).toContain("widget_data_contract:");
    expect(releaseHtml).toContain("instantiation_requirement:");
    expect(releaseHtml).toContain("Metric contracts persisted");
    expect(releaseHtml).toContain("Diff summary");
    expect(releaseHtml).toContain("accelerator.solution.publish_release");
  });
});

function listTopLevelSourceFiles(dir: string) {
  return readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isFile() && /\.(ts|tsx)$/.test(entry.name))
    .map((entry) => `${dir}/${entry.name}`);
}
