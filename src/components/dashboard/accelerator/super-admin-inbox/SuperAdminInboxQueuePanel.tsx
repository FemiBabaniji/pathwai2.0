"use client";

import { useState } from "react";
import { Inbox } from "lucide-react";
import {
  computeSuperAdminInboxTriageCompleteness,
  type SuperAdminInboxTriageCompleteness,
  type SuperAdminInboxWorkItem,
} from "@/lib/accelerator/platform/super-admin-inbox";
import type { AcceleratorSolutionsTenantOption } from "@/lib/accelerator/workspace-pages/solutions-client-contracts";
import { DrilldownSection } from "./SuperAdminInboxDisclosure";
import { inboxClassNames } from "./SuperAdminInboxTokens";
import { OutcomeControl, type OutcomeInput } from "./SuperAdminInboxOutcomeControl";
import { CandidateReceipt } from "./SuperAdminInboxRunbookCandidateReceipt";
import { RunbookHandoffPanel } from "./SuperAdminInboxRunbookPanel";

export function WorkQueuePanel({
  items,
  onPromoted,
  onSelect,
  selectedItem,
  selectedTenant,
}: {
  items: readonly SuperAdminInboxWorkItem[];
  onPromoted: (item: SuperAdminInboxWorkItem) => void;
  onSelect: (id: string) => void;
  selectedItem: SuperAdminInboxWorkItem | null;
  selectedTenant: AcceleratorSolutionsTenantOption;
}) {
  const [promotingId, setPromotingId] = useState<string | null>(null);
  const [recordingOutcomeId, setRecordingOutcomeId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function promote(item: SuperAdminInboxWorkItem) {
    setPromotingId(item.id);
    setError(null);
    try {
      onPromoted(await postPromotion({ item, selectedTenant }));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Failed to promote work item.");
    } finally {
      setPromotingId(null);
    }
  }

  async function recordOutcome(item: SuperAdminInboxWorkItem, input: OutcomeInput) {
    setRecordingOutcomeId(item.id);
    setError(null);
    try {
      onPromoted(await postOutcome({ input, item, selectedTenant }));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Failed to record outcome.");
    } finally {
      setRecordingOutcomeId(null);
    }
  }

  return (
    <section className={inboxClassNames.panel}>
      <QueueHeader count={items.length} />
      <div className="grid min-h-[640px]">
        <WorkItemList
          items={items}
          onSelect={onSelect}
          selectedItem={selectedItem}
        />
        <div className="min-w-0">
          {selectedItem ? (
            <WorkItemDetail
              error={error}
              item={selectedItem}
              onUpdated={onPromoted}
              onPromote={promote}
              onRecordOutcome={recordOutcome}
              outcomeSubmitting={recordingOutcomeId === selectedItem.id}
              promoting={promotingId === selectedItem.id}
              selectedTenant={selectedTenant}
            />
          ) : items.length > 0 ? (
            <EmptyQueue />
          ) : (
            null
          )}
        </div>
      </div>
    </section>
  );
}

function QueueHeader({ count }: { count: number }) {
  return (
    <div className={inboxClassNames.panelHeader}>
      <div>
        <div className={inboxClassNames.titleSmall}>Work queue</div>
        <p className={`mt-1 ${inboxClassNames.bodyText}`}>Manual work that can become software.</p>
      </div>
      <span className={inboxClassNames.monoPill}>
        {count} item{count === 1 ? "" : "s"}
      </span>
    </div>
  );
}

function WorkItemList({
  items,
  onSelect,
  selectedItem,
}: {
  items: readonly SuperAdminInboxWorkItem[];
  onSelect: (id: string) => void;
  selectedItem: SuperAdminInboxWorkItem | null;
}) {
  return (
    <div className={inboxClassNames.tableWrap}>
      <div className={inboxClassNames.table} role="table" aria-label="Work queue">
        <div className={inboxClassNames.tableHeader} role="row">
          <span>Request</span>
          <span>Owner</span>
          <span>Stage</span>
          <span>Updated</span>
        </div>
        {items.length === 0 ? (
          <div className="min-h-[360px] border-b coarray-ws-border">
            <EmptyQueue />
          </div>
        ) : (
          items.map((item) => (
            <button
              className={item.id === selectedItem?.id ? selectedQueueRowClassName : queueRowClassName}
              key={item.id}
              onClick={() => onSelect(item.id)}
              role="row"
              type="button"
            >
              <span className="min-w-0" role="cell">
                <span className="block truncate coarray-type-control font-medium coarray-ws-text-ink">{item.title}</span>
                <span className="mt-1 block truncate coarray-type-note coarray-ws-text-muted">{item.requestedOutcome}</span>
              </span>
              <span className="min-w-0 truncate coarray-type-note coarray-ws-text-muted" role="cell">{item.memberLabel ?? "Tenant-wide"}</span>
              <span className="flex min-w-0 flex-wrap items-center gap-2" role="cell">
                <StatusPill label={item.status} />
                <span className="truncate coarray-type-note coarray-ws-text-muted">{item.automationStage.replaceAll("_", " ")}</span>
              </span>
              <span className={inboxClassNames.mono} role="cell">{formatShortDate(item.updatedAt)}</span>
            </button>
          ))
        )}
      </div>
    </div>
  );
}

function WorkItemDetail({
  error,
  item,
  onUpdated,
  onPromote,
  onRecordOutcome,
  outcomeSubmitting,
  promoting,
  selectedTenant,
}: {
  error: string | null;
  item: SuperAdminInboxWorkItem;
  onUpdated: (item: SuperAdminInboxWorkItem) => void;
  onPromote: (item: SuperAdminInboxWorkItem) => void;
  onRecordOutcome: (item: SuperAdminInboxWorkItem, input: OutcomeInput) => void;
  outcomeSubmitting: boolean;
  promoting: boolean;
  selectedTenant: AcceleratorSolutionsTenantOption;
}) {
  const [openDetail, setOpenDetail] = useState<"automation" | "evidence" | "outcome" | "promotion" | null>(null);
  const promoted = item.automationStage === "runbook_candidate" || item.status === "promoted";
  const completeness = computeSuperAdminInboxTriageCompleteness(item);
  return (
    <div className="grid gap-6 px-5 py-6 md:px-6">
      <WorkItemSummary item={item} />
      <WorkItemFacts item={item} />
      <div className="grid gap-2">
        <DrilldownSection
          meta={item.sourceRefs.length > 0 ? `${item.sourceRefs.length} refs` : "source excerpt"}
          open={openDetail === "evidence"}
          title="Evidence"
          onToggle={() => setOpenDetail((current) => current === "evidence" ? null : "evidence")}
        >
          <SourceExcerpt text={item.sourceExcerpt} />
        </DrilldownSection>
        <DrilldownSection
          meta={item.triage.manualOutcomeNotes ? "recorded" : "needed"}
          open={openDetail === "outcome"}
          title="Manual outcome"
          onToggle={() => setOpenDetail((current) => current === "outcome" ? null : "outcome")}
        >
          <OutcomeControl
            item={item}
            onRecordOutcome={onRecordOutcome}
            submitting={outcomeSubmitting}
          />
        </DrilldownSection>
        <DrilldownSection
          meta={promoted ? "candidate created" : completeness.complete ? "ready" : `${completeness.missing.length} missing`}
          open={openDetail === "promotion"}
          title="Promotion"
          onToggle={() => setOpenDetail((current) => current === "promotion" ? null : "promotion")}
        >
          <PromotionControl
            completeness={completeness}
            error={error}
            item={item}
            onPromote={onPromote}
            promoted={promoted}
            promoting={promoting}
          />
        </DrilldownSection>
        <DrilldownSection
          meta={runbookStatusLabel(item)}
          open={openDetail === "automation"}
          title="Runbook and handoff"
          onToggle={() => setOpenDetail((current) => current === "automation" ? null : "automation")}
        >
          <RunbookHandoffPanel
            item={item}
            selectedTenant={selectedTenant}
            onUpdated={onUpdated}
          />
        </DrilldownSection>
      </div>
    </div>
  );
}

function runbookStatusLabel(item: SuperAdminInboxWorkItem) {
  if (item.handoffPlan) return "handoff generated";
  if (item.runbookArtifact) return "in runbooks";
  if (!item.triage.manualOutcomeNotes) return "record outcome first";
  if (item.artifactRefs.length === 0) return "artifact needed";
  return "ready";
}

function WorkItemSummary({ item }: { item: SuperAdminInboxWorkItem }) {
  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <StatusPill label={item.status} />
        <span className={inboxClassNames.monoPill}>{item.priority}</span>
        <span className={inboxClassNames.monoPill}>{item.sourceKind.replaceAll("_", " ")}</span>
      </div>
      <h2 className="mt-4 break-words coarray-type-section-title">{item.title}</h2>
      <p className="coarray-type-body mt-3 max-w-4xl break-words">{item.requestedOutcome}</p>
    </div>
  );
}

