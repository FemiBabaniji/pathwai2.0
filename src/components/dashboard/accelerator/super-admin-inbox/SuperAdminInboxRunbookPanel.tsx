"use client";

import { useState } from "react";
import type { ReactNode } from "react";
import Link from "next/link";
import { BookOpen, GraduationCap, Loader2 } from "lucide-react";
import type { SuperAdminInboxWorkItem } from "@/lib/accelerator/platform/super-admin-inbox";
import type { AcceleratorSolutionsTenantOption } from "@/lib/accelerator/workspace-pages/solutions-client-contracts";
import { SlowExpand } from "./SuperAdminInboxDisclosure";
import {
  formatToken,
  readHandoff,
  readRunbook,
  type HandoffPlan,
  type RunbookArtifact,
} from "./SuperAdminInboxRunbookArtifacts";
import { HandoffReceipt, RunbookReceipt } from "./SuperAdminInboxRunbookReceipts";
import { inboxClassNames } from "./SuperAdminInboxTokens";

type Props = {
  item: SuperAdminInboxWorkItem;
  onUpdated: (item: SuperAdminInboxWorkItem) => void;
  selectedTenant: AcceleratorSolutionsTenantOption;
};

export function RunbookHandoffPanel({ item, onUpdated, selectedTenant }: Props) {
  const [ownerMode, setOwnerMode] = useState("hybrid");
  const [openArtifact, setOpenArtifact] = useState<"handoff" | "runbook" | null>(null);
  const [recommendedMode, setRecommendedMode] = useState("client_owned");
  const [submitting, setSubmitting] = useState<"runbook" | "handoff" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const runbook = readRunbook(item.runbookArtifact);
  const handoff = readHandoff(item.handoffPlan);
  const canGenerateRunbook = Boolean(item.triage.manualOutcomeNotes && item.artifactRefs.length > 0);

  async function generateRunbook() {
    setSubmitting("runbook");
    setError(null);
    try {
      onUpdated(await postGenerator({
        body: { ownerMode, tenantSlug: selectedTenant.tenantSlug },
        item,
        path: "runbook",
      }));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Failed to generate runbook.");
    } finally {
      setSubmitting(null);
    }
  }

  async function generateHandoff() {
    setSubmitting("handoff");
    setError(null);
    try {
      onUpdated(await postGenerator({
        body: { recommendedMode, tenantSlug: selectedTenant.tenantSlug },
        item,
        path: "handoff",
      }));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Failed to generate handoff plan.");
    } finally {
      setSubmitting(null);
    }
  }

  return (
    <div className="grid gap-3">
      <RunbookGenerator
        canGenerate={canGenerateRunbook}
        open={openArtifact === "runbook"}
        ownerMode={ownerMode}
        runbook={runbook}
        setOwnerMode={setOwnerMode}
        submitting={submitting === "runbook"}
        onToggle={() => setOpenArtifact((current) => current === "runbook" ? null : "runbook")}
        onGenerate={generateRunbook}
      />
      <HandoffGenerator
        handoff={handoff}
        open={openArtifact === "handoff"}
        recommendedMode={recommendedMode}
        runbookReady={Boolean(runbook)}
        setRecommendedMode={setRecommendedMode}
        submitting={submitting === "handoff"}
        onToggle={() => setOpenArtifact((current) => current === "handoff" ? null : "handoff")}
        onGenerate={generateHandoff}
      />
      {error ? <InlineError message={error} /> : null}
      {runbook ? (
        <Link
          className="inline-flex w-fit items-center rounded-[4px] border coarray-ws-border coarray-ws-surface px-3 py-2 coarray-type-control coarray-ws-text-ink transition coarray-ws-hover-nav"
          href={`/admin/accelerator/runbooks?tenantSlug=${encodeURIComponent(selectedTenant.tenantSlug)}`}
        >
          Open in Runbooks
        </Link>
      ) : null}
    </div>
  );
}

function RunbookGenerator({
  canGenerate,
  onGenerate,
  onToggle,
  open,
  ownerMode,
  runbook,
  setOwnerMode,
  submitting,
}: {
  canGenerate: boolean;
  onGenerate: () => void;
  onToggle: () => void;
  open: boolean;
  ownerMode: string;
  runbook: RunbookArtifact | null;
  setOwnerMode: (value: string) => void;
  submitting: boolean;
}) {
  return (
    <section className={inboxClassNames.sectionSurface}>
      <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-start">
        <div className="px-4 py-4">
          <PanelTitle
            icon={<BookOpen size={15} />}
            subtitle={runbook ? `${runbook.stepByStepSop.length} SOP steps · ${runbook.failureCases.length} failure cases` : "Generate only after outcome evidence exists."}
            title="Runbook generator"
          />
        </div>
        <div className="flex flex-wrap gap-2 px-4 py-4 sm:justify-end">
          <SelectField
            ariaLabel="Runbook owner"
            disabled={submitting}
            onChange={setOwnerMode}
            options={[
              ["hybrid", "Hybrid"],
              ["coarray_team", "CoArray team"],
              ["client_team", "Client team"],
            ]}
            value={ownerMode}
          />
          <ActionButton disabled={!canGenerate || submitting} onClick={onGenerate}>
            {submitting ? <Loader2 className="animate-spin" size={13} /> : null}
            {runbook ? "Regenerate" : "Generate"}
          </ActionButton>
        </div>
      </div>
      {!canGenerate ? (
        <div className={`border-t coarray-ws-border px-4 py-3 ${inboxClassNames.warningText}`}>
          Record a manual outcome with artifact evidence before generating the SOP.
        </div>
      ) : null}
      {runbook ? (
        <ArtifactToggle
          label={open ? "Hide runbook details" : "Open runbook details"}
          meta={`${formatToken(runbook.owner)} · ${runbook.runbookId}`}
          open={open}
          onToggle={onToggle}
        >
          <RunbookReceipt artifact={runbook} />
        </ArtifactToggle>
      ) : null}
    </section>
  );
}

