"use client";

import { ArrowDown, ArrowRight, ArrowUp, Plus } from "lucide-react";
import { useMemo } from "react";
import { SettingsGroup, SettingsRow } from "@/components/dashboard/accelerator/settings/settings-ui-layout";
import { SettingsSelect, SettingsToggle } from "@/components/dashboard/accelerator/settings/settings-ui-forms";
import { AcceleratorWorkspaceActionButton } from "@/components/dashboard/accelerator/ui/AcceleratorWorkspacePrimitives";
import {
  AcceleratorWorkspaceTable,
  AcceleratorWorkspaceTableCell,
  AcceleratorWorkspaceTableColumn,
  AcceleratorWorkspaceTableRow,
} from "@/components/dashboard/accelerator/ui/AcceleratorWorkspaceTable";
import {
  buildBlockOrderState,
  type SolutionBuilderBlockRow,
  type SolutionBuilderModel,
  type SolutionBuilderRuntimeWidget,
} from "@/lib/accelerator/solutions-builder";
import {
  SolutionBuilderBadge,
  SolutionBuilderKeyValueList,
  SolutionBuilderMono,
  SolutionBuilderPanel,
  SolutionBuilderStatus,
  SolutionBuilderSurface,
} from "./SolutionBuilderPrimitives";

const BLOCK_COLUMNS: readonly AcceleratorWorkspaceTableColumn[] = [
  { key: "order", label: "#", width: "56px" },
  { key: "block", label: "Block", width: "34%" },
  { key: "source", label: "Source", width: "24%" },
  { key: "status", label: "Status", width: "16%" },
  { key: "size", label: "Size", width: "12%" },
  { key: "move", label: "", width: "48px" },
];

export function SolutionBuilderDesignSurface({
  model,
}: {
  model: SolutionBuilderModel;
}) {
  const blockState = useMemo(() => buildBlockOrderState(model.blocks), [model.blocks]);

  return (
    <SolutionBuilderSurface
      actions={(
        <>
          <AcceleratorWorkspaceActionButton>Preview</AcceleratorWorkspaceActionButton>
          <AcceleratorWorkspaceActionButton>
            Continue
            <ArrowRight size={14} />
          </AcceleratorWorkspaceActionButton>
        </>
      )}
      description="A form-first builder for audience, sources, ordered blocks, and read-only runtime preview."
      eyebrow="Draft / Cedar Trust"
      title="Cedar Trust member portfolio"
    >
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-5">
          <DraftSetupPanel />
          <AudiencePanel />
          <BindingsPanel model={model} />
          <BlocksPanel blocks={blockState.orderedBlocks} ready={blockState.ready} />
        </div>
        <RuntimePreviewPanel widgets={model.tenantRuntime.widgets} />
      </div>
    </SolutionBuilderSurface>
  );
}

function DraftSetupPanel() {
  return (
    <SolutionBuilderPanel title="Draft setup" subtitle="Adapted into settings primitives, not a custom modal.">
      <div className="px-4 py-2">
        <SettingsGroup title="Create draft">
          <SettingsRow
            label="Solution name"
            description="Stored as solution_drafts.name."
            control={<SolutionBuilderMono>Cedar Trust member portfolio</SolutionBuilderMono>}
          />
          <SettingsRow
            label="Start from template"
            description="Clones a reusable block graph from the template registry."
            control={(
              <SettingsSelect value="member_portfolio" onChange={() => undefined}>
                <option value="member_portfolio">Member portfolio</option>
                <option value="client_engagement">Client engagement</option>
                <option value="portfolio_overview">Portfolio overview</option>
                <option value="blank">Blank</option>
              </SettingsSelect>
            )}
          />
          <SettingsRow
            label="Tenant"
            description="Creates the first tenant binding record."
            control={(
              <SettingsSelect value="cedar_trust" onChange={() => undefined}>
                <option value="cedar_trust">Cedar Trust</option>
              </SettingsSelect>
            )}
          />
        </SettingsGroup>
      </div>
    </SolutionBuilderPanel>
  );
}

function AudiencePanel() {
  return (
    <SolutionBuilderPanel title="Audience" subtitle="Portal object class and member scope are explicit.">
      <div className="px-4 py-2">
        <SettingsGroup title="Runtime scope">
          <SettingsRow
            label="Member class"
            control={(
              <SettingsSelect value="individual_investor" onChange={() => undefined}>
                <option value="individual_investor">Individual investor</option>
              </SettingsSelect>
            )}
          />
          <SettingsRow
            label="Portal type"
            control={(
              <SettingsSelect value="member" onChange={() => undefined}>
                <option value="member">Member</option>
              </SettingsSelect>
            )}
          />
          <SettingsRow label="Object class" control={<SolutionBuilderMono>portfolio_position</SolutionBuilderMono>} />
          <SettingsRow
            label="Read-only tenant preview"
            description="Preview reads through snapshot.read_runtime."
            control={<SettingsToggle checked onChange={() => undefined} />}
          />
        </SettingsGroup>
      </div>
    </SolutionBuilderPanel>
  );
}

