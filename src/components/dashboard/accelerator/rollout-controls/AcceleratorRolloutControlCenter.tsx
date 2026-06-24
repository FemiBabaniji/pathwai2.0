"use client";

import { Suspense, use, useState } from "react";
import { useRouter } from "next/navigation";
import {
  PathwaiButton,
  PathwaiButtonRow,
  PathwaiFrame,
  PathwaiSectionHeader,
  PathwaiStatsStrip,
  PathwaiTag,
} from "@/components/pathwai";
import type { OperatorWorkspaceSnapshot } from "@/lib/accelerator/operator-workspace";
import { pathwaiStyle } from "@/lib/design-system/pathwai/style";
import { pathwaiTypographyTokens as T } from "@/lib/design-system/typography/tokens";
import {
  RolloutAirtableFounderIntakeCard,
  RolloutControlCenterLoading,
  RolloutExperimentAutomationGrid,
} from "./AcceleratorRolloutControlCenterSections";

export function AcceleratorRolloutControlCenter(args: {
  campaignsHref?: string | null;
  dashboardHref?: string | null;
  fleetHref?: string | null;
  rolloutSummary?: NonNullable<OperatorWorkspaceSnapshot["rolloutSummary"]>;
  rolloutSummaryPromise?: Promise<NonNullable<OperatorWorkspaceSnapshot["rolloutSummary"]>>;
  tenantName: string;
}) {
  const router = useRouter();
  const [rolloutActionKey, setRolloutActionKey] = useState<string | null>(null);

  return (
    <Suspense fallback={<RolloutControlCenterLoading />}>
      <AcceleratorRolloutControlCenterResolved
        {...args}
        rolloutActionKey={rolloutActionKey}
        routerRefresh={router.refresh}
        setRolloutActionKey={setRolloutActionKey}
      />
    </Suspense>
  );
}

