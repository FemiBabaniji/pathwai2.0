import type { AcceleratorPortalObjectClass } from "@/lib/accelerator/object-system/portal-objects";
import type { AcceleratorSourceKind } from "@/lib/accelerator/object-system/source-events";
import type { PortalBlueprintKind } from "@/lib/accelerator/portal-builder/blueprints";
import type { AcceleratorSolutionAvailableWidget } from "@/lib/accelerator/workspace-pages/solutions-client-contracts";

export type SuperAdminSolutionTemplateId =
  | "bfn_member_portfolio"
  | "honoree_member_portfolio"
  | "bfn_network_overview"
  | "blank";

export type SuperAdminSolutionsIconId = "check-circle" | "plug" | "plus" | "square-stack" | "upload";
export type SuperAdminSolutionsTone = "accent" | "default" | "info" | "success";

export type SuperAdminSolutionTemplate = {
  description: string;
  iconId: SuperAdminSolutionsIconId;
  iconTone: SuperAdminSolutionsTone;
  id: SuperAdminSolutionTemplateId;
  label: string;
  objectClass: AcceleratorPortalObjectClass;
  portalKind: PortalBlueprintKind;
  portalTemplateKey: string;
  sourceKinds: readonly AcceleratorSourceKind[];
  tenantPresetKey: "bfn_networking" | "generic_accelerator";
  widgetIds: readonly string[];
};

export const SUPER_ADMIN_SOLUTION_TEMPLATES = [{
  description: "Start with no blocks. Add widgets from the library, then derive member intake from those widget contracts.",
  iconId: "square-stack",
  iconTone: "default",
  id: "blank",
  label: "Blank portal",
  objectClass: "client",
  portalKind: "client_portal",
  portalTemplateKey: "accelerator.blank_portal",
  sourceKinds: [],
  tenantPresetKey: "generic_accelerator",
  widgetIds: [],
}, {
  description: "BFN founder profiles, documents, asks, and latest activity",
  iconId: "square-stack",
  iconTone: "accent",
  id: "bfn_member_portfolio",
  label: "BFN member portfolio",
  objectClass: "member",
  portalKind: "member_portal",
  portalTemplateKey: "bfn.member_portfolio",
  sourceKinds: ["airtable", "portal_upload", "manual"],
  tenantPresetKey: "bfn_networking",
  widgetIds: ["founder_snapshot", "metric_strip", "open_to", "documents", "latest_activity"],
}, {
  description: "Honoree/member readiness, context, documents, and activity for any tenant",
  iconId: "square-stack",
  iconTone: "info",
  id: "honoree_member_portfolio",
  label: "Honoree member portal",
  objectClass: "honoree_member",
  portalKind: "member_portal",
  portalTemplateKey: "accelerator.honoree_member_portfolio",
  sourceKinds: ["manual", "csv", "airtable", "portal_upload", "portal_activity"],
  tenantPresetKey: "generic_accelerator",
  widgetIds: ["readiness_scorecard", "founder_snapshot", "metric_strip", "documents", "venture_summary", "open_to", "latest_activity", "contact"],
}, {
  description: "BFN cohort-level companies, signals, contacts, and updates",
  iconId: "plug",
  iconTone: "success",
  id: "bfn_network_overview",
  label: "BFN network overview",
  objectClass: "company",
  portalKind: "network_portal",
  portalTemplateKey: "bfn.network_overview",
  sourceKinds: ["airtable", "manual", "mcp_import"],
  tenantPresetKey: "bfn_networking",
  widgetIds: ["metric_strip", "venture_summary", "contact", "latest_activity"],
}] as const satisfies readonly SuperAdminSolutionTemplate[];

export function resolveSuperAdminSolutionTemplate(
  id: string | null | undefined,
): SuperAdminSolutionTemplate {
  return SUPER_ADMIN_SOLUTION_TEMPLATES.find((template) => template.id === id)
    ?? SUPER_ADMIN_SOLUTION_TEMPLATES.find((template) => template.id === "blank")
    ?? SUPER_ADMIN_SOLUTION_TEMPLATES[0];
}

export function resolveSuperAdminTemplateWidgetIds(
  template: SuperAdminSolutionTemplate,
  widgets: readonly AcceleratorSolutionAvailableWidget[],
) {
  const availableIds = new Set(widgets.map((widget) => widget.widgetId));
  return template.widgetIds.filter((widgetId) => availableIds.has(widgetId));
}

export function buildSuperAdminTemplateMetadata(template: SuperAdminSolutionTemplate) {
  return {
    portalObjectClass: template.objectClass,
    portalTemplateKey: template.portalTemplateKey,
    portalTemplateKind: template.portalKind,
    tenantPresetKey: template.tenantPresetKey,
    templateIntent: template.id,
  };
}
