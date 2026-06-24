import {
  PathwaiButton,
  PathwaiFrame,
  PathwaiStatsStrip,
  PathwaiTag,
} from "@/components/pathwai";
import type { OperatorWorkspaceSnapshot } from "@/lib/accelerator/operator-workspace";
import { pathwaiStyle } from "@/lib/design-system/pathwai/style";
import { pathwaiTypographyTokens as T } from "@/lib/design-system/typography/tokens";

type RolloutSummary = NonNullable<OperatorWorkspaceSnapshot["rolloutSummary"]>;

export function RolloutAirtableFounderIntakeCard({
  airtableFounderIntake,
}: {
  airtableFounderIntake: NonNullable<RolloutSummary["airtableFounderIntake"]>;
}) {
  return (
    <PathwaiFrame tone="surface" style={{ padding: "18px", display: "grid", gap: 14 }}>
      <div style={{ display: "grid", gap: 6 }}>
        <div style={{ color: pathwaiStyle.palette.text, ...T.cardTitle }}>Airtable founder intake</div>
        <div style={{ color: pathwaiStyle.palette.textMuted, ...T.cardBody }}>
          Accepted founder records can push straight into the accelerator intake path. This rollout card keeps the webhook target, auth posture, and live sync footprint visible for operators.
        </div>
      </div>

      <PathwaiStatsStrip
        items={[
          { label: "Webhook auth", value: airtableFounderIntake.secretConfigured ? "configured" : "missing" },
          { label: "Linked portals", value: String(airtableFounderIntake.linkedPortalCount) },
          { label: "Airtable bases", value: String(airtableFounderIntake.baseCount) },
          { label: "Last sync", value: formatRolloutTimestamp(airtableFounderIntake.lastSeenAt) },
        ]}
      />

      <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
        <PathwaiTag tone={buildAirtableStatusTone(airtableFounderIntake.status)}>
          {buildAirtableStatusLabel(airtableFounderIntake.status)}
        </PathwaiTag>
        <PathwaiTag tone="neutral">tenant {airtableFounderIntake.tenantSlug}</PathwaiTag>
        <PathwaiTag tone="neutral">{airtableFounderIntake.activeSourceCount} active source{airtableFounderIntake.activeSourceCount === 1 ? "" : "s"}</PathwaiTag>
        {airtableFounderIntake.tableLabels.slice(0, 3).map((label) => (
          <PathwaiTag key={label} tone="neutral">{label}</PathwaiTag>
        ))}
      </div>

      <PathwaiFrame tone="soft" style={{ padding: "14px 16px", display: "grid", gap: 8 }}>
        <div style={{ color: pathwaiStyle.palette.text, ...T.cardBody, fontWeight: 500 }}>
          Webhook target
        </div>
        <div
          style={{
            color: pathwaiStyle.palette.text,
            ...T.cardBody,
            fontFamily: "var(--font-mono, ui-monospace, SFMono-Regular, Menlo, monospace)",
            overflowWrap: "anywhere",
          }}
        >
          POST {airtableFounderIntake.webhookUrl}
        </div>
        <div style={{ color: pathwaiStyle.palette.textMuted, ...T.cardBody }}>
          Send `tenantSlug`, `recordId`, and the Airtable `fields` payload. Authenticate with `Authorization: Bearer ...` or `x-airtable-ingestion-secret`.
        </div>
      </PathwaiFrame>

      {airtableFounderIntake.loadError ? (
        <div style={{ color: pathwaiStyle.palette.text, ...T.cardBody }}>
          Airtable sync signals could not be loaded: {airtableFounderIntake.loadError}
        </div>
      ) : !airtableFounderIntake.secretConfigured ? (
        <div style={{ color: pathwaiStyle.palette.text, ...T.cardBody }}>
          `AIRTABLE_INGESTION_SECRET` is not configured, so Airtable record pushes will be rejected until the environment secret is set.
        </div>
      ) : airtableFounderIntake.activeSourceCount === 0 ? (
        <div style={{ color: pathwaiStyle.palette.textMuted, ...T.cardBody }}>
          The webhook is ready, but no founder records have synced from Airtable for this tenant yet.
        </div>
      ) : (
        <div style={{ color: pathwaiStyle.palette.textMuted, ...T.cardBody }}>
          Airtable is already feeding {airtableFounderIntake.linkedPortalCount} founder portal{airtableFounderIntake.linkedPortalCount === 1 ? "" : "s"}.
        </div>
      )}
    </PathwaiFrame>
  );
}