function WorkItemFacts({ item }: { item: SuperAdminInboxWorkItem }) {
  return (
    <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
      <Fact label="Member" value={item.memberLabel ?? "Tenant-wide"} />
      <Fact label="Automation stage" value={item.automationStage.replaceAll("_", " ")} />
      <Fact label="Repeatability" value={`${item.repeatabilityScore}/100`} />
      <Fact label="Owner" value={item.ownerEmail ?? "Unassigned"} />
    </div>
  );
}

function SourceExcerpt({ text }: { text: string }) {
  return (
    <div>
      <div className="max-h-[180px] overflow-y-auto break-words rounded-[4px] border coarray-ws-border coarray-ws-bg-raised p-4 coarray-type-note coarray-ws-text-ink">
        {text}
      </div>
    </div>
  );
}

function PromotionControl({
  completeness,
  error,
  item,
  onPromote,
  promoted,
  promoting,
}: {
  completeness: SuperAdminInboxTriageCompleteness;
  error: string | null;
  item: SuperAdminInboxWorkItem;
  onPromote: (item: SuperAdminInboxWorkItem) => void;
  promoted: boolean;
  promoting: boolean;
}) {
  return (
    <div>
      <div className={`mb-3 ${inboxClassNames.caption}`}>Promotion</div>
      <button
        className={`${inboxClassNames.primaryButton} h-9`}
        disabled={promoted || promoting || !completeness.complete}
        onClick={() => onPromote(item)}
        type="button"
      >
        {promoted ? "Runbook candidate created" : promoting ? "Promoting..." : "Promote to runbook candidate"}
      </button>
      {!promoted && !completeness.complete ? (
        <div className={`mt-3 ${inboxClassNames.warningText}`}>
          Missing before promotion: {completeness.missing.join(", ")}.
        </div>
      ) : null}
      {item.runbookCandidate ? <CandidateReceipt candidate={item.runbookCandidate} /> : null}
      {error ? <InlineError message={error} /> : null}
    </div>
  );
}

