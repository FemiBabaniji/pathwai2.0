"use client";

import { PathwaiButton, PathwaiButtonRow, PathwaiFrame, PathwaiTag } from "@/components/pathwai";
import type { OperatorReviewTask, OperatorWorkspaceSnapshot } from "@/lib/accelerator/operator-workspace";
import { pathwaiStyle } from "@/lib/design-system/pathwai/style";
import { pathwaiTypographyTokens as T } from "@/lib/design-system/typography/tokens";
import { formatTimestamp } from "./format";
import { OperatorWorkspaceCompactFactGrid, OperatorWorkspaceCompactHeader, OperatorWorkspacePanel } from "./PathwaiOperatorWorkspacePrimitives";

export default function WorkspaceOnboardingPanel({
  snapshot,
  task,
}: {
  snapshot: OperatorWorkspaceSnapshot;
  task: OperatorReviewTask | null;
}) {
  const onboardingState = snapshot.onboardingState;
  if (!onboardingState) {
    return <OperatorWorkspacePanel padding="14px"><OperatorWorkspaceCompactHeader label="Workspace onboarding" detail="Tenant onboarding details are not available in the current workspace snapshot." /></OperatorWorkspacePanel>;
  }

  const incompleteSteps = onboardingState.steps.filter((step) => !step.done);
  const nextStep = incompleteSteps[0] ?? null;

  return (
    <div style={{ display: "grid", gap: 14 }}>
      <OperatorWorkspacePanel padding="16px">
        <div style={{ display: "grid", gap: 12 }}>
          <OperatorWorkspaceCompactHeader
            label="Workspace onboarding"
            detail={onboardingState.isComplete ? "Tenant onboarding is complete. Any remaining follow-up can be resolved directly from the operator backlog." : `${onboardingState.completedCount} of ${onboardingState.totalSteps} steps are complete. The next open step is ready for operator follow-through.`}
            meta={<div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}><PathwaiTag tone={onboardingState.isComplete ? "success" : "warning"}>{onboardingState.isComplete ? "complete" : `${incompleteSteps.length} open`}</PathwaiTag><PathwaiTag tone="neutral">Started {formatTimestamp(onboardingState.startedAt)}</PathwaiTag></div>}
          />
          <OperatorWorkspaceCompactFactGrid items={[{ label: "Completed", value: `${onboardingState.completedCount}/${onboardingState.totalSteps}` }, { label: "Open steps", value: String(incompleteSteps.length) }, { label: "Banner state", value: onboardingState.shouldShowBanner ? "Visible" : "Dismissed" }, { label: "Completion stamp", value: onboardingState.completedAt ? formatTimestamp(onboardingState.completedAt) : "Not completed" }]} />
          {task ? <OnboardingTaskExplanation task={task} /> : null}
          {nextStep ? <NextStepCard step={nextStep} /> : null}
        </div>
      </OperatorWorkspacePanel>

      <OperatorWorkspacePanel padding="14px">
        <OperatorWorkspaceCompactHeader label="Onboarding checklist" detail="Each step reflects the shared tenant onboarding state used elsewhere in the product." meta={<PathwaiTag tone="neutral">{onboardingState.steps.length} steps</PathwaiTag>} />
        <div style={{ display: "grid", gap: 10 }}>
          {onboardingState.steps.map((step) => (
            <PathwaiFrame key={step.key} tone={step.done ? "soft" : "surface"} style={{ padding: "14px 16px", display: "grid", gap: 8 }}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "flex-start", flexWrap: "wrap" }}>
                <div style={{ display: "grid", gap: 4 }}>
                  <div style={{ color: pathwaiStyle.palette.text, ...T.cardBody, fontWeight: 500 }}>{step.title}</div>
                  <div style={{ color: pathwaiStyle.palette.textMuted, ...T.cardBody }}>{step.description}</div>
                </div>
                <PathwaiTag tone={step.done ? "success" : "warning"}>{step.done ? "done" : "open"}</PathwaiTag>
              </div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                <PathwaiTag tone="neutral">{step.key.replace(/_/g, " ")}</PathwaiTag>
                <PathwaiTag tone="neutral">{step.derivation.replace(/_/g, " ")}</PathwaiTag>
              </div>
              {!step.done ? <PathwaiButtonRow gap={8}><PathwaiButton href={step.cta.href} colorway="surface" size="compact">{step.cta.label}</PathwaiButton></PathwaiButtonRow> : null}
            </PathwaiFrame>
          ))}
        </div>
      </OperatorWorkspacePanel>
    </div>
  );
}

function OnboardingTaskExplanation({ task }: { task: OperatorReviewTask }) {
  return (
    <PathwaiFrame tone="soft" style={{ padding: "14px 16px", display: "grid", gap: 8 }}>
      <div style={{ color: pathwaiStyle.palette.textSoft, ...T.monoLabel }}>Why this task exists</div>
      <div style={{ color: pathwaiStyle.palette.text, ...T.cardBody, fontWeight: 500 }}>{task.summary}</div>
      <div style={{ color: pathwaiStyle.palette.textMuted, ...T.cardBody }}>{task.automationRationale ?? "The tenant onboarding automation rule surfaced this as an operator follow-up."}</div>
      {task.automationResolution ? <div style={{ color: pathwaiStyle.palette.textSoft, ...T.monoLabel }}>Latest status: {task.automationResolution.status} at {formatTimestamp(task.automationResolution.updatedAt)}</div> : null}
    </PathwaiFrame>
  );
}

function NextStepCard({
  step,
}: {
  step: NonNullable<OperatorWorkspaceSnapshot["onboardingState"]>["steps"][number];
}) {
  return (
    <PathwaiFrame tone="surface" style={{ padding: "14px 16px", display: "grid", gap: 10 }}>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "flex-start", flexWrap: "wrap" }}>
        <div style={{ display: "grid", gap: 6 }}>
          <div style={{ color: pathwaiStyle.palette.textSoft, ...T.monoLabel }}>Next open step</div>
          <div style={{ color: pathwaiStyle.palette.text, ...T.cardTitle }}>{step.title}</div>
        </div>
        <PathwaiTag tone="warning">{step.derivation.replace(/_/g, " ")}</PathwaiTag>
      </div>
      <div style={{ color: pathwaiStyle.palette.textMuted, ...T.cardBody }}>{step.description}</div>
      <PathwaiButtonRow gap={8}><PathwaiButton href={step.cta.href} colorway="accent" size="compact">{step.cta.label}</PathwaiButton></PathwaiButtonRow>
    </PathwaiFrame>
  );
}
