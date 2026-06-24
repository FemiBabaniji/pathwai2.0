"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Check, ChevronDown, Loader2 } from "lucide-react";
import type { RunbookFunctionContract } from "@/components/dashboard/accelerator/super-admin-inbox/SuperAdminInboxRunbookArtifacts";
import { runbookClassNames } from "@/components/dashboard/accelerator/super-admin-runbooks/SuperAdminRunbooksTokens";
import type { SuperAdminInboxWorkItem } from "@/lib/accelerator/platform/super-admin-inbox";

export function PromptFunctionFlowEditor({
  contract,
  item,
  onUpdated,
  selectedTenantSlug,
}: {
  contract: RunbookFunctionContract;
  item: SuperAdminInboxWorkItem;
  onUpdated: (item: SuperAdminInboxWorkItem) => void;
  selectedTenantSlug: string;
}) {
  const contractDraft = useMemo<PromptFunctionDraft>(() => ({
    aiConnectionLabel: contract.aiBinding.aiConnectionLabel,
    inputInstructions: contract.inputInstructions,
    outputLabel: contract.output.artifactLabel,
    prompt: contract.prompt,
  }), [
    contract.aiBinding.aiConnectionLabel,
    contract.inputInstructions,
    contract.output.artifactLabel,
    contract.prompt,
  ]);
  const [draft, setDraft] = useState(contractDraft);
  const [savedDraft, setSavedDraft] = useState(contractDraft);
  const [error, setError] = useState<string | null>(null);
  const [openStage, setOpenStage] = useState<RunbookStageId>("input");
  const [saving, setSaving] = useState(false);
  const dirty = !sameDraft(draft, savedDraft);

  useEffect(() => {
    setDraft(contractDraft);
    setSavedDraft(contractDraft);
  }, [contractDraft]);

  function updateDraft(updates: Partial<PromptFunctionDraft>) {
    setDraft((current) => ({ ...current, ...updates }));
  }

  async function save() {
    setSaving(true);
    setError(null);
    try {
      const response = await fetch(`/api/admin/accelerator/runbooks/${encodeURIComponent(item.id)}/prompt-function`, {
        body: JSON.stringify({
          ...draft,
          tenantSlug: selectedTenantSlug,
        }),
        headers: { "Content-Type": "application/json" },
        method: "PATCH",
      });
      const payload = await response.json() as { error?: string; workItem?: SuperAdminInboxWorkItem };
      if (!response.ok || !payload.workItem) {
        throw new Error(payload.error ?? "Failed to save prompt function.");
      }
      setSavedDraft(draft);
      onUpdated(payload.workItem);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Failed to save prompt function.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="grid gap-3">
      <PromptFunctionEditorHeader dirty={dirty} saving={saving} onSave={save} />
      <RunbookStageStack
        contract={contract}
        draft={draft}
        item={item}
        openStage={openStage}
        onDraftChange={updateDraft}
        onStageToggle={setOpenStage}
        selectedTenantSlug={selectedTenantSlug}
      />
      {error ? <div className="coarray-ws-danger-surface px-3 py-2 coarray-type-caption coarray-ws-text-danger">{error}</div> : null}
    </section>
  );
}

function PromptFunctionEditorHeader({
  dirty,
  onSave,
  saving,
}: {
  dirty: boolean;
  onSave: () => void;
  saving: boolean;
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-start">
      <div>
        <div className={runbookClassNames.titleSmall}>Runbook contract</div>
        <p className={runbookClassNames.bodyText}>Open one block, edit inline, save the versioned function contract.</p>
      </div>
      <button
        className="inline-flex h-8 items-center justify-center gap-1 rounded-[4px] coarray-ws-primary-control px-3 coarray-type-caption transition disabled:cursor-not-allowed disabled:opacity-70"
        disabled={!dirty || saving}
        onClick={onSave}
        type="button"
      >
        {saving ? <Loader2 className="animate-spin" size={13} /> : null}
        {saving ? "Saving" : dirty ? "Save" : "Saved"}
      </button>
    </div>
  );
}

function RunbookStageStack({
  contract,
  draft,
  item,
  openStage,
  onDraftChange,
  onStageToggle,
  selectedTenantSlug,
}: {
  contract: RunbookFunctionContract;
  draft: PromptFunctionDraft;
  item: SuperAdminInboxWorkItem;
  openStage: RunbookStageId;
  onDraftChange: (updates: Partial<PromptFunctionDraft>) => void;
  onStageToggle: (stage: RunbookStageId) => void;
  selectedTenantSlug: string;
}) {
  const stages = buildRunbookStages({ contract, draft, item });
  return (
    <div className="grid gap-0">
      {stages.map((stage, index) => (
        <RunbookStageBlock
          draft={draft}
          isLast={index === stages.length - 1}
          isOpen={openStage === stage.id}
          item={item}
          key={stage.id}
          onDraftChange={onDraftChange}
          onToggle={() => onStageToggle(stage.id)}
          selectedTenantSlug={selectedTenantSlug}
          stage={stage}
        />
      ))}
    </div>
  );
}

function RunbookStageBlock({
  draft,
  isLast,
  isOpen,
  item,
  onDraftChange,
  onToggle,
  selectedTenantSlug,
  stage,
}: {
  draft: PromptFunctionDraft;
  isLast: boolean;
  isOpen: boolean;
  item: SuperAdminInboxWorkItem;
  onDraftChange: (updates: Partial<PromptFunctionDraft>) => void;
  onToggle: () => void;
  selectedTenantSlug: string;
  stage: RunbookStage;
}) {
  return (
    <div className="grid grid-cols-[30px_minmax(0,1fr)] gap-3">
      <div className="grid justify-items-center">
        <span className={isOpen ? activeStageDotClassName : stageDotClassName}>{stage.order}</span>
        {!isLast ? <span className="min-h-5 w-px coarray-ws-surface-soft" /> : null}
      </div>
      <article className={isOpen ? openStageClassName : closedStageClassName}>
        <button
          aria-expanded={isOpen}
          className="grid w-full gap-2 px-4 py-4 text-left md:grid-cols-[minmax(0,1fr)_auto] md:items-center"
          onClick={onToggle}
          type="button"
        >
          <span className="min-w-0">
            <span className={runbookClassNames.caption}>{stage.label}</span>
            <span className="mt-1 block truncate coarray-type-body font-medium coarray-ws-text-ink">{stage.title}</span>
            <span className="mt-1 block truncate coarray-type-note coarray-ws-text-muted">{stage.summary}</span>
          </span>
          <span className={stageBadgeClassName}>{isOpen ? "editing" : stage.kind}</span>
        </button>
        {isOpen ? (
          <div className="px-4 pb-5 pt-1">
            <RunbookStageEditor
              draft={draft}
              item={item}
              onDraftChange={onDraftChange}
              selectedTenantSlug={selectedTenantSlug}
              stage={stage}
            />
          </div>
        ) : null}
      </article>
    </div>
  );
}

function RunbookStageEditor({
  draft,
  item,
  onDraftChange,
  selectedTenantSlug,
  stage,
}: {
  draft: PromptFunctionDraft;
  item: SuperAdminInboxWorkItem;
  onDraftChange: (updates: Partial<PromptFunctionDraft>) => void;
  selectedTenantSlug: string;
  stage: RunbookStage;
}) {
  if (stage.id === "input") return <InputStageEditor item={item} />;
  if (stage.id === "ai") return <AiStageEditor draft={draft} onDraftChange={onDraftChange} selectedTenantSlug={selectedTenantSlug} />;
  if (stage.id === "prompt") return <PromptStageEditor draft={draft} onDraftChange={onDraftChange} />;
  return <OutputStageEditor draft={draft} onDraftChange={onDraftChange} />;
}

function InputStageEditor({ item }: { item: SuperAdminInboxWorkItem }) {
  const sourceOptions = useMemo<RuntimeDropdownOption[]>(() => [{
    label: `${formatSourceKind(item.sourceKind)}${item.sourceRefs.length > 0 ? ` / ${item.sourceRefs.length} ref${item.sourceRefs.length === 1 ? "" : "s"}` : ""}`,
    value: "inbox-source",
  }], [item.sourceKind, item.sourceRefs.length]);
  const memberOptions = useMemo<RuntimeDropdownOption[]>(() => [{
    label: item.memberLabel ?? "Tenant-wide",
    value: "selected-member",
  }], [item.memberLabel]);

  return (
    <div className="grid gap-3">
      <div className="grid gap-3 md:grid-cols-2">
        <label className={runbookClassNames.field}>
          <span className={runbookClassNames.caption}>Source</span>
          <RuntimeInputDropdown options={sourceOptions} />
        </label>
        <label className={runbookClassNames.field}>
          <span className={runbookClassNames.caption}>Member</span>
          <RuntimeInputDropdown options={memberOptions} />
        </label>
      </div>
      <details className="border-b coarray-ws-border">
        <summary className="cursor-pointer list-none py-3 text-[14px] font-medium leading-6 coarray-ws-text-ink">Preview input packet</summary>
        <div className="grid gap-2 pb-3">
          <RuntimeInputPreview label="Request" value={item.requestedOutcome} />
          <RuntimeInputPreview label="Source note" value={item.sourceExcerpt} />
          <RuntimeInputPreview label="Managed object" value={item.managedObjectId ?? item.memberId ?? "tenant context"} />
        </div>
      </details>
      <div className="text-[14px] leading-6 coarray-ws-text-muted">The selected source and member become the runtime input packet for the AI/MCP tool.</div>
    </div>
  );
}

function RuntimeInputDropdown({ options }: { options: readonly RuntimeDropdownOption[] }) {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState(options[0]?.value ?? "");
  const rootRef = useRef<HTMLDivElement | null>(null);
  const selectedValue = options.some((option) => option.value === value) ? value : (options[0]?.value ?? "");
  const selected = options.find((option) => option.value === selectedValue);

  useEffect(() => {
    if (!open) return;
    function handlePointerDown(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  return (
    <div className="relative" ref={rootRef}>
      <button
        aria-expanded={open}
        aria-haspopup="listbox"
        className={runtimeDropdownTriggerClassName}
        onClick={() => setOpen((current) => !current)}
        type="button"
      >
        <span className="truncate">{selected?.label ?? "Select"}</span>
        <ChevronDown aria-hidden="true" className={`shrink-0 transition ${open ? "rotate-180" : ""}`} size={17} />
      </button>
      {open ? (
        <div className={runtimeDropdownMenuClassName} role="listbox">
          {options.map((option) => {
            const active = option.value === selectedValue;
            return (
              <button
                aria-selected={active}
                className={active ? runtimeDropdownOptionActiveClassName : runtimeDropdownOptionClassName}
                key={option.value}
                onClick={() => {
                  setValue(option.value);
                  setOpen(false);
                }}
                role="option"
                type="button"
              >
                <Check aria-hidden="true" className={active ? "opacity-100" : "opacity-0"} size={16} />
                <span className="truncate">{option.label}</span>
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

function RuntimeInputPreview({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid gap-1">
      <span className={runbookClassNames.caption}>{label}</span>
      <span className="break-words text-[14px] leading-6 coarray-ws-text-muted">{value}</span>
    </div>
  );
}

function AiStageEditor({ draft, onDraftChange, selectedTenantSlug }: StageEditorProps & { selectedTenantSlug: string }) {
  return (
    <div className="grid gap-2 md:grid-cols-[minmax(0,1fr)_auto]">
      <label className={runbookClassNames.field}>
        <span className={runbookClassNames.caption}>Approved AI binding</span>
        <select className={flowInputClassName} onChange={(event) => onDraftChange({ aiConnectionLabel: event.target.value })} value={draft.aiConnectionLabel}>
          <option>Tenant-approved external AI</option>
          <option>ChatGPT</option>
          <option>Claude</option>
          <option>MCP-backed tool</option>
        </select>
      </label>
      <Link className={`${flowActionClassName} self-end`} href={`/admin/accelerator/mcp?tenantSlug=${encodeURIComponent(selectedTenantSlug)}`}>Manage connection</Link>
    </div>
  );
}

function PromptStageEditor({ draft, onDraftChange }: StageEditorProps) {
  return (
    <label className={runbookClassNames.field}>
      <span className={runbookClassNames.caption}>Versioned reusable prompt</span>
      <textarea className={`${flowTextareaClassName} min-h-[170px]`} onChange={(event) => onDraftChange({ prompt: event.target.value })} value={draft.prompt} />
      <span className={flowHintClassName}>This prompt becomes the reusable module behind the generated runbook function.</span>
    </label>
  );
}

function OutputStageEditor({ draft, onDraftChange }: StageEditorProps) {
  return (
    <label className={runbookClassNames.field}>
      <span className={runbookClassNames.caption}>Saved output receipt</span>
      <input className={flowInputClassName} onChange={(event) => onDraftChange({ outputLabel: event.target.value })} value={draft.outputLabel} />
      <span className={flowHintClassName}>Every execution should save the artifact, prompt version, approval state, and run receipt.</span>
    </label>
  );
}

function buildRunbookStages({
  contract,
  draft,
  item,
}: {
  contract: RunbookFunctionContract;
  draft: PromptFunctionDraft;
  item: SuperAdminInboxWorkItem;
}): readonly RunbookStage[] {
  return [
    { id: "input", kind: "connected", label: "Input", order: "01", summary: item.memberLabel ?? item.requestedOutcome, title: "Member + inbox context" },
    { id: "ai", kind: "binding", label: "AI", order: "02", summary: draft.aiConnectionLabel, title: "Tenant-approved AI connection" },
    { id: "prompt", kind: "versioned", label: "Prompt", order: "03", summary: contract.aiBinding.promptModuleId, title: "Reusable prompt module" },
    { id: "output", kind: "receipt", label: "Output", order: "04", summary: draft.outputLabel, title: "Saved artifact and approval" },
  ];
}

function formatSourceKind(value: string) {
  return value.replaceAll("_", " ");
}

type PromptFunctionDraft = {
  aiConnectionLabel: string;
  inputInstructions: string;
  outputLabel: string;
  prompt: string;
};

type RunbookStageId = "input" | "ai" | "prompt" | "output";

type RunbookStage = {
  id: RunbookStageId;
  kind: string;
  label: string;
  order: string;
  summary: string;
  title: string;
};

type RuntimeDropdownOption = {
  label: string;
  value: string;
};

type StageEditorProps = {
  draft: PromptFunctionDraft;
  onDraftChange: (updates: Partial<PromptFunctionDraft>) => void;
};

function sameDraft(left: PromptFunctionDraft, right: PromptFunctionDraft) {
  return left.aiConnectionLabel === right.aiConnectionLabel
    && left.inputInstructions === right.inputInstructions
    && left.outputLabel === right.outputLabel
    && left.prompt === right.prompt;
}

const flowActionClassName = runbookClassNames.flowAction;
const flowHintClassName = runbookClassNames.flowHint;
const flowInputClassName = runbookClassNames.flowInput;
const flowTextareaClassName = runbookClassNames.flowTextarea;
const activeStageDotClassName = "grid h-7 w-7 place-items-center rounded-full coarray-ws-primary-control coarray-type-caption font-semibold";
const closedStageClassName = "mb-3 overflow-hidden border-b coarray-ws-border";
const openStageClassName = "mb-3 overflow-hidden border-b coarray-ws-border";
const stageBadgeClassName = "justify-self-start rounded-[4px] border coarray-ws-border coarray-ws-surface px-2 py-1 coarray-type-caption coarray-ws-text-muted md:justify-self-end";
const stageDotClassName = "grid h-7 w-7 place-items-center rounded-full border coarray-ws-border coarray-ws-surface coarray-type-caption coarray-ws-text-muted";
const runtimeDropdownMenuClassName = "absolute left-0 right-0 top-[calc(100%+6px)] z-30 grid overflow-hidden rounded-[4px] border coarray-ws-border coarray-ws-bg-page py-1 coarray-ws-shadow-soft";
const runtimeDropdownOptionActiveClassName = "grid min-h-10 w-full grid-cols-[18px_minmax(0,1fr)] items-center gap-2 px-2 text-left text-[15px] font-medium leading-6 coarray-ws-text-ink transition coarray-ws-hover-row";
const runtimeDropdownOptionClassName = "grid min-h-10 w-full grid-cols-[18px_minmax(0,1fr)] items-center gap-2 px-2 text-left text-[15px] leading-6 coarray-ws-text-ink transition coarray-ws-hover-row";
const runtimeDropdownTriggerClassName = "flex min-h-10 w-full items-center justify-between gap-3 border-b coarray-ws-border bg-transparent py-2 text-left text-[15px] leading-6 coarray-ws-text-ink outline-none transition coarray-ws-focus";
