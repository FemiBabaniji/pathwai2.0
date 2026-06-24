export type SolutionBuilderSurfaceRole =
  | "detail"
  | "index"
  | "release"
  | "runtime";

export type SolutionBuilderUiRuleSeverity = "error" | "warning";

export type SolutionBuilderUiRule = {
  id: string;
  message: string;
  severity: SolutionBuilderUiRuleSeverity;
};

export type SolutionBuilderComponentAuditResult = {
  missingPrimitives: readonly string[];
  missingResponsivePatterns: readonly string[];
  role: SolutionBuilderSurfaceRole;
  sourcePatternViolations: readonly string[];
  widthViolations: readonly string[];
};

export const SOLUTION_BUILDER_PRODUCTION_REFERENCES = [
  {
    principle: "Custom styling is limited to preserve platform consistency and accessibility.",
    source: "https://docs.stripe.com/stripe-apps/design",
  },
  {
    principle: "Interfaces are composed from a fixed component library: views, tables, buttons, lists, badges, forms, and charts.",
    source: "https://docs.stripe.com/stripe-apps/components",
  },
  {
    principle: "Style uses typed design tokens, stack layout, constrained spacing, and preset component styling.",
    source: "https://docs.stripe.com/stripe-apps/style",
  },
  {
    principle: "Next.js App Router components are Server Components by default; client components are reserved for state, event handlers, browser APIs, and custom hooks.",
    source: "https://nextjs.org/docs/app/getting-started/server-and-client-components",
  },
  {
    principle: "Next.js project structure supports feature colocation outside route files while keeping routing behavior explicit.",
    source: "https://nextjs.org/docs/app/getting-started/project-structure",
  },
] as const;

export const SOLUTION_BUILDER_UI_PHILOSOPHY = {
  density: "table-first, compact, scan-friendly",
  interaction: "form-driven, evidence-backed, no freeform canvas in v1",
  posture: "internal operator control surface, not marketing UI",
  runtimeBoundary: "tenant runtime is read-only and cannot import builder mutation controls",
  sourcePolicy: "incoming HTML is source material, never component authority",
  visual: "existing Accelerator workspace tokens and primitives only",
} as const;

export const SOLUTION_BUILDER_RESPONSIVE_CONTRACT = {
  desktop: {
    breakpoint: "xl",
    rule: "only use desktop split layouts after mobile and tablet behavior are already defined",
  },
  mobile: {
    breakpoint: "base",
    rule: "single column, stacked actions, horizontal table scroll, no hidden primary actions",
  },
  tablet: {
    breakpoint: "md",
    rule: "two-column metadata only when labels and controls stay readable; tables keep explicit minWidth",
  },
} as const;

export const SOLUTION_BUILDER_NEXTJS_STRUCTURE_CONTRACT = {
  demoSurfaceExportAllowed: false,
  clientLeafFiles: [
    "SolutionBuilderDesignSurface.tsx",
    "SolutionsBuilderIndexSurface.tsx",
  ],
  featureBoundary: "src/components/dashboard/accelerator/solutions-builder",
  headlessModelBoundary: "src/lib/accelerator/solutions-builder",
  routeWiringAllowed: false,
  serverFirstFiles: [
    "SolutionBuilderPrimitives.tsx",
    "SolutionBuilderReleaseSurface.tsx",
    "SolutionBuilderRuntimeSurface.tsx",
    "SolutionsBuilderPrimitiveWalkthrough.tsx",
  ],
} as const;

export const SOLUTION_BUILDER_SURFACE_CONTRACTS: Record<
  SolutionBuilderSurfaceRole,
  {
    allowedPrimitives: readonly string[];
    interactionScope: "author" | "observe" | "release" | "runtime";
    maxWidth: "1180px";
    responsivePatterns: readonly string[];
    requiredPrimitives: readonly string[];
    requiredEvidence: readonly string[];
  }
> = {
  detail: {
    allowedPrimitives: [
      "SettingsGroup",
      "SettingsRow",
      "SettingsSelect",
      "SettingsToggle",
      "AcceleratorWorkspaceTable",
      "AcceleratorWorkspaceActionButton",
      "SolutionBuilderPanel",
      "SolutionBuilderStatus",
    ],
    interactionScope: "author",
    maxWidth: "1180px",
    responsivePatterns: ["grid gap-4", "xl:grid-cols-", "minWidth="],
    requiredPrimitives: ["SettingsGroup", "SettingsRow", "AcceleratorWorkspaceTable"],
    requiredEvidence: ["solution_drafts", "solution_tenant_bindings", "portal_blueprints"],
  },
  index: {
    allowedPrimitives: [
      "AcceleratorWorkspaceTable",
      "AcceleratorWorkspaceTableControls",
      "AcceleratorWorkspaceStatusPill",
      "AcceleratorWorkspaceActionButton",
      "SolutionBuilderSurface",
    ],
    interactionScope: "observe",
    maxWidth: "1180px",
    responsivePatterns: ["flex flex-col", "md:flex-row", "minWidth="],
    requiredPrimitives: ["AcceleratorWorkspaceTable", "AcceleratorWorkspaceTableControls"],
    requiredEvidence: ["solution_templates", "solution_releases", "solution_instantiation_runs"],
  },
  release: {
    allowedPrimitives: [
      "AcceleratorWorkspaceActionButton",
      "SolutionBuilderEvidenceList",
      "SolutionBuilderPanel",
      "SolutionBuilderStatus",
    ],
    interactionScope: "release",
    maxWidth: "1180px",
    responsivePatterns: ["grid gap-4", "xl:grid-cols-2"],
    requiredPrimitives: ["SolutionBuilderReadinessList", "SolutionBuilderMetricStrip"],
    requiredEvidence: ["solution_metric_contracts", "solution_releases", "release_graph"],
  },
  runtime: {
    allowedPrimitives: [
      "AcceleratorWorkspaceTable",
      "AcceleratorWorkspaceActionButton",
      "SolutionBuilderPanel",
      "SolutionBuilderStatus",
    ],
    interactionScope: "runtime",
    maxWidth: "1180px",
    responsivePatterns: ["space-y-4", "md:flex-row", "minWidth="],
    requiredPrimitives: ["AcceleratorWorkspaceTable", "SolutionBuilderMetricStrip"],
    requiredEvidence: ["solution_run_events", "solution_tenant_bindings", "runtime_snapshots"],
  },
};

