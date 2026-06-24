import type { AcceleratorProductizationInventoryItem } from "./schema";

export const BFN_PRODUCTIZATION_INVENTORY: readonly AcceleratorProductizationInventoryItem[] = [
  {
    id: "startup-portfolio-shell-selection",
    label: "Startup portfolio shell selection",
    category: "tenant_preset",
    currentOwner: "src/components/accelerator/StartupPortfolioCanvas.tsx",
    targetOwner: "accelerator product preset resolution",
    rationale: "BFN shell selection should be preset-driven instead of inferred from tenant-name heuristics.",
  },
  {
    id: "portfolio-widget-layout",
    label: "Portfolio widget layout and emphasis",
    category: "widget_set_choice",
    currentOwner: "src/lib/accelerator/portfolio/widget-definitions.ts",
    targetOwner: "accelerator widget-set registry",
    rationale: "Widget composition should vary by preset while widget logic stays shared.",
  },
  {
    id: "founder-intake-required-signal",
    label: "Founder intake required signal posture",
    category: "intake_mapping_profile",
    currentOwner: "src/lib/accelerator/intake/mapping.ts",
    targetOwner: "accelerator intake mapping profile registry",
    rationale: "Tenants need configurable intake emphasis without forking the canonical portfolio model.",
  },
  {
    id: "founder-campaign-copy-and-cadence",
    label: "Founder campaign copy and cadence defaults",
    category: "notification_preset",
    currentOwner: "src/lib/accelerator/notifications/founder-campaigns.ts",
    targetOwner: "accelerator notification preset registry",
    rationale: "Communication posture should be bounded and preset-driven rather than hard-coded to BFN defaults.",
  },
  {
    id: "tenant-controller-capabilities",
    label: "Tenant controller capabilities",
    category: "shared_core_logic",
    currentOwner: "src/lib/accelerator/tenant-controller/*",
    targetOwner: "shared accelerator intelligence layer",
    rationale: "Cross-portal matching, insights, and recommendations stay shared core logic and must not become per-tenant forks.",
  },
] as const;
