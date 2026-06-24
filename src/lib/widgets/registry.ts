import type { ComponentType } from "react";
import { ContactWidget } from "@/components/accelerator/shell/ContactWidget";
import { FounderIdentityWidget } from "@/components/accelerator/shell/FounderIdentityWidget";
import { FounderSnapshotWidget } from "@/components/accelerator/shell/FounderSnapshotWidget";
import { MetricStripWidget } from "@/components/accelerator/shell/MetricStripWidget";
import { OpenToWidget } from "@/components/accelerator/shell/OpenToWidget";
import { ProgramGoalsWidget } from "@/components/accelerator/shell/ProgramGoalsWidget";
import { TopUtilityBar } from "@/components/accelerator/shell/TopUtilityBar";
import { VentureWidget } from "@/components/accelerator/shell/VentureWidget";
import type { WidgetContract } from "@/lib/packets/types";

export type WidgetRegistryEntry = {
  component: ComponentType<Record<string, unknown>>;
  contract: WidgetContract;
  renderModuleId: string;
  renderModulePath: string;
};

export const widgetRegistry: Record<string, WidgetRegistryEntry> = {
  bfn_top_utility: {
    component: TopUtilityBar as ComponentType<Record<string, unknown>>,
    contract: {
      type: "bfn_top_utility",
      requiredFields: ["visible.utility.backLabel", "visible.utility.backHref"],
      optionalFields: ["visible.founder.name", "visible.venture.name"],
      emits: ["share_clicked", "message_clicked", "connect_clicked"],
      editableFields: [],
    },
    renderModuleId: "bfn-top-utility",
    renderModulePath: "@/components/accelerator/shell/TopUtilityBar",
  },
  founder_identity: {
    component: FounderIdentityWidget as ComponentType<Record<string, unknown>>,
    contract: {
      type: "founder_identity",
      requiredFields: ["visible.founder.name", "visible.founder.title"],
      optionalFields: [
        "visible.founder.location",
        "visible.founder.summary",
        "visible.founder.socials",
      ],
      emits: ["social_opened", "share_clicked", "download_clicked"],
      editableFields: [
        "visible.founder.summary",
        "visible.founder.location",
      ],
    },
    renderModuleId: "bfn-founder-identity",
    renderModulePath: "@/components/accelerator/shell/FounderIdentityWidget",
  },
  metric_strip: {
    component: MetricStripWidget as ComponentType<Record<string, unknown>>,
    contract: {
      type: "metric_strip",
      requiredFields: ["visible.metrics"],
      optionalFields: [],
      emits: [],
      editableFields: ["visible.metrics"],
    },
    renderModuleId: "bfn-metric-strip",
    renderModulePath: "@/components/accelerator/shell/MetricStripWidget",
  },
  founder_snapshot: {
    component: FounderSnapshotWidget as ComponentType<Record<string, unknown>>,
    contract: {
      type: "founder_snapshot",
      requiredFields: ["visible.snapshot.bio"],
      optionalFields: ["visible.snapshot.strengths", "visible.snapshot.growingAreas"],
      emits: [],
      editableFields: [
        "visible.snapshot.bio",
        "visible.snapshot.strengths",
        "visible.snapshot.growingAreas",
      ],
    },
    renderModuleId: "bfn-founder-snapshot",
    renderModulePath: "@/components/accelerator/shell/FounderSnapshotWidget",
  },
  venture_summary: {
    component: VentureWidget as ComponentType<Record<string, unknown>>,
    contract: {
      type: "venture_summary",
      requiredFields: ["visible.venture.name", "visible.venture.pitch"],
      optionalFields: ["visible.venture.industry", "visible.venture.businessModel"],
      emits: [],
      editableFields: [
        "visible.venture.pitch",
        "visible.venture.industry",
        "visible.venture.businessModel",
      ],
    },
    renderModuleId: "bfn-venture-summary",
    renderModulePath: "@/components/accelerator/shell/VentureWidget",
  },
  program_goals: {
    component: ProgramGoalsWidget as ComponentType<Record<string, unknown>>,
    contract: {
      type: "program_goals",
      requiredFields: ["visible.goals"],
      optionalFields: ["system.readinessScore"],
      emits: [],
      editableFields: ["visible.goals"],
    },
    renderModuleId: "bfn-program-goals",
    renderModulePath: "@/components/accelerator/shell/ProgramGoalsWidget",
  },
  open_to: {
    component: OpenToWidget as ComponentType<Record<string, unknown>>,
    contract: {
      type: "open_to",
      requiredFields: ["visible.openTo"],
      optionalFields: [],
      emits: ["networking_interest_clicked", "open_to_connection_requested"],
      editableFields: ["visible.openTo"],
    },
    renderModuleId: "bfn-open-to",
    renderModulePath: "@/components/accelerator/shell/OpenToWidget",
  },
  contact: {
    component: ContactWidget as ComponentType<Record<string, unknown>>,
    contract: {
      type: "contact",
      requiredFields: ["visible.contact"],
      optionalFields: [],
      emits: ["schedule_clicked", "contact_link_clicked"],
      editableFields: ["visible.contact"],
    },
    renderModuleId: "bfn-contact",
    renderModulePath: "@/components/accelerator/shell/ContactWidget",
  },
};
