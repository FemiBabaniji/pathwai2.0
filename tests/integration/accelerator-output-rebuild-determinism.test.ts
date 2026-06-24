import { describe, expect, it } from "vitest";
import {
  readRecoverySnapshot,
  rebuildProjectionTarget,
} from "@/lib/accelerator/reconciliation";
import {
  buildOutputRoute,
  requiredPolicyClassForOutputTargetKind,
} from "@/lib/accelerator/output-plane";
import {
  buildExternalDataPlaneRecoveryFixture,
  RECONCILIATION_TARGET_KINDS,
} from "./accelerator-reconciliation-fixture";

describe("accelerator output rebuild determinism", () => {
  it("deletes all derived projections and rebuilds portal/app/MCP/report/workflow/writeback outputs with stable refs", async () => {
    const fixture = await buildExternalDataPlaneRecoveryFixture();
    const before = await readRecoverySnapshot(fixture);
    const initialRefs = summarizeRefs(before.outputReceipts);

    expect(before.projections).toHaveLength(RECONCILIATION_TARGET_KINDS.length);
    expect(before.outputReceipts).toHaveLength(RECONCILIATION_TARGET_KINDS.length);

    const rebuild = await rebuildProjectionTarget({
      context: fixture.context,
      store: fixture.store,
      operatorActorId: "operator-recovery",
      startedAt: "2026-05-20T01:05:00.000Z",
      completedAt: "2026-05-20T01:05:01.000Z",
      plan: {
        filter: {
          targetKinds: RECONCILIATION_TARGET_KINDS,
          sourceEventId: fixture.sourceEvent.sourceEventId,
          objectId: fixture.object.objectId,
        },
        materializedAt: "2026-05-20T01:02:00.000Z",
        claimOwnerId: "operator-recovery-rebuild",
        deleteExistingDerivedState: true,
      },
    });
    const after = await readRecoverySnapshot(fixture);

    expect(rebuild.commandName).toBe("rebuild_projection_target");
    expect(rebuild.deletedProjectionCount).toBe(RECONCILIATION_TARGET_KINDS.length);
    expect(rebuild.deletedOutputReceiptCount).toBe(RECONCILIATION_TARGET_KINDS.length);
    expect(rebuild.materialization.outputReceipts).toHaveLength(RECONCILIATION_TARGET_KINDS.length);
    expect(after.projections).toHaveLength(RECONCILIATION_TARGET_KINDS.length);
    expect(after.outputReceipts).toHaveLength(RECONCILIATION_TARGET_KINDS.length);
    expect(summarizeRefs(after.outputReceipts)).toEqual(initialRefs);
    expect(new Set(after.outputReceipts.map((receipt) => receipt.targetKind))).toEqual(new Set(RECONCILIATION_TARGET_KINDS));
  });

  it("rejects caller-supplied output route and policy authority during recovery rebuild", async () => {
    const fixture = await buildExternalDataPlaneRecoveryFixture();

    await expect(rebuildProjectionTarget({
      context: fixture.context,
      store: fixture.store,
      operatorActorId: "operator-recovery",
      plan: {
        outputRoutes: fixture.routes,
        policyDecision: {
          decisionId: "caller_minted_allowed_policy",
          allowed: true,
        },
        filter: {
          targetKinds: ["mcp_resource"],
          sourceEventId: fixture.sourceEvent.sourceEventId,
          objectId: fixture.object.objectId,
        },
      } as never,
    })).rejects.toThrow("caller-supplied route or policy authority is rejected");
  });

  it("rejects fabricated persisted routes that do not bind to runtime projection targets", async () => {
    const fixture = await buildExternalDataPlaneRecoveryFixture();
    await fixture.store.recordOutputRoute(buildOutputRoute({
      tenantId: fixture.context.tenantId,
      dataPlaneId: fixture.context.dataPlaneId!,
      runtimeScopeId: fixture.context.runtimeScopeId!,
      projectionTargetId: "forged_projection_target",
      targetKind: "mcp_resource",
      targetSystemId: null,
      requiredCitationPolicy: "strict",
      requiredPolicyClass: requiredPolicyClassForOutputTargetKind("mcp_resource"),
    }));

    await expect(rebuildProjectionTarget({
      context: fixture.context,
      store: fixture.store,
      operatorActorId: "operator-recovery",
      plan: {
        filter: {
          targetKinds: ["mcp_resource"],
          sourceEventId: fixture.sourceEvent.sourceEventId,
          objectId: fixture.object.objectId,
        },
      },
    })).rejects.toThrow("does not match a persisted projection target");
  });
});

function summarizeRefs(receipts: readonly { targetKind: string; outputRef: string }[]) {
  return receipts
    .map((receipt) => `${receipt.targetKind}:${receipt.outputRef}`)
    .sort();
}
