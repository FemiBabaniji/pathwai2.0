import { buildAcceleratorWorkspaceSubtitle } from "@/lib/accelerator/workspace-subtitle";
import type { ResolvedAcceleratorTenantProductConfig } from "@/lib/accelerator/productization/schema";

export type AcceleratorTenantWorkspaceUiConfig = {
  ask: {
    assistantName: string;
    processingDescription: string;
    workingLabel: string;
    workingPlaceholder: string;
  };
  questionnaire: {
    aiGenerationDescription: string;
    dataSourceBaseLabel: string;
    dataSourceWorkspaceFallback: string;
    fieldLabel: string;
  };
  requests: {
    defaultDescription: string;
    frameTitle: string;
    sourceReference: string;
  };
  workspaceLabel: string;
  workspaceSublabel: string | null;
};

export function buildAcceleratorTenantWorkspaceUiConfig(args: {
  productConfig?: Pick<ResolvedAcceleratorTenantProductConfig, "brandName" | "terminologyProfileKey"> | null;
  tenantName: string;
  tenantSlug: string;
}): AcceleratorTenantWorkspaceUiConfig {
  const workspaceLabel = args.productConfig?.brandName?.trim() || args.tenantName;
  const workspaceSublabel = buildAcceleratorWorkspaceSubtitle({
    tenantSlug: args.tenantSlug,
    terminologyProfileKey: args.productConfig?.terminologyProfileKey ?? null,
  });

  return {
    ask: {
      assistantName: "Ask",
      processingDescription: "Ask is reviewing the latest operator snapshot, checking bounded evidence, and composing a grounded response.",
      workingLabel: "Ask is working",
      workingPlaceholder: "Ask is working on your answer...",
    },
    questionnaire: {
      aiGenerationDescription: "Drafts questions tailored to your accelerator data model and cohort goals.",
      dataSourceBaseLabel: "Operations workspace",
      dataSourceWorkspaceFallback: "Founder pipeline",
      fieldLabel: "Workspace field",
    },
    requests: {
      defaultDescription: "Structured founder request.",
      frameTitle: `${workspaceLabel} requests workspace`,
      sourceReference: "accelerator_recurring_request_workspace_reference",
    },
    workspaceLabel,
    workspaceSublabel,
  };
}