function HandoffGenerator({
  handoff,
  onGenerate,
  onToggle,
  open,
  recommendedMode,
  runbookReady,
  setRecommendedMode,
  submitting,
}: {
  handoff: HandoffPlan | null;
  onGenerate: () => void;
  onToggle: () => void;
  open: boolean;
  recommendedMode: string;
  runbookReady: boolean;
  setRecommendedMode: (value: string) => void;
  submitting: boolean;
}) {
  return (
    <section className={inboxClassNames.panel}>
      <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-start">
        <div className="px-4 py-4">
          <PanelTitle
            icon={<GraduationCap size={15} />}
            subtitle={handoff ? `${handoff.automationCoverage}% automated · ${handoff.trainingRequiredSessions} training sessions` : "Produce the month-three transition package."}
            title="Training and handoff mode"
          />
        </div>
        <div className="flex flex-wrap gap-2 px-4 py-4 sm:justify-end">
          <SelectField
            ariaLabel="Recommended handoff mode"
            disabled={submitting}
            onChange={setRecommendedMode}
            options={[
              ["client_owned", "Client-owned"],
              ["hybrid", "Hybrid"],
              ["coarray_managed", "CoArray-managed"],
            ]}
            value={recommendedMode}
          />
          <ActionButton disabled={!runbookReady || submitting} onClick={onGenerate}>
            {submitting ? <Loader2 className="animate-spin" size={13} /> : null}
            {handoff ? "Regenerate" : "Generate"}
          </ActionButton>
        </div>
      </div>
      {!runbookReady ? (
        <div className={`border-t coarray-ws-border px-4 py-3 ${inboxClassNames.warningText}`}>
          Generate the runbook before producing a training and handoff plan.
        </div>
      ) : null}
      {handoff ? (
        <ArtifactToggle
          label={open ? "Hide handoff details" : "Open handoff details"}
          meta={`${formatToken(handoff.recommendedMode)} · ${handoff.risk} risk`}
          open={open}
          onToggle={onToggle}
        >
          <HandoffReceipt plan={handoff} />
        </ArtifactToggle>
      ) : null}
    </section>
  );
}

function ArtifactToggle({
  children,
  label,
  meta,
  onToggle,
  open,
}: {
  children: ReactNode;
  label: string;
  meta: string;
  onToggle: () => void;
  open: boolean;
}) {
  return (
    <div className="border-t coarray-ws-border">
      <button
        className="grid w-full gap-2 px-4 py-3 text-left transition coarray-ws-hover-nav sm:grid-cols-[1fr_auto] sm:items-center"
        onClick={onToggle}
        type="button"
      >
        <span className={inboxClassNames.titleSmall}>{label}</span>
        <span className={inboxClassNames.mono}>{meta}</span>
      </button>
      <SlowExpand open={open}>{children}</SlowExpand>
    </div>
  );
}

function PanelTitle({
  icon,
  subtitle,
  title,
}: {
  icon: ReactNode;
  subtitle: string;
  title: string;
}) {
  return (
    <div>
      <div className="flex items-center gap-2 coarray-type-caption coarray-ws-text-ink">
        <span className="coarray-ws-text-muted">{icon}</span>
        {title}
      </div>
      <p className={`mt-1 ${inboxClassNames.bodyText}`}>{subtitle}</p>
    </div>
  );
}

function SelectField({
  ariaLabel,
  disabled,
  onChange,
  options,
  value,
}: {
  ariaLabel: string;
  disabled: boolean;
  onChange: (value: string) => void;
  options: readonly [string, string][];
  value: string;
}) {
  return (
    <select
      aria-label={ariaLabel}
      className="h-8 rounded-[4px] border coarray-ws-border coarray-ws-surface px-3 coarray-type-note coarray-ws-text-ink outline-none coarray-ws-focus coarray-ws-input-disabled disabled:cursor-not-allowed disabled:opacity-70"
      disabled={disabled}
      onChange={(event) => onChange(event.target.value)}
      value={value}
    >
      {options.map(([optionValue, label]) => (
        <option key={optionValue} value={optionValue}>{label}</option>
      ))}
    </select>
  );
}

function ActionButton({
  children,
  disabled,
  onClick,
}: {
  children: ReactNode;
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <button
      className={`${inboxClassNames.primaryButton} h-8`}
      disabled={disabled}
      onClick={onClick}
      type="button"
    >
      {children}
    </button>
  );
}

async function postGenerator(args: {
  body: Record<string, unknown>;
  item: SuperAdminInboxWorkItem;
  path: "runbook" | "handoff";
}) {
  const response = await fetch(`/api/admin/accelerator/inbox/work-items/${encodeURIComponent(args.item.id)}/${args.path}`, {
    body: JSON.stringify(args.body),
    headers: { "Content-Type": "application/json" },
    method: "POST",
  });
  const payload = await response.json() as { error?: string; workItem?: SuperAdminInboxWorkItem };
  if (!response.ok || !payload.workItem) {
    throw new Error(payload.error ?? "Failed to generate artifact.");
  }
  return payload.workItem;
}

function InlineError({ message }: { message: string }) {
  return (
    <div className={inboxClassNames.error}>
      {message}
    </div>
  );
}
