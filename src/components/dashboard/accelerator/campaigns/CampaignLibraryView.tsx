"use client";

import dynamic from "next/dynamic";
import { Bell, Download, FileText, SendHorizontal, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import type { AcceleratorQuestionnaireWorkspaceTemplate } from "@/lib/accelerator/questionnaire-workspace";
import type { AcceleratorTenantWorkspaceUiConfig } from "@/lib/accelerator/workspace-ui";
import { SettingsBadge } from "@/components/dashboard/accelerator/settings/BfnSettingsUi";
import { AcceleratorWorkspaceTableFilterTabs } from "@/components/dashboard/accelerator/ui/AcceleratorWorkspaceTableToolbar";
import {
  AcceleratorWorkspaceActionLink,
  AcceleratorWorkspaceBadge,
} from "@/components/dashboard/accelerator/ui/AcceleratorWorkspacePrimitives";
import {
  PortalDropdownTrigger,
} from "@/components/portal-system/PortalDropdownPrimitives";
import {
  PortalStackDropdown,
  PortalStackOption,
} from "@/components/ui/portal-stack-dropdown";
import type { FounderCampaignConsolePreset } from "@/lib/accelerator/notifications/build-founder-campaign-console-data";
import CampaignLibraryCardView from "./CampaignLibraryCardView";
import CampaignLibraryListView from "./CampaignLibraryListView";
import type { CampaignWorkspaceUiConfig } from "./campaigns-ui";
import type { FounderCampaignConsoleResponse } from "./types";

const AcceleratorQuestionnairesWorkspace = dynamic(
  () => import("@/components/dashboard/accelerator/questionnaires/AcceleratorQuestionnairesWorkspace").then((module) => module.AcceleratorQuestionnairesWorkspace),
);

export default function CampaignLibraryView({
  campaignsHref,
  defaultPreset,
  exportHref,
  onCreateCampaign,
  onSelect,
  onToggleCampaignEnabled,
  presets,
  questionnaireAiHighlightColor = null,
  questionnaireTemplates,
  questionnaireTemplatesPromise,
  questionnaireWorkspaceUiConfig,
  questionnairesHref,
  result,
  selectedTemplateKey,
  tenantSlug,
  uiConfig,
  updatingTemplateKey,
}: {
  campaignsHref: string | null;
  defaultPreset: FounderCampaignConsolePreset | null;
  exportHref: string;
  onCreateCampaign: (templateKey: string) => void;
  onSelect: (templateKey: string) => void;
  onToggleCampaignEnabled: (templateKey: string, enabled: boolean) => void;
  presets: readonly FounderCampaignConsolePreset[];
  questionnaireAiHighlightColor?: string | null;
  questionnaireTemplates?: readonly AcceleratorQuestionnaireWorkspaceTemplate[];
  questionnaireTemplatesPromise?: Promise<readonly AcceleratorQuestionnaireWorkspaceTemplate[]>;
  questionnaireWorkspaceUiConfig: AcceleratorTenantWorkspaceUiConfig;
  questionnairesHref: string | null;
  result: FounderCampaignConsoleResponse | null;
  selectedTemplateKey: string;
  tenantSlug: string;
  uiConfig: CampaignWorkspaceUiConfig;
  updatingTemplateKey: string | null;
}) {
  const [openMenuTemplateKey, setOpenMenuTemplateKey] = useState<string | null>(null);
  const [libraryViewMode, setLibraryViewMode] = useState<"cards" | "list">("list");
  const [createMenuOpen, setCreateMenuOpen] = useState(false);
  const [creationSurface, setCreationSurface] = useState<"campaigns" | "questionnaires">("campaigns");
  const profileCheckPreset = presets.find((preset) => preset.source !== "questionnaire_automation") ?? defaultPreset;
  void questionnairesHref;

  useEffect(() => {
    function handleWindowClick() {
      setOpenMenuTemplateKey(null);
    }
    window.addEventListener("click", handleWindowClick);
    return () => window.removeEventListener("click", handleWindowClick);
  }, []);

  if (creationSurface === "questionnaires") {
    return (
      <AcceleratorQuestionnairesWorkspace
        aiHighlightColor={questionnaireAiHighlightColor}
        campaignsHref={campaignsHref}
        creationEntryMode="draft"
        mode="campaignCreation"
        onExit={() => setCreationSurface("campaigns")}
        tenantSlug={tenantSlug}
        templates={questionnaireTemplates}
        templatesPromise={questionnaireTemplatesPromise}
        transport={{
          templateApiBasePath: "/api/accelerator/questionnaires",
        }}
        uiConfig={questionnaireWorkspaceUiConfig}
      />
    );
  }

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden">
      <div className="shrink-0 flex items-center justify-between border-b px-7 py-3" style={{ background: "var(--color-bfn-bg)", borderColor: "var(--color-bfn-line)" }}>
        <div className="flex items-center gap-2 text-[13px]" style={{ color: "var(--color-bfn-ink-3)" }}>
          <AcceleratorWorkspaceBadge>{uiConfig.badgeLabel}</AcceleratorWorkspaceBadge>
          <span>{uiConfig.workspaceLabel}</span>
          <span style={{ color: "var(--color-bfn-ink-4)" }}>/</span>
          <span className="font-medium" style={{ color: "var(--color-bfn-ink)" }}>Campaigns</span>
        </div>
        <div className="flex items-center gap-2">
          <AcceleratorWorkspaceActionLink href={exportHref} download="campaign-workflows.csv">
            <Download size={14} />
            Export
          </AcceleratorWorkspaceActionLink>
          <PortalStackDropdown
            initial="root"
            onOpenChange={setCreateMenuOpen}
            open={createMenuOpen}
            trigger={(
              <PortalDropdownTrigger
                aria-expanded={createMenuOpen ? "true" : "false"}
                aria-label="New campaign"
                className="min-w-[154px] justify-start"
                icon={<SendHorizontal size={14} strokeWidth={1.8} />}
              >
                New campaign
              </PortalDropdownTrigger>
            )}
            views={{
              root: {
                id: "root",
                title: "Create campaign",
                subtext: "Pick the kind of workflow you want to start from.",
                render: ({ close }) => (
                  <>
                    <PortalStackOption
                      description="Profile quality, readiness, and context refresh nudges."
                      icon={<Sparkles size={15} strokeWidth={1.8} />}
                      label="Profile checks"
                      onClick={() => {
                        if (!profileCheckPreset) return;
                        close();
                        onCreateCampaign(profileCheckPreset.templateKey);
                      }}
                    />
                    <PortalStackOption
                      description="Pick an existing questionnaire or build a new one, then configure the campaign around it."
                      icon={<FileText size={15} strokeWidth={1.8} />}
                      label="Questionnaire based"
                      onClick={() => {
                        close();
                        setCreationSurface("questionnaires");
                      }}
                    />
                  </>
                ),
              },
            }}
          />
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-7 pb-20 pt-7">
        <div className="mx-auto max-w-[980px]">
          <h1 className="text-[22px] font-medium tracking-[-0.018em]" style={{ color: "var(--color-bfn-ink)" }}>Campaigns</h1>
          <p className="mt-1 max-w-[56ch] text-[13px]" style={{ color: "var(--color-bfn-ink-3)" }}>Founder communications that keep the network current.</p>
          <div className="mb-[22px] mt-6 flex flex-wrap items-end justify-between gap-3 border-b" style={{ borderColor: "var(--color-bfn-line)" }}>
            <div className="flex gap-1">
              <button type="button" className="inline-flex items-center gap-2 border-b-[1.5px] px-3 py-2.5 text-[13px]" style={{ borderBottomColor: "var(--color-bfn-ink)", color: "var(--color-bfn-ink)", fontWeight: 500 }}>
                <Sparkles size={13} strokeWidth={1.6} />
                My campaigns
                <span className="text-[11px]" style={{ color: "var(--color-bfn-ink-3)" }}>{presets.length.toLocaleString("en-US")}</span>
              </button>
              <span className="inline-flex items-center gap-2 border-b-[1.5px] px-3 py-2.5 text-[13px]" style={{ borderBottomColor: "transparent", color: "var(--color-bfn-ink-4)" }}>
                <Bell size={13} strokeWidth={1.6} />
                Templates
                <SettingsBadge value="Soon" />
              </span>
            </div>
            <div className="pb-2">
              <AcceleratorWorkspaceTableFilterTabs<"list" | "cards">
                activeId={libraryViewMode}
                items={[
                  { id: "list", label: "Table view" },
                  { id: "cards", label: "Card view" },
                ]}
                onChange={(value) => {
                  setOpenMenuTemplateKey(null);
                  setLibraryViewMode(value);
                }}
              />
            </div>
          </div>
          {libraryViewMode === "cards" ? (
            <CampaignLibraryCardView
              onMenuToggle={(templateKey) => setOpenMenuTemplateKey((current) => current === templateKey ? null : templateKey)}
              onSelect={onSelect}
              onToggleCampaignEnabled={onToggleCampaignEnabled}
              openMenuTemplateKey={openMenuTemplateKey}
              presets={presets}
              result={result}
              selectedTemplateKey={selectedTemplateKey}
              uiConfig={uiConfig}
              updatingTemplateKey={updatingTemplateKey}
            />
          ) : (
            <CampaignLibraryListView
              onMenuToggle={(templateKey) => setOpenMenuTemplateKey((current) => current === templateKey ? null : templateKey)}
              onSelect={onSelect}
              onToggleCampaignEnabled={onToggleCampaignEnabled}
              openMenuTemplateKey={openMenuTemplateKey}
              presets={presets}
              result={result}
              selectedTemplateKey={selectedTemplateKey}
              uiConfig={uiConfig}
              updatingTemplateKey={updatingTemplateKey}
            />
          )}
        </div>
      </div>
    </div>
  );
}
