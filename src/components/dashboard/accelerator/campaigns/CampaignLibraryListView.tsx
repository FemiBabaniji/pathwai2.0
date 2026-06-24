"use client";

import type { ReactNode } from "react";
import {
  AcceleratorWorkspaceTable,
  AcceleratorWorkspaceTableCell,
  AcceleratorWorkspaceTableRow,
  type AcceleratorWorkspaceTableColumn,
} from "@/components/dashboard/accelerator/ui/AcceleratorWorkspaceTable";
import { AcceleratorWorkspaceStatusPill } from "@/components/dashboard/accelerator/ui/AcceleratorWorkspacePrimitives";
import { CampaignLibraryRowMenu } from "./CampaignLibraryRowMenu";
import { buildCardStatus, readCampaignDefinition, readDeliveryChannelLabel } from "./campaign-workflow-helpers";
import type { CampaignLibraryCollectionViewProps } from "./campaign-library-view-shared";

const CAMPAIGN_TABLE_COLUMNS = [
  { key: "campaign", label: "Campaign", width: "36%" },
  { key: "trigger", label: "Trigger", width: "28%" },
  { key: "audience", label: "Audience", width: "14%", align: "right" },
  { key: "state", label: "State", width: "17%" },
  { key: "actions", width: "5%" },
] satisfies readonly AcceleratorWorkspaceTableColumn[];