export const SOLUTION_BUILDER_FORBIDDEN_SOURCE_PATTERNS: readonly string[] = [
  "ti ti-",
  "template-card",
  "modal-overlay",
  "preview-canvas",
  "tenant-w",
  "table.t",
  "filter-bar",
  "GripVertical",
  "tracking-[",
  "border-radius: 1",
  "border-radius: 20",
  "#FAFAF8",
  "#F2F1ED",
  "#185FA5",
  "#534AB7",
  "#D85A30",
];

export const SOLUTION_BUILDER_FORBIDDEN_WIDTH_PATTERNS: readonly RegExp[] = [
  /max-w-\[(12[5-9][0-9]|1[3-9][0-9]{2})px\]/,
  /rounded-\[(1[1-9]|[2-9][0-9])px\]/,
  /text-\[(2[7-9]|[3-9][0-9])px\]/,
];

export const SOLUTION_BUILDER_AGENT_BUILD_SEQUENCE: readonly string[] = [
  "Prove the Super Admin backend contract before using raw HTML scenario details.",
  "Treat raw HTML as journey text only; never as implementation, component, route, or style authority.",
  "Map each requested surface to a surface contract.",
  "Create or reuse backend state contracts before writing JSX.",
  "Use workspace table and toolbar primitives for every table surface.",
  "Use settings primitives for any form/detail control.",
  "Represent all status through approved status tokens.",
  "Keep tenant runtime read-only and separate from builder mutation controls.",
  "Prove mobile base, tablet md, and desktop xl behavior explicitly.",
  "Run line-count, lint, primitive contract, and focused unit gates.",
];

export const SOLUTION_BUILDER_UI_REVIEW_RULES: readonly SolutionBuilderUiRule[] = [
  {
    id: "no-raw-html-style-authority",
    message: "HTML classes, Tabler icons, raw CSS variables, and widget-card styling cannot appear in production builder components.",
    severity: "error",
  },
  {
    id: "table-toolbar-standardization",
    message: "Tables, filters, and search must be composed from Accelerator workspace table primitives.",
    severity: "error",
  },
  {
    id: "status-evidence-required",
    message: "Visible status must map to durable evidence or an explicit unknown/not-run/not-configured state.",
    severity: "error",
  },
  {
    id: "tenant-runtime-boundary",
    message: "Tenant runtime surfaces may render snapshots but cannot expose draft, release, connector, or replay authoring.",
    severity: "error",
  },
  {
    id: "dense-internal-posture",
    message: "Use compact sections, table-first layouts, restrained type, and no marketing/card-grid composition.",
    severity: "warning",
  },
];

export function readSolutionBuilderSurfaceContract(role: SolutionBuilderSurfaceRole) {
  return SOLUTION_BUILDER_SURFACE_CONTRACTS[role];
}

export function auditSolutionBuilderComponentSource(
  role: SolutionBuilderSurfaceRole,
  source: string,
): SolutionBuilderComponentAuditResult {
  const contract = readSolutionBuilderSurfaceContract(role);
  const sourcePatternViolations = SOLUTION_BUILDER_FORBIDDEN_SOURCE_PATTERNS.filter((pattern) =>
    source.includes(pattern),
  );
  const widthViolations = SOLUTION_BUILDER_FORBIDDEN_WIDTH_PATTERNS
    .filter((pattern) => pattern.test(source))
    .map((pattern) => pattern.source);
  const missingPrimitives = contract.requiredPrimitives.filter((primitive) =>
    !source.includes(primitive),
  );
  const missingResponsivePatterns = contract.responsivePatterns.filter((pattern) =>
    !source.includes(pattern),
  );

  return {
    missingPrimitives,
    missingResponsivePatterns,
    role,
    sourcePatternViolations,
    widthViolations,
  };
}

export function assertSolutionBuilderComponentSource(
  role: SolutionBuilderSurfaceRole,
  source: string,
) {
  const audit = auditSolutionBuilderComponentSource(role, source);
  if (
    audit.missingPrimitives.length ||
    audit.missingResponsivePatterns.length ||
    audit.sourcePatternViolations.length ||
    audit.widthViolations.length
  ) {
    throw new Error(`Solutions Builder ${role} source violates production UI contract.`);
  }

  return audit;
}
