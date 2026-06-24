import { readFileSync, readdirSync } from "fs";
import { describe, expect, it } from "vitest";
import {
  SolutionBuilderDesignSurface,
  SolutionBuilderReleaseSurface,
  SolutionBuilderRuntimeSurface,
  SolutionsBuilderIndexSurface,
} from "@/components/dashboard/accelerator/solutions-builder";
import { SolutionsBuilderPrimitiveWalkthrough } from "@/components/dashboard/accelerator/solutions-builder/SolutionsBuilderPrimitiveWalkthrough";
import {
  SOLUTION_BUILDER_ALLOWED_STATUSES,
  SOLUTION_BUILDER_AGENT_BUILD_SEQUENCE,
  SOLUTION_BUILDER_FORBIDDEN_SOURCE_PATTERNS,
  SOLUTION_BUILDER_NEXTJS_STRUCTURE_CONTRACT,
  SOLUTION_BUILDER_PRODUCTION_REFERENCES,
  SOLUTION_BUILDER_RESPONSIVE_CONTRACT,
  SOLUTION_BUILDER_SURFACE_CONTRACTS,
  SOLUTION_BUILDER_UI_PHILOSOPHY,
  SOLUTION_BUILDER_UI_REVIEW_RULES,
  assertTenantRuntimeIsReadOnly,
  assertSolutionBuilderComponentSource,
  buildBlockOrderState,
  buildReleaseReadinessState,
  buildSolutionsBuilderTableState,
  buildTemporalRunState,
  normalizeSourceStatus,
  solutionsBuilderSampleModel,
  type SolutionBuilderRuntimeWidget,
} from "@/lib/accelerator/solutions-builder";

const COMPONENT_DIR = "src/components/dashboard/accelerator/solutions-builder";
const COMPONENT_FILES = readdirSync(COMPONENT_DIR)
  .filter((file) => file.endsWith(".tsx"))
  .map((file) => `${COMPONENT_DIR}/${file}`);