export default function CampaignLibraryListView({
  onMenuToggle,
  onSelect,
  onToggleCampaignEnabled,
  openMenuTemplateKey,
  presets,
  result,
  selectedTemplateKey,
  uiConfig,
  updatingTemplateKey,
}: CampaignLibraryCollectionViewProps) {
  return (
    <>
      <div
        className="divide-y overflow-hidden rounded-[8px] border lg:hidden"
        style={{
          background: "var(--color-bfn-surface)",
          borderColor: "var(--color-bfn-line)",
        }}
      >
        {presets.map((preset) => {
          const definition = readCampaignDefinition({ preset, uiConfig });
          const status = buildCardStatus({ preset, result });
          const selected = preset.templateKey === selectedTemplateKey;
          const templateUpdating = updatingTemplateKey === preset.templateKey;

          return (
            <div
              key={preset.templateKey}
              role="button"
              tabIndex={0}
              onClick={() => onSelect(preset.templateKey)}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  onSelect(preset.templateKey);
                }
              }}
              className="grid gap-3 px-4 py-4 text-left transition hover:bg-[rgba(27,27,24,0.018)]"
              style={{
                background: selected ? "rgba(27,27,24,0.02)" : "transparent",
                boxShadow: selected ? "inset 2px 0 0 var(--color-bfn-ink)" : "none",
              }}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div
                    className="text-[10.5px] uppercase tracking-[0.04em]"
                    style={{ color: "var(--color-bfn-ink-3)" }}
                  >
                    {definition.category}
                  </div>
                  <h2
                    className="mt-1 truncate text-[14px] font-medium tracking-[-0.01em]"
                    style={{ color: "var(--color-bfn-ink)" }}
                  >
                    {preset.title}
                  </h2>
                </div>
                <CampaignLibraryRowMenu
                  menuOpen={openMenuTemplateKey === preset.templateKey}
                  onEdit={() => onSelect(preset.templateKey)}
                  onMenuToggle={() => onMenuToggle(preset.templateKey)}
                  onToggleActive={(enabled) => onToggleCampaignEnabled(preset.templateKey, enabled)}
                  presetIsActive={preset.isActive}
                  templateUpdating={templateUpdating}
                />
              </div>

              <MobileField label="Trigger">
                <div className="grid gap-1">
                  <div className="text-[12.5px]" style={{ color: "var(--color-bfn-ink)" }}>
                    {definition.triggerLabel}
                  </div>
                  <div className="text-[12px]" style={{ color: "var(--color-bfn-ink-3)" }}>
                    {definition.messageLabel}
                  </div>
                </div>
              </MobileField>

              <div className="grid grid-cols-2 gap-3">
                <MobileField label="Audience">
                  <div className="grid gap-1 text-[12px]" style={{ color: "var(--color-bfn-ink-3)" }}>
                    <span>
                      <b style={{ color: "var(--color-bfn-ink)", fontWeight: 500 }}>
                        {preset.targetCount.toLocaleString("en-US")}
                      </b>{" "}
                      audience
                    </span>
                    <span>
                      <b style={{ color: "var(--color-bfn-ink)", fontWeight: 500 }}>
                        {preset.previewTargets.length.toLocaleString("en-US")}
                      </b>{" "}
                      preview
                    </span>
                  </div>
                </MobileField>

                <MobileField label="State">
                  <div className="grid gap-1">
                    <AcceleratorWorkspaceStatusPill tone={status.active ? "success" : "default"}>
                      {status.label}
                    </AcceleratorWorkspaceStatusPill>
                    <span className="text-[12px]" style={{ color: "var(--color-bfn-ink-3)" }}>
                      {readDeliveryChannelLabel(preset.deliveryChannel)}
                    </span>
                  </div>
                </MobileField>
              </div>
            </div>
          );
        })}
      </div>

      <AcceleratorWorkspaceTable
        className="hidden lg:block"
        columns={CAMPAIGN_TABLE_COLUMNS}
        minWidth="820px"
      >
        {presets.map((preset) => {
          const definition = readCampaignDefinition({ preset, uiConfig });
          const status = buildCardStatus({ preset, result });
          const selected = preset.templateKey === selectedTemplateKey;
          const templateUpdating = updatingTemplateKey === preset.templateKey;

          return (
            <AcceleratorWorkspaceTableRow
              key={preset.templateKey}
              selected={selected}
              tabIndex={0}
              onClick={() => onSelect(preset.templateKey)}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  onSelect(preset.templateKey);
                }
              }}
            >
              <AcceleratorWorkspaceTableCell selectedAccent={selected}>
                <div
                  className="text-[10.5px] uppercase tracking-[0.04em]"
                  style={{ color: "var(--color-bfn-ink-3)" }}
                >
                  {definition.category}
                </div>
                <h2
                  className="mt-1 text-[14px] font-medium tracking-[-0.01em]"
                  style={{ color: "var(--color-bfn-ink)" }}
                >
                  {preset.title}
                </h2>
              </AcceleratorWorkspaceTableCell>

              <AcceleratorWorkspaceTableCell>
                <div className="grid gap-1">
                  <div className="truncate text-[12.5px]" style={{ color: "var(--color-bfn-ink)" }}>
                    {definition.triggerLabel}
                  </div>
                  <div className="truncate text-[12px]" style={{ color: "var(--color-bfn-ink-3)" }}>
                    {definition.messageLabel}
                  </div>
                </div>
              </AcceleratorWorkspaceTableCell>

              <AcceleratorWorkspaceTableCell align="right">
                <div className="grid gap-1 text-[12px]" style={{ color: "var(--color-bfn-ink-3)" }}>
                  <span>
                    <b style={{ color: "var(--color-bfn-ink)", fontWeight: 500 }}>
                      {preset.targetCount.toLocaleString("en-US")}
                    </b>{" "}
                    audience
                  </span>
                  <span>
                    <b style={{ color: "var(--color-bfn-ink)", fontWeight: 500 }}>
                      {preset.previewTargets.length.toLocaleString("en-US")}
                    </b>{" "}
                    preview
                  </span>
                </div>
              </AcceleratorWorkspaceTableCell>

              <AcceleratorWorkspaceTableCell>
                <div className="grid gap-1">
                  <AcceleratorWorkspaceStatusPill tone={status.active ? "success" : "default"}>
                    {status.label}
                  </AcceleratorWorkspaceStatusPill>
                  <span className="text-[12px]" style={{ color: "var(--color-bfn-ink-3)" }}>
                    {readDeliveryChannelLabel(preset.deliveryChannel)}
                  </span>
                </div>
              </AcceleratorWorkspaceTableCell>

              <AcceleratorWorkspaceTableCell>
                <div className="flex justify-end">
                  <CampaignLibraryRowMenu
                    menuOpen={openMenuTemplateKey === preset.templateKey}
                    onEdit={() => onSelect(preset.templateKey)}
                    onMenuToggle={() => onMenuToggle(preset.templateKey)}
                    onToggleActive={(enabled) => onToggleCampaignEnabled(preset.templateKey, enabled)}
                    presetIsActive={preset.isActive}
                    templateUpdating={templateUpdating}
                  />
                </div>
              </AcceleratorWorkspaceTableCell>
            </AcceleratorWorkspaceTableRow>
          );
        })}
      </AcceleratorWorkspaceTable>
    </>
  );
}

function MobileField({
  children,
  label,
}: {
  children: ReactNode;
  label: string;
}) {
  return (
    <div className="min-w-0">
      <div
        className="text-[10.5px] uppercase tracking-[0.04em]"
        style={{ color: "var(--color-bfn-ink-3)" }}
      >
        {label}
      </div>
      <div className="mt-1">{children}</div>
    </div>
  );
}