function BindingsPanel({ model }: { model: SolutionBuilderModel }) {
  return (
    <SolutionBuilderPanel title="Data sources" subtitle="Every binding maps to a backend primitive.">
      <SolutionBuilderKeyValueList
        rows={model.bindings.map((binding) => ({
          label: binding.label,
          meta: binding.primitive,
          status: binding.status,
          value: binding.source,
        }))}
      />
    </SolutionBuilderPanel>
  );
}

function BlocksPanel({
  blocks,
  ready,
}: {
  blocks: readonly SolutionBuilderBlockRow[];
  ready: boolean;
}) {
  return (
    <SolutionBuilderPanel
      title="Visible blocks"
      subtitle={ready ? "Ordered block graph is publishable." : "Block graph needs attention."}
    >
      <div className="p-3">
        <AcceleratorWorkspaceTable columns={BLOCK_COLUMNS} minWidth="720px">
          {blocks.map((block) => (
            <BlockRow key={block.id} block={block} />
          ))}
        </AcceleratorWorkspaceTable>
        <div className="mt-3">
          <AcceleratorWorkspaceActionButton>
            <Plus size={14} />
            Add block
          </AcceleratorWorkspaceActionButton>
        </div>
      </div>
    </SolutionBuilderPanel>
  );
}

function RuntimePreviewPanel({
  widgets,
}: {
  widgets: readonly SolutionBuilderRuntimeWidget[];
}) {
  return (
    <SolutionBuilderPanel title="Member preview" subtitle="Read-only projection of runtime widgets.">
      <div className="grid gap-3 p-3">
        {widgets.map((widget) => (
          <div key={widget.id} className="rounded-[8px] border bg-white p-3" style={{ borderColor: "var(--color-bfn-line)" }}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-[12px] font-medium" style={{ color: "var(--color-bfn-ink)" }}>{widget.label}</div>
                <div className="mt-1 text-[22px] font-medium" style={{ color: "var(--color-bfn-ink)" }}>
                  {widget.value}
                </div>
              </div>
              <SolutionBuilderStatus status={widget.status} />
            </div>
            <div className="mt-3">
              <SolutionBuilderMono>{widget.source}</SolutionBuilderMono>
            </div>
          </div>
        ))}
      </div>
    </SolutionBuilderPanel>
  );
}

function BlockRow({ block }: { block: SolutionBuilderBlockRow }) {
  return (
    <AcceleratorWorkspaceTableRow>
      <AcceleratorWorkspaceTableCell>
        <SolutionBuilderMono>{block.order}</SolutionBuilderMono>
      </AcceleratorWorkspaceTableCell>
      <AcceleratorWorkspaceTableCell>
        <div className="min-w-0">
          <div className="truncate text-[13px] font-medium" style={{ color: "var(--color-bfn-ink)" }}>
            {block.title}
          </div>
          <div className="mt-0.5">
            <SolutionBuilderMono>{block.primitive}</SolutionBuilderMono>
          </div>
        </div>
      </AcceleratorWorkspaceTableCell>
      <AcceleratorWorkspaceTableCell>
        <SolutionBuilderMono>{block.source}</SolutionBuilderMono>
      </AcceleratorWorkspaceTableCell>
      <AcceleratorWorkspaceTableCell>
        <SolutionBuilderStatus status={block.status} />
      </AcceleratorWorkspaceTableCell>
      <AcceleratorWorkspaceTableCell>
        <SolutionBuilderBadge>{block.size}</SolutionBuilderBadge>
      </AcceleratorWorkspaceTableCell>
      <AcceleratorWorkspaceTableCell align="center">
        <div className="flex items-center justify-center gap-1">
          <AcceleratorWorkspaceActionButton
            aria-label={`Move ${block.title} up`}
            className="h-7 w-7 px-0"
            disabled={block.order === 1}
            title={`Move ${block.title} up`}
          >
            <ArrowUp size={13} />
          </AcceleratorWorkspaceActionButton>
          <AcceleratorWorkspaceActionButton
            aria-label={`Move ${block.title} down`}
            className="h-7 w-7 px-0"
            title={`Move ${block.title} down`}
          >
            <ArrowDown size={13} />
          </AcceleratorWorkspaceActionButton>
        </div>
      </AcceleratorWorkspaceTableCell>
    </AcceleratorWorkspaceTableRow>
  );
}
