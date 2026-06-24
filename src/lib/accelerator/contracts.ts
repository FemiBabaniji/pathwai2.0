export const ACCELERATOR_PORTAL_VERTICAL = "accelerator" as const;

export const ACCELERATOR_FLEET_SEEDS = [
  {
    slug: "portfolio",
    name: "Portfolio",
    category: "custom",
    sortOrder: 10,
    metadata: {
      vertical: ACCELERATOR_PORTAL_VERTICAL,
      semanticRole: "active_portfolio",
      groupingModel: "cohort_program",
    },
  },
  {
    slug: "alumni",
    name: "Alumni",
    category: "custom",
    sortOrder: 20,
    metadata: {
      vertical: ACCELERATOR_PORTAL_VERTICAL,
      semanticRole: "alumni_archive",
      groupingModel: "cohort_program",
    },
  },
] as const;

export const ACCELERATOR_FLEET_SEMANTICS = {
  portfolio: "Current startup portfolios grouped by cohort, program, or audience.",
  alumni: "Graduated or historical startup portfolios retained outside the active program roster.",
} as const;

export const ACCELERATOR_RENDERING_BOUNDARY = "Accelerator portals must render through accelerator contracts, not hospitality contracts.";