function AcceleratorRolloutControlCenterResolved(args: {
  campaignsHref?: string | null;
  dashboardHref?: string | null;
  fleetHref?: string | null;
  rolloutSummary?: NonNullable<OperatorWorkspaceSnapshot["rolloutSummary"]>;
  rolloutSummaryPromise?: Promise<NonNullable<OperatorWorkspaceSnapshot["rolloutSummary"]>>;
  rolloutActionKey: string | null;
  routerRefresh: () => void;
  setRolloutActionKey: (value: string | null) => void;
  tenantName: string;
}) {
  const rolloutSummary = args.rolloutSummaryPromise
    ? use(args.rolloutSummaryPromise)
    : args.rolloutSummary;
  if (!rolloutSummary) {
    throw new Error("Rollout control center requires rolloutSummary or rolloutSummaryPromise.");
  }
  const rolloutActionKey = args.rolloutActionKey;

  async function updateRollout(payload: Record<string, unknown>, actionKey: string) {
    args.setRolloutActionKey(actionKey);
    try {
      const response = await fetch("/api/accelerator/rollout", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });
      const result = await response.json().catch(() => null) as { error?: string } | null;
      if (!response.ok) {
        throw new Error(result?.error ?? "Failed to update rollout controls.");
      }
      args.routerRefresh();
    } catch (error) {
      console.error("[accelerator-rollout] update failed", error);
    } finally {
      args.setRolloutActionKey(null);
    }
  }

  const pausedFeatureCount = Object.values(rolloutSummary.rollout.features).filter((feature) => !feature.enabled).length;
  const runningExperimentCount = rolloutSummary.rollout.experimentControls.filter((control) => control.status === "running").length;
  const healthSummary = rolloutSummary.health;
  const airtableFounderIntake = rolloutSummary.airtableFounderIntake ?? null;
  const warningFeatureCount = healthSummary
    ? healthSummary.features.filter((feature) => feature.primaryMetric.status !== "healthy").length
    : 0;
  const warningExperimentCount = healthSummary
    ? healthSummary.experiments.filter((experiment) => experiment.primaryMetric.status !== "healthy").length
    : 0;

  return (
    <div
      style={{
        minHeight: "100vh",
        background: pathwaiStyle.palette.canvas,
        padding: "20px",
        display: "grid",
        gap: 16,
      }}
    >
      <PathwaiFrame tone="surface" style={{ padding: "20px", display: "grid", gap: 18 }}>
        <PathwaiSectionHeader
          eyebrow="Tenant rollout controls"
          title={`${args.tenantName} rollout`}
          body="Feature flags, experiments, and automation rules live here as their own accelerator page so tenant controls stay out of the operator backlog surface."
          titleSize="clamp(24px, 2.4vw, 34px)"
          bodyMaxWidth={560}
        />

        <PathwaiButtonRow gap={8}>
          {args.dashboardHref ? (
            <PathwaiButton href={args.dashboardHref} colorway="surface" size="compact">
              Dashboard
            </PathwaiButton>
          ) : null}
          {args.fleetHref ? (
            <PathwaiButton href={args.fleetHref} colorway="surface" size="compact">
              Fleet
            </PathwaiButton>
          ) : null}
          {args.campaignsHref ? (
            <PathwaiButton href={args.campaignsHref} colorway="surface" size="compact">
              Campaigns
            </PathwaiButton>
          ) : null}
        </PathwaiButtonRow>

        <PathwaiStatsStrip
          items={[
            { label: "Rollout state", value: rolloutSummary.rollout.rolloutState.replace(/_/g, " ") },
            { label: "Feature pauses", value: String(pausedFeatureCount) },
            { label: "Automation rules", value: String(rolloutSummary.automationRules.length) },
            { label: "Running experiments", value: String(runningExperimentCount) },
          ]}
        />
      </PathwaiFrame>

      <div
        style={{
          display: "grid",
          gap: 16,
          gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
          alignItems: "start",
        }}
      >
        <PathwaiFrame tone="surface" style={{ padding: "18px", display: "grid", gap: 14 }}>
          <div style={{ display: "grid", gap: 6 }}>
            <div style={{ color: pathwaiStyle.palette.text, ...T.cardTitle }}>Tenant rollout state</div>
            <div style={{ color: pathwaiStyle.palette.textMuted, ...T.cardBody }}>
              Move the tenant between enabled, pilot, and paused without burying the state change inside the operator workspace.
            </div>
          </div>

          <PathwaiButtonRow gap={8}>
            {(["enabled", "pilot", "paused"] as const).map((rolloutState) => (
              <PathwaiButton
                key={rolloutState}
                colorway={rolloutSummary.rollout.rolloutState === rolloutState ? "accent" : "surface"}
                size="compact"
                onClick={() => void updateRollout({
                  action: "set_rollout_state",
                  rolloutState,
                }, `state:${rolloutState}`)}
                disabled={rolloutActionKey !== null}
              >
                {rolloutActionKey === `state:${rolloutState}` ? "Updating..." : rolloutState.replace(/_/g, " ")}
              </PathwaiButton>
            ))}
          </PathwaiButtonRow>

          <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
            <PathwaiTag tone="neutral">{rolloutSummary.rollout.updatedAt ? `Updated ${rolloutSummary.rollout.updatedAt}` : "Timestamp pending"}</PathwaiTag>
            {healthSummary ? (
              <PathwaiTag tone={warningFeatureCount > 0 || warningExperimentCount > 0 ? "warning" : "success"}>
                {warningFeatureCount + warningExperimentCount} health warning{warningFeatureCount + warningExperimentCount === 1 ? "" : "s"}
              </PathwaiTag>
            ) : null}
          </div>
        </PathwaiFrame>

        <PathwaiFrame tone="surface" style={{ padding: "18px", display: "grid", gap: 14 }}>
          <div style={{ display: "grid", gap: 6 }}>
            <div style={{ color: pathwaiStyle.palette.text, ...T.cardTitle }}>Rollout health</div>
            <div style={{ color: pathwaiStyle.palette.textMuted, ...T.cardBody }}>
              Analytics-backed guardrails stay attached to feature flags and experiments here so operators can spot pressure before widening rollout.
            </div>
          </div>

          {healthSummary ? (
            <PathwaiStatsStrip
              items={[
                { label: "Feature health checks", value: String(healthSummary.features.length) },
                { label: "Feature warnings", value: String(warningFeatureCount) },
                { label: "Experiment checks", value: String(healthSummary.experiments.length) },
                { label: "Experiment warnings", value: String(warningExperimentCount) },
              ]}
            />
          ) : (
            <div style={{ color: pathwaiStyle.palette.textMuted, ...T.cardBody }}>
              Rollout health will appear after the analytics snapshot refresh path has data for this tenant.
            </div>
          )}
        </PathwaiFrame>
      </div>

      <PathwaiFrame tone="surface" style={{ padding: "18px", display: "grid", gap: 14 }}>
        <div style={{ display: "grid", gap: 6 }}>
          <div style={{ color: pathwaiStyle.palette.text, ...T.cardTitle }}>Core founder features</div>
          <div style={{ color: pathwaiStyle.palette.textMuted, ...T.cardBody }}>
            These flags govern the founder-facing accelerator surfaces that share the same rollout evaluation path at request time and in background jobs.
          </div>
        </div>

        <div
          style={{
            display: "grid",
            gap: 12,
            gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
          }}
        >
          {(["founder_context_agent", "founder_ai_search", "founder_intro_recommendations"] as const).map((featureKey) => {
            const evaluation = rolloutSummary.rollout.features[featureKey];
            return (
              <PathwaiFrame
                key={featureKey}
                tone="soft"
                style={{ padding: "14px 16px", display: "grid", gap: 8 }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "flex-start" }}>
                  <div style={{ color: pathwaiStyle.palette.text, ...T.cardBody, fontWeight: 500 }}>
                    {featureKey.replace(/_/g, " ")}
                  </div>
                  <PathwaiTag tone={evaluation.enabled ? "success" : "warning"}>
                    {evaluation.enabled ? "enabled" : "paused"}
                  </PathwaiTag>
                </div>
                <div style={{ color: pathwaiStyle.palette.textMuted, ...T.cardBody }}>
                  {evaluation.reason}
                </div>
                <PathwaiButton
                  colorway={evaluation.enabled ? "surface" : "accent"}
                  size="compact"
                  onClick={() => void updateRollout({
                    action: "set_feature_flag",
                    featureKey,
                    enabled: !evaluation.enabled,
                  }, `feature:${featureKey}`)}
                  disabled={rolloutActionKey !== null}
                >
                  {rolloutActionKey === `feature:${featureKey}`
                    ? "Updating..."
                    : evaluation.enabled
                      ? "Pause feature"
                      : "Enable feature"}
                </PathwaiButton>
              </PathwaiFrame>
            );
          })}
        </div>
      </PathwaiFrame>

      {airtableFounderIntake ? <RolloutAirtableFounderIntakeCard airtableFounderIntake={airtableFounderIntake} /> : null}

      <RolloutExperimentAutomationGrid
        healthSummary={healthSummary}
        rolloutActionKey={rolloutActionKey}
        rolloutSummary={rolloutSummary}
        updateRollout={(payload, actionKey) => void updateRollout(payload, actionKey)}
      />
    </div>
  );
}