async function postPromotion(args: {
  item: SuperAdminInboxWorkItem;
  selectedTenant: AcceleratorSolutionsTenantOption;
}) {
  const response = await fetch(`/api/admin/accelerator/inbox/work-items/${encodeURIComponent(args.item.id)}/runbook-candidate`, {
    body: JSON.stringify({ tenantSlug: args.selectedTenant.tenantSlug }),
    headers: { "Content-Type": "application/json" },
    method: "POST",
  });
  const payload = await response.json() as { error?: string; workItem?: SuperAdminInboxWorkItem };
  if (!response.ok || !payload.workItem) {
    throw new Error(payload.error ?? "Failed to promote work item.");
  }
  return payload.workItem;
}

async function postOutcome(args: {
  input: OutcomeInput;
  item: SuperAdminInboxWorkItem;
  selectedTenant: AcceleratorSolutionsTenantOption;
}) {
  const response = await fetch(`/api/admin/accelerator/inbox/work-items/${encodeURIComponent(args.item.id)}/outcome`, {
    body: JSON.stringify({
      artifactLabel: args.input.artifactLabel,
      artifactUrl: args.input.artifactUrl,
      outcomeNotes: args.input.outcomeNotes,
      tenantSlug: args.selectedTenant.tenantSlug,
    }),
    headers: { "Content-Type": "application/json" },
    method: "POST",
  });
  const payload = await response.json() as { error?: string; workItem?: SuperAdminInboxWorkItem };
  if (!response.ok || !payload.workItem) {
    throw new Error(payload.error ?? "Failed to record outcome.");
  }
  return payload.workItem;
}

function EmptyQueue() {
  return (
    <div className="grid min-h-[240px] place-items-center px-4 py-10 text-center">
      <div>
        <Inbox className="mx-auto mb-3 coarray-ws-text-faint" size={22} />
        <div className={inboxClassNames.titleSmall}>No durable work items yet</div>
        <p className={`mx-auto mt-2 max-w-sm ${inboxClassNames.bodyText}`}>
          Capture a real client request to create the first tenant-scoped work item.
        </p>
      </div>
    </div>
  );
}

function InlineError({ message }: { message: string }) {
  return (
    <div className={`mt-3 ${inboxClassNames.error}`}>
      {message}
    </div>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className={`${inboxClassNames.sectionSurface} px-3 py-3`}>
      <div className={inboxClassNames.caption}>{label}</div>
      <div className="mt-1 truncate coarray-type-note coarray-ws-text-ink">{value}</div>
    </div>
  );
}

function StatusPill({ label }: { label: string }) {
  const promoted = label === "promoted";
  return (
    <span className={promoted ? promotedPillClassName : statusPillClassName}>
      {label.replaceAll("_", " ")}
    </span>
  );
}

function formatShortDate(value: string | null) {
  if (!value) return "new";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "new";
  return new Intl.DateTimeFormat("en", {
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    month: "short",
  }).format(date);
}

const queueRowClassName = inboxClassNames.row;
const selectedQueueRowClassName = inboxClassNames.rowSelected;
const statusPillClassName = inboxClassNames.monoPill;
const promotedPillClassName = "rounded-[4px] border coarray-ws-success-surface px-2 py-1 coarray-type-mono coarray-ws-text-success";