export function RolloutExperimentAutomationGrid({
  healthSummary,
  rolloutActionKey,
  rolloutSummary,
  updateRollout,
}: {
  healthSummary: RolloutSummary["health"];
  rolloutActionKey: string | null;
  rolloutSummary: RolloutSummary;
  updateRollout: (payload: Record<string, unknown>, actionKey: string) => void;
}) {
  return (
    <div style={{ display: "grid", gap: 16, gridTemplateColumns: "minmax(0, 0.82fr) minmax(0, 1.18fr)", alignItems: "start" }}>
      <PathwaiFrame tone="surface" style={{ padding: "18px", display: "grid", gap: 14 }}>
        <div style={{ display: "grid", gap: 6 }}>
          <div style={{ color: pathwaiStyle.palette.text, ...T.cardTitle }}>Experiments</div>
          <div style={{ color: pathwaiStyle.palette.textMuted, ...T.cardBody }}>
            Deterministic experiment controls stay visible here alongside their latest health snapshot.
          </div>
        </div>

        {rolloutSummary.rollout.experimentControls.length > 0 ? (
          <div style={{ display: "grid", gap: 10 }}>
            {rolloutSummary.rollout.experimentControls.map((control) => {
              const health = healthSummary?.experiments.find((item) => item.key === control.key) ?? null;
              return (
                <PathwaiFrame key={control.key} tone="soft" style={{ padding: "14px 16px", display: "grid", gap: 8 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "flex-start" }}>
                    <div style={{ color: pathwaiStyle.palette.text, ...T.cardBody, fontWeight: 500 }}>
                      {control.key.replace(/_/g, " ")}
                    </div>
                    <PathwaiTag tone={control.status === "running" ? "accent" : "neutral"}>
                      {control.status}
                    </PathwaiTag>
                  </div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                    {health ? (
                      <PathwaiTag tone={buildHealthStatusTone(health.primaryMetric.status)}>
                        Primary metric {buildHealthStatusLabel(health.primaryMetric.status)}
                      </PathwaiTag>
                    ) : (
                      <PathwaiTag tone="neutral">Health pending</PathwaiTag>
                    )}
                  </div>
                </PathwaiFrame>
              );
            })}
          </div>
        ) : (
          <div style={{ color: pathwaiStyle.palette.textMuted, ...T.cardBody }}>
            No experiments are configured in the current rollout snapshot.
          </div>
        )}
      </PathwaiFrame>

      <PathwaiFrame tone="surface" style={{ padding: "18px", display: "grid", gap: 14 }}>
        <div style={{ display: "grid", gap: 6 }}>
          <div style={{ color: pathwaiStyle.palette.text, ...T.cardTitle }}>Automation rules</div>
          <div style={{ color: pathwaiStyle.palette.textMuted, ...T.cardBody }}>
            Operator and founder automation remain bounded here, with cooldowns and experiment ties visible before changing any rule state.
          </div>
        </div>

        <div style={{ display: "grid", gap: 10 }}>
          {rolloutSummary.automationRules.map((rule) => (
            <PathwaiFrame key={rule.id} tone="soft" style={{ padding: "14px 16px", display: "grid", gap: 8 }}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "flex-start" }}>
                <div style={{ color: pathwaiStyle.palette.text, ...T.cardBody, fontWeight: 500 }}>
                  {rule.trigger.replace(/_/g, " ")} → {rule.action.replace(/_/g, " ")}
                </div>
                <PathwaiTag tone={rule.isEnabled ? "success" : "neutral"}>
                  {rule.isEnabled ? "enabled" : "disabled"}
                </PathwaiTag>
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                <PathwaiTag tone="neutral">Audience {rule.audience}</PathwaiTag>
                <PathwaiTag tone="neutral">Cooldown {rule.cooldownHours}h</PathwaiTag>
                {rule.targetWidgetId ? <PathwaiTag tone="neutral">Widget {rule.targetWidgetId}</PathwaiTag> : null}
                {rule.experimentKey ? <PathwaiTag tone="neutral">{rule.experimentKey.replace(/_/g, " ")}</PathwaiTag> : null}
              </div>
              <PathwaiButton
                colorway={rule.isEnabled ? "surface" : "accent"}
                size="compact"
                onClick={() => updateRollout({
                  action: "upsert_automation_rule",
                  ruleId: rule.id,
                  trigger: rule.trigger,
                  ruleAction: rule.action,
                  audience: rule.audience,
                  cooldownHours: rule.cooldownHours,
                  targetWidgetId: rule.targetWidgetId,
                  experimentKey: rule.experimentKey,
                  metadata: rule.metadata,
                  isEnabled: !rule.isEnabled,
                }, `rule:${rule.id}`)}
                disabled={rolloutActionKey !== null}
              >
                {rolloutActionKey === `rule:${rule.id}` ? "Updating..." : rule.isEnabled ? "Disable rule" : "Enable rule"}
              </PathwaiButton>
            </PathwaiFrame>
          ))}
        </div>
      </PathwaiFrame>
    </div>
  );
}

