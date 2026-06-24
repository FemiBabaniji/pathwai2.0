import {
  formatToken,
  type HandoffPlan,
  type PromptModuleArtifact,
  type RunbookArtifact,
} from "./SuperAdminInboxRunbookArtifacts";
import { inboxClassNames } from "./SuperAdminInboxTokens";

export function RunbookReceipt({ artifact }: { artifact: RunbookArtifact }) {
  return (
    <div className="grid gap-4 px-4 pb-4">
      <div className="grid gap-2 sm:grid-cols-3">
        <ReceiptFact label="Workflow" value={artifact.workflowName} />
        <ReceiptFact label="Owner" value={formatToken(artifact.owner)} />
        <ReceiptFact label="Runbook" value={artifact.runbookId} />
      </div>
      <ReceiptList items={artifact.stepByStepSop} title="Step-by-step SOP" />
      <ReceiptList items={artifact.requiredInputs} title="Required inputs" />
      <ReceiptList items={artifact.approvalPoints} title="Approval points" />
      <ReceiptList items={artifact.toolsConnectorsNeeded} title="Tools and connectors" />
      <PromptModule module={artifact.reusablePromptModule} />
      <ReceiptList items={artifact.failureCases} title="Failure cases" />
    </div>
  );
}

export function HandoffReceipt({ plan }: { plan: HandoffPlan }) {
  return (
    <div className="grid gap-4 px-4 pb-4">
      <div className="grid gap-2 sm:grid-cols-3">
        <ReceiptFact label="Workflow" value={plan.workflow} />
        <ReceiptFact label="Recommended mode" value={formatToken(plan.recommendedMode)} />
        <ReceiptFact label="Training" value={`${plan.trainingRequiredSessions} session${plan.trainingRequiredSessions === 1 ? "" : "s"}`} />
        <ReceiptFact label="Risk" value={plan.risk} />
        <ReceiptFact label="Coverage" value={`${plan.automationCoverage}%`} />
        <ReceiptFact label="Judgment" value={plan.remainingHumanJudgment} />
      </div>
      <ReceiptList items={plan.trainingChecklist} title="Training checklist" />
      <ReceiptList items={plan.clientFacingDocs} title="Client-facing docs" />
      <ReceiptList items={plan.permissions} title="Permissions" />
      <ReceiptList items={plan.sampleRuns} title="Sample runs" />
      <ReceiptList items={plan.sandboxExercises} title="Sandbox exercises" />
    </div>
  );
}

function PromptModule({ module }: { module: PromptModuleArtifact | null }) {
  if (!module) return null;
  return (
    <div>
      <div className={receiptHeadingClassName}>Reusable prompt/module</div>
      <div className="rounded-[4px] border coarray-ws-border coarray-ws-surface p-3">
        <div className="coarray-type-mono coarray-ws-text-ink">{module.moduleId}</div>
        <p className={`mt-2 ${inboxClassNames.bodyText}`}>{module.prompt}</p>
      </div>
    </div>
  );
}

function ReceiptList({ items, title }: { items: readonly string[]; title: string }) {
  if (items.length === 0) return null;
  return (
    <div>
      <div className={receiptHeadingClassName}>{title}</div>
      <ol className="grid gap-1">
        {items.map((item, index) => (
          <li className="grid grid-cols-[20px_1fr] gap-2 coarray-type-note coarray-ws-text-ink" key={`${title}-${index}`}>
            <span className={inboxClassNames.mono}>{index + 1}</span>
            <span>{item}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

function ReceiptFact({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0 rounded-[4px] border coarray-ws-border coarray-ws-surface px-3 py-3">
      <div className={receiptHeadingClassName}>{label}</div>
      <div className="mt-1 truncate coarray-type-note coarray-ws-text-ink">{value}</div>
    </div>
  );
}

const receiptHeadingClassName = inboxClassNames.caption;
