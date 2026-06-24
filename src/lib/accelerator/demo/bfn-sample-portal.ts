import type { AcceleratorDataPack, AcceleratorPresentation } from "@/lib/accelerator/packet/types";
import type { LoadedAcceleratorTemplate } from "@/lib/accelerator/repositories/template-repository.types";
import {
  STARTUP_PORTFOLIO_TEMPLATE,
  buildAcceleratorTemplateDraftFromTemplate,
} from "@/lib/accelerator/templates";
import { buildAcceleratorPresentation } from "@/lib/accelerator/projection/build-presentation";
import { buildAcceleratorWorkspacePaths } from "@/lib/accelerator/workspace-routes";
import { buildBfnSamplePortalDataPack } from "@/lib/accelerator/demo/bfn-sample-portal-data";

export const BFN_SAMPLE_PORTAL_PATH = "/bfn-uoft/sample-portal";

const BFN_SYSTEM_HEADING_FONT = [
  "system-ui",
  "-apple-system",
  "BlinkMacSystemFont",
  "\"SF Pro Text\"",
  "\"Segoe UI\"",
  "sans-serif",
].join(", ");

const BFN_SYSTEM_BODY_FONT = [
  "system-ui",
  "-apple-system",
  "BlinkMacSystemFont",
  "\"SF Pro Text\"",
  "\"Segoe UI\"",
  "sans-serif",
].join(", ");

export function buildBfnSamplePortalTemplate(): LoadedAcceleratorTemplate {
  const workspacePaths = buildAcceleratorWorkspacePaths("bfn-uoft");

  return {
    tenantId: "tenant-bfn-sample",
    templateId: "sample-bfn-startup-portfolio",
    versionId: "sample-bfn-startup-portfolio-v1",
    slug: STARTUP_PORTFOLIO_TEMPLATE.slug,
    ref: "bfn_sample_startup_portfolio",
    name: "BFN Sample Founder Profile",
    summary: "Standalone white-label BFN sample portal outside the intake database.",
    fleetId: null,
    version: 1,
    productConfig: {
      tenantId: "tenant-bfn-sample",
      tenantSlug: "bfn-uoft",
      tenantName: "BFN Incubator UofT",
      brandName: "BFN Incubator UofT",
      brandLogoSrc: null,
      brandLogoAlt: null,
      defaultAiHighlightColor: null,
      preset: {
        key: "bfn_networking",
        name: "BFN Networking",
        enabledPages: [
          "directory",
          "fleet",
          "requests",
          "results",
          "campaigns",
          "questionnaires",
          "records",
          "ask",
          "rollout",
          "settings",
        ],
        themePresetKey: "accelerator_editorial",
        shellPresetKey: "accelerator_editorial_shell",
        workspaceStructureKey: "founder_portfolio_editorial_v1",
        widgetSetKey: "accelerator_portfolio_editorial_v1",
        documentsFilterCapabilityPresetKey: "founder_portfolio_default_v1",
        terminologyProfileKey: "default_founder_networking_v1",
        intakeMappingProfileKey: "bfn_founder_intake_v1",
        sourceMappingProfileKey: "bfn_airtable_founder_intake_v1",
        notificationPresetKey: "bfn_founder_notifications_v1",
        capabilityPresetKey: "networking_default",
        securityProfile: "standard",
        directoryAccessPolicy: "member_or_portal_holder",
        description: "Editorial networking-first founder experience tuned for the BFN incubator.",
      },
      presetKey: "bfn_networking",
      enabledPages: [
        "directory",
        "fleet",
        "requests",
        "results",
        "campaigns",
        "questionnaires",
        "records",
        "ask",
        "rollout",
        "settings",
      ],
      shellPresetKey: "accelerator_editorial_shell",
      themePresetKey: "accelerator_editorial",
      workspaceStructureKey: "founder_portfolio_editorial_v1",
      widgetSetKey: "accelerator_portfolio_editorial_v1",
      documentsFilterCapabilityPresetKey: "founder_portfolio_default_v1",
      terminologyProfileKey: "default_founder_networking_v1",
      intakeMappingProfileKey: "bfn_founder_intake_v1",
      sourceMappingProfileKey: "bfn_airtable_founder_intake_v1",
      notificationPresetKey: "bfn_founder_notifications_v1",
      publicRouteStyle: "default_host",
      securityProfile: "standard",
      directoryAccessPolicy: "member_or_portal_holder",
      rbac: null,
      paths: {
        founderIntake: "/founder-intake",
        directory: "/directory",
        dashboard: workspacePaths.dashboard,
        campaigns: workspacePaths.campaigns,
      },
    },
    draft: buildAcceleratorTemplateDraftFromTemplate({
      ...STARTUP_PORTFOLIO_TEMPLATE,
      theme: {
        ...STARTUP_PORTFOLIO_TEMPLATE.theme,
        background: "linear-gradient(180deg, #f1f6fb 0%, #f7fbff 100%)",
        surface: "#ffffff",
        surfaceAlt: "#eef4fb",
        text: "#13294b",
        mutedText: "#52657f",
        accent: "#0f2c69",
        accentSoft: "#d9e6fb",
        border: "rgba(15, 44, 105, 0.14)",
        headingFont: BFN_SYSTEM_HEADING_FONT,
        bodyFont: BFN_SYSTEM_BODY_FONT,
      },
    }),
  };
}

export { buildBfnSamplePortalDataPack };

export function buildBfnSamplePortalPresentation(
  template: LoadedAcceleratorTemplate,
  dataPack: AcceleratorDataPack,
): AcceleratorPresentation {
  return buildAcceleratorPresentation({
    template,
    dataPack,
  });
}