describe("accelerator solutions builder primitives", () => {
  it("keeps the raw pasted HTML reference available outside the production line cap", () => {
    const rawHtml = readFileSync(
      "docs/ACCELERATOR_SOLUTIONS_BUILDER_INCOMING_WALKTHROUGH_RAW.html",
      "utf8",
    );

    expect(rawHtml).toContain("<title>Solutions builder walkthrough</title>");
    expect(rawHtml).toContain("accelerator.workflow.solution_instantiation");
    expect(rawHtml.split("\n").length).toBeGreaterThan(350);
  });

  it("normalizes source labels into approved solution statuses", () => {
    expect(normalizeSourceStatus("Published")).toBe("published");
    expect(normalizeSourceStatus("Instantiating")).toBe("publishing");
    expect(normalizeSourceStatus("Degraded")).toBe("warning");
    expect(normalizeSourceStatus("Installed")).toBe("instantiated");
    expect(normalizeSourceStatus("Optional")).toBe("not_configured");
    expect(normalizeSourceStatus("made up")).toBe("unknown");
  });

  it("filters and searches solution rows through the workspace table primitive", () => {
    const tableState = buildSolutionsBuilderTableState({
      activeFilterId: "published",
      rows: solutionsBuilderSampleModel.solutions,
      searchQuery: "cedar",
    });

    expect(tableState.visibleRows).toHaveLength(1);
    expect(tableState.visibleRows[0]?.tenantName).toBe("Cedar Trust");
    expect(tableState.filterTabs.find((tab) => tab.id === "running")?.count).toBe(1);
  });

  it("blocks publish until required readiness checks are ready", () => {
    const blockedChecks = solutionsBuilderSampleModel.releaseChecks.map((check) =>
      check.id === "check-schema" ? { ...check, status: "blocked" as const } : check,
    );
    const readiness = buildReleaseReadinessState(blockedChecks);

    expect(readiness.canPublish).toBe(false);
    expect(readiness.blockingRows.map((row) => row.id)).toEqual(["check-schema"]);
  });

  it("validates block order and required source readiness", () => {
    const invalidBlocks = solutionsBuilderSampleModel.blocks.map((block) =>
      block.id === "block-member-tasks"
        ? { ...block, order: 3, status: "not_configured" as const }
        : block,
    );
    const state = buildBlockOrderState(invalidBlocks);

    expect(state.ready).toBe(false);
    expect(state.duplicateOrders).toEqual([3]);
    expect(state.unboundBlocks.map((block) => block.id)).toEqual(["block-member-tasks"]);
  });

  it("exposes temporal progress and replay state from workflow events", () => {
    const runState = buildTemporalRunState(solutionsBuilderSampleModel.runSteps);

    expect(runState.progressLabel).toBe("4 of 6 activities complete");
    expect(runState.activeStep?.primitive).toBe("accelerator.projection.materialize_outbox");
    expect(runState.replayRequired).toBe(false);
  });

  it("guards tenant runtime widgets against builder mutation controls", () => {
    const invalidWidget = {
      ...solutionsBuilderSampleModel.tenantRuntime.widgets[0],
      readonly: false,
    } as unknown as SolutionBuilderRuntimeWidget;

    expect(() => assertTenantRuntimeIsReadOnly([invalidWidget])).toThrow(
      "Tenant runtime widget must be read-only",
    );
  });

  it("uses only declared solution status tokens in the sample model", () => {
    const statuses = [
      ...solutionsBuilderSampleModel.blocks.map((block) => block.status),
      ...solutionsBuilderSampleModel.bindings.map((binding) => binding.status),
      ...solutionsBuilderSampleModel.metrics.map((metric) => metric.status),
      ...solutionsBuilderSampleModel.releaseChecks.map((check) => check.status),
      ...solutionsBuilderSampleModel.solutions.map((solution) => solution.status),
      ...solutionsBuilderSampleModel.tenantRuntime.widgets.map((widget) => widget.status),
    ];

    expect(statuses.every((status) => SOLUTION_BUILDER_ALLOWED_STATUSES.includes(status))).toBe(true);
  });

  it("codifies the UI philosophy for future agents", () => {
    expect(SOLUTION_BUILDER_UI_PHILOSOPHY.posture).toContain("internal operator");
    expect(SOLUTION_BUILDER_AGENT_BUILD_SEQUENCE).toContain(
      "Prove the Super Admin backend contract before using raw HTML scenario details.",
    );
    expect(SOLUTION_BUILDER_AGENT_BUILD_SEQUENCE).toContain(
      "Use workspace table and toolbar primitives for every table surface.",
    );
    expect(SOLUTION_BUILDER_UI_REVIEW_RULES.filter((rule) => rule.severity === "error")).toHaveLength(4);
    expect(SOLUTION_BUILDER_SURFACE_CONTRACTS.index.allowedPrimitives).toContain(
      "AcceleratorWorkspaceTableControls",
    );
    expect(SOLUTION_BUILDER_SURFACE_CONTRACTS.detail.allowedPrimitives).toContain("SettingsRow");
    expect(SOLUTION_BUILDER_SURFACE_CONTRACTS.runtime.requiredEvidence).toContain("runtime_snapshots");
  });

  it("anchors the contract to production app structure and responsive rules", () => {
    expect(SOLUTION_BUILDER_PRODUCTION_REFERENCES.map((reference) => reference.source)).toContain(
      "https://docs.stripe.com/stripe-apps/components",
    );
    expect(SOLUTION_BUILDER_PRODUCTION_REFERENCES.map((reference) => reference.source)).toContain(
      "https://nextjs.org/docs/app/getting-started/server-and-client-components",
    );
    expect(SOLUTION_BUILDER_RESPONSIVE_CONTRACT.mobile.rule).toContain("single column");
    expect(SOLUTION_BUILDER_RESPONSIVE_CONTRACT.tablet.breakpoint).toBe("md");
    expect(SOLUTION_BUILDER_RESPONSIVE_CONTRACT.desktop.breakpoint).toBe("xl");
    expect(SOLUTION_BUILDER_NEXTJS_STRUCTURE_CONTRACT.routeWiringAllowed).toBe(false);
    expect(SOLUTION_BUILDER_NEXTJS_STRUCTURE_CONTRACT.demoSurfaceExportAllowed).toBe(false);
    expect(SOLUTION_BUILDER_NEXTJS_STRUCTURE_CONTRACT.clientLeafFiles).toEqual([
      "SolutionBuilderDesignSurface.tsx",
      "SolutionsBuilderIndexSurface.tsx",
    ]);
  });

  it("keeps production components free of raw HTML design-system patterns", () => {
    const source = COMPONENT_FILES.map((file) => readFileSync(file, "utf8")).join("\n");

    for (const pattern of SOLUTION_BUILDER_FORBIDDEN_SOURCE_PATTERNS) {
      expect(source, `Forbidden Solutions Builder UI pattern leaked: ${pattern}`).not.toContain(pattern);
    }
  });

  it("enforces the strict visual-system boundaries on production sources", () => {
    const source = COMPONENT_FILES.map((file) => readFileSync(file, "utf8")).join("\n");

    expect(source).not.toContain("tracking-[");
    expect(source).not.toContain("GripVertical");
    expect(source).not.toContain("bg-gradient");
    expect(source).not.toContain("blur-");
    expect(source).not.toContain("shadow-");
    expect(source).not.toContain("rounded-[12px]");
    expect(source).not.toContain("rounded-[16px]");
    expect(source).not.toContain("rounded-[20px]");
  });

  it("prevents mock walkthrough data from becoming route wiring", () => {
    const productionSurfaceFiles = [
      "SolutionsBuilderIndexSurface.tsx",
      "SolutionBuilderDesignSurface.tsx",
      "SolutionBuilderReleaseSurface.tsx",
      "SolutionBuilderRuntimeSurface.tsx",
    ];
    const barrel = readFileSync(`${COMPONENT_DIR}/index.ts`, "utf8");

    for (const file of productionSurfaceFiles) {
      const source = readFileSync(`${COMPONENT_DIR}/${file}`, "utf8");
      expect(source).not.toContain("solutionsBuilderSampleModel");
      expect(source).toContain("model: SolutionBuilderModel");
      expect(source).not.toContain("model?: SolutionBuilderModel");
    }
    expect(barrel).not.toContain("SolutionsBuilderPrimitiveWalkthrough");
  });

  it("forces tables and filters through existing workspace primitives", () => {
    const indexSource = readFileSync(
      `${COMPONENT_DIR}/SolutionsBuilderIndexSurface.tsx`,
      "utf8",
    );
    const tableSources = [
      "SolutionsBuilderIndexSurface.tsx",
      "SolutionBuilderDesignSurface.tsx",
      "SolutionBuilderRuntimeSurface.tsx",
    ].map((file) => readFileSync(`${COMPONENT_DIR}/${file}`, "utf8"));

    expect(indexSource).toContain("AcceleratorWorkspaceTableControls");
    for (const source of tableSources) {
      expect(source).toContain("AcceleratorWorkspaceTable");
      expect(source).toContain("AcceleratorWorkspaceTableColumn");
      expect(source).not.toContain("<table");
    }
  });

  it("audits each surface against its production source contract", () => {
    const sources = {
      detail: readFileSync(`${COMPONENT_DIR}/SolutionBuilderDesignSurface.tsx`, "utf8"),
      index: readFileSync(`${COMPONENT_DIR}/SolutionsBuilderIndexSurface.tsx`, "utf8"),
      release: readFileSync(`${COMPONENT_DIR}/SolutionBuilderReleaseSurface.tsx`, "utf8"),
      runtime: readFileSync(`${COMPONENT_DIR}/SolutionBuilderRuntimeSurface.tsx`, "utf8"),
    } as const;

    for (const [role, source] of Object.entries(sources)) {
      expect(() => assertSolutionBuilderComponentSource(role as keyof typeof sources, source)).not.toThrow();
    }
  });

  it("keeps Next.js client boundaries limited to interactive leaf surfaces", () => {
    for (const file of SOLUTION_BUILDER_NEXTJS_STRUCTURE_CONTRACT.clientLeafFiles) {
      expect(readFileSync(`${COMPONENT_DIR}/${file}`, "utf8").startsWith('"use client";')).toBe(true);
    }
    for (const file of SOLUTION_BUILDER_NEXTJS_STRUCTURE_CONTRACT.serverFirstFiles) {
      expect(readFileSync(`${COMPONENT_DIR}/${file}`, "utf8").startsWith('"use client";')).toBe(false);
    }
  });

  it("exports standalone surfaces for later route wiring", () => {
    expect(typeof SolutionsBuilderIndexSurface).toBe("function");
    expect(typeof SolutionBuilderDesignSurface).toBe("function");
    expect(typeof SolutionBuilderReleaseSurface).toBe("function");
    expect(typeof SolutionBuilderRuntimeSurface).toBe("function");
    expect(typeof SolutionsBuilderPrimitiveWalkthrough).toBe("function");

    const appRouteMatches = readFileSync(
      "src/components/dashboard/accelerator/solutions-builder/index.ts",
      "utf8",
    );
    expect(appRouteMatches).not.toContain("SolutionsBuilderPrimitiveWalkthrough");
  });
});