export function RolloutControlCenterLoading() {
  return (
    <div style={{ display: "grid", gap: 16 }}>
      <PathwaiFrame tone="surface" style={{ padding: "18px", display: "grid", gap: 12 }}>
        <div style={{ display: "grid", gap: 12, gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))" }}>
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} style={{ display: "grid", gap: 8 }}>
              <div style={{ height: 10, width: "50%", borderRadius: 999, background: "rgba(27,27,24,0.08)" }} />
              <div style={{ height: 28, width: "34%", borderRadius: 999, background: "rgba(27,27,24,0.12)" }} />
            </div>
          ))}
        </div>
      </PathwaiFrame>
      <div style={{ display: "grid", gap: 16, gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))" }}>
        {Array.from({ length: 2 }).map((_, index) => (
          <PathwaiFrame key={index} tone="surface" style={{ padding: "18px", display: "grid", gap: 12 }}>
            <div style={{ height: 14, width: "38%", borderRadius: 999, background: "rgba(27,27,24,0.08)" }} />
            <div style={{ height: 12, width: "82%", borderRadius: 999, background: "rgba(27,27,24,0.06)" }} />
            <div style={{ height: 12, width: "70%", borderRadius: 999, background: "rgba(27,27,24,0.06)" }} />
          </PathwaiFrame>
        ))}
      </div>
    </div>
  );
}

function buildHealthStatusLabel(status: "healthy" | "warning" | "tripped" | "unavailable") {
  return status.replace(/_/g, " ");
}

function buildHealthStatusTone(status: "healthy" | "warning" | "tripped" | "unavailable") {
  switch (status) {
    case "healthy":
      return "success" as const;
    case "warning":
    case "tripped":
      return "warning" as const;
    default:
      return "neutral" as const;
  }
}

function formatRolloutTimestamp(value: string | null | undefined) {
  if (!value) return "Pending";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function buildAirtableStatusLabel(status: "live" | "ready" | "attention") {
  switch (status) {
    case "live":
      return "Live sync";
    case "ready":
      return "Ready to connect";
    default:
      return "Needs attention";
  }
}

function buildAirtableStatusTone(status: "live" | "ready" | "attention") {
  switch (status) {
    case "live":
      return "success" as const;
    case "ready":
      return "neutral" as const;
    default:
      return "warning" as const;
  }
}
