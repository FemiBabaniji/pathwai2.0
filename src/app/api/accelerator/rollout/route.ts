import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { requireAcceleratorRequestRole } from "@/lib/accelerator/access";
import { buildTenantRolloutHealthSummary } from "@/lib/accelerator/rollout-experiments";
import {
  assertOperatorAutomationRuleConfigAllowed,
  loadOperatorAutomationRules,
  loadTenantRolloutConfig,
  loadTenantRolloutEvaluation,
  normalizeNetworkingFeatureFlag,
  normalizeTenantExperimentControl,
  normalizeTenantRolloutState,
  persistOperatorAutomationRule,
  persistTenantRolloutConfig,
  type OperatorAutomationRule,
} from "@/lib/accelerator/rollout-experiments";
import { loadPersistedTenantAnalyticsHealthSnapshot } from "@/lib/accelerator/background-jobs/tenant-analytics-health-snapshots";
import { getDemoAdminClient } from "@/lib/supabase/admin";
import type { TenantRole } from "@/lib/tenant/auth";

const WRITE_ROLES: TenantRole[] = ["owner", "admin"];

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function readBoolean(value: unknown) {
  return typeof value === "boolean" ? value : null;
}

function readStringArray(value: unknown) {
  if (!Array.isArray(value)) return [];
  return value
    .map((entry) => readString(entry))
    .filter((entry): entry is string => Boolean(entry));
}

async function buildResponse(args: {
  db: NonNullable<ReturnType<typeof getDemoAdminClient>>;
  tenantId: string;
}) {
  const [rolloutConfig, rollout, automationRules, analyticsSnapshot] = await Promise.all([
    loadTenantRolloutConfig({
      db: args.db,
      tenantId: args.tenantId,
    }),
    loadTenantRolloutEvaluation({
      db: args.db,
      tenantId: args.tenantId,
    }),
    loadOperatorAutomationRules({
      db: args.db,
      tenantId: args.tenantId,
    }),
    loadPersistedTenantAnalyticsHealthSnapshot({
      db: args.db,
      tenantId: args.tenantId,
    }),
  ]);

  return {
    rolloutConfig,
    rollout,
    automationRules,
    health: buildTenantRolloutHealthSummary({
      snapshot: analyticsSnapshot,
      rollout,
    }),
  };
}

export async function GET(request: NextRequest) {
  const auth = await requireAcceleratorRequestRole({
    request,
    allowedRoles: WRITE_ROLES,
    bfnCapability: "canViewWorkspace",
  });
  if (!auth.success) return auth.response;

  const db = getDemoAdminClient();
  if (!db) {
    return NextResponse.json({ error: "Database not configured" }, { status: 500 });
  }

  return NextResponse.json(await buildResponse({
    db,
    tenantId: auth.context.tenant.id,
  }));
}

export async function POST(request: NextRequest) {
  const auth = await requireAcceleratorRequestRole({
    request,
    allowedRoles: WRITE_ROLES,
    bfnCapability: "canViewWorkspace",
  });
  if (!auth.success) return auth.response;

  let body: Record<string, unknown>;
  try {
    body = await request.json() as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const db = getDemoAdminClient();
  if (!db) {
    return NextResponse.json({ error: "Database not configured" }, { status: 500 });
  }

  const action = readString(body.action);
  if (!action) {
    return NextResponse.json({ error: "action is required" }, { status: 400 });
  }

  const tenantId = auth.context.tenant.id;

  try {
    if (action === "set_rollout_state") {
      const current = await loadTenantRolloutConfig({ db, tenantId });
      current.rolloutState = normalizeTenantRolloutState(body.rolloutState);
      await persistTenantRolloutConfig({
        db,
        config: current,
        updatedBy: auth.context.user.id,
      });
    } else if (action === "set_feature_flag") {
      const current = await loadTenantRolloutConfig({ db, tenantId });
      const featureKey = normalizeNetworkingFeatureFlag(body.featureKey);
      const enabled = readBoolean(body.enabled);
      if (!featureKey || enabled === null) {
        return NextResponse.json({ error: "featureKey and enabled are required" }, { status: 400 });
      }

      const enabledSet = new Set(current.enabledFeatureKeys);
      const pausedSet = new Set(current.pausedFeatureKeys);
      if (enabled) {
        enabledSet.add(featureKey);
        pausedSet.delete(featureKey);
      } else {
        pausedSet.add(featureKey);
        enabledSet.delete(featureKey);
      }

      await persistTenantRolloutConfig({
        db,
        config: {
          ...current,
          enabledFeatureKeys: [...enabledSet],
          pausedFeatureKeys: [...pausedSet],
        },
        updatedBy: auth.context.user.id,
      });
    } else if (action === "set_experiment_status") {
      const current = await loadTenantRolloutConfig({ db, tenantId });
      const nextControl = normalizeTenantExperimentControl({
        key: body.experimentKey,
        status: body.status,
        variantKeys: readStringArray(body.variantKeys),
        note: readString(body.note),
        startedAt: readString(body.startedAt) ?? new Date().toISOString(),
      });
      if (!nextControl) {
        return NextResponse.json({ error: "experimentKey and status are required" }, { status: 400 });
      }

      const controls = current.experimentControls.filter((control) => control.key !== nextControl.key);
      controls.push(nextControl);
      await persistTenantRolloutConfig({
        db,
        config: {
          ...current,
          experimentControls: controls,
        },
        updatedBy: auth.context.user.id,
      });
    } else if (action === "upsert_automation_rule") {
      const ruleId = readString(body.ruleId) ?? crypto.randomUUID();
      const trigger = readString(body.trigger);
      const actionType = readString(body.ruleAction);
      const audience = readString(body.audience);
      const cooldownHours = typeof body.cooldownHours === "number" ? Math.round(body.cooldownHours) : 72;
      if (!trigger || !actionType || !audience) {
        return NextResponse.json({ error: "trigger, ruleAction, and audience are required" }, { status: 400 });
      }

      assertOperatorAutomationRuleConfigAllowed({
        trigger: trigger as never,
        action: actionType as never,
        audience: audience as never,
        cooldownHours,
        targetWidgetId: readString(body.targetWidgetId),
      });

      const rule: OperatorAutomationRule = {
        id: ruleId,
        tenantId,
        trigger: trigger as never,
        action: actionType as never,
        audience: audience as never,
        isEnabled: readBoolean(body.isEnabled) ?? true,
        cooldownHours,
        targetWidgetId: readString(body.targetWidgetId),
        experimentKey: readString(body.experimentKey) as never,
        metadata: body.metadata && typeof body.metadata === "object" && !Array.isArray(body.metadata)
          ? body.metadata as Record<string, unknown>
          : {},
        createdAt: null,
        updatedAt: null,
      };

      await persistOperatorAutomationRule({
        db,
        rule,
        actorUserId: auth.context.user.id,
      });
    } else {
      return NextResponse.json({ error: `Unsupported action: ${action}` }, { status: 400 });
    }
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to update rollout controls" },
      { status: 400 },
    );
  }

  return NextResponse.json(await buildResponse({
    db,
    tenantId,
  }));
}
