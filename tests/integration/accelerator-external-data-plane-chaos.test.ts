import { describe, expect, it } from "vitest";
import { createCustomerGatewayPilotHarness } from "@/lib/accelerator/customer-gateway";
import {
  quarantineStaleOutput,
  readRecoverySnapshot,
  rebuildProjectionTarget,
  reconcileWritebackReceipt,
} from "@/lib/accelerator/reconciliation";
import { buildExternalDataPlaneRecoveryFixture } from "./accelerator-reconciliation-fixture";

describe("accelerator external data-plane chaos recovery", () => {
  it("quarantines stale MCP output before an operator rebuild", async () => {
    const fixture = await buildExternalDataPlaneRecoveryFixture();
    const before = await readRecoverySnapshot(fixture);
    const initialMcpReceipt = before.outputReceipts.find((receipt) => receipt.targetKind === "mcp_resource");
    expect(initialMcpReceipt).toBeDefined();
    const quarantine = await quarantineStaleOutput({
      context: fixture.context,
      store: fixture.store,
      operatorActorId: "operator-recovery",
      reason: "stale connector drift",
      filter: {
        sourceEventId: fixture.sourceEvent.sourceEventId,
        targetKinds: ["mcp_resource"],
      },
      startedAt: "2026-05-20T01:20:00.000Z",
      completedAt: "2026-05-20T01:20:01.000Z",
    });
    const outbox = await fixture.store.listProjectionOutboxItems(fixture.context);

    expect(quarantine.commandName).toBe("quarantine_stale_output");
    expect(quarantine.quarantinedReceiptIds).toHaveLength(1);
    expect(quarantine.quarantinedOutboxItemIds).toHaveLength(1);
    expect(outbox.find((item) => item.outboxItemId === quarantine.quarantinedOutboxItemIds[0])?.status).toBe("failed");

    await expect(rebuildProjectionTarget({
      context: fixture.context,
      store: fixture.store,
      operatorActorId: "operator-recovery",
      plan: {
        filter: {
          sourceEventId: fixture.sourceEvent.sourceEventId,
          objectId: fixture.object.objectId,
          targetKinds: ["mcp_resource"],
        },
      },
    })).rejects.toThrow("includeQuarantinedFailedOutbox");

    const rebuild = await rebuildProjectionTarget({
      context: fixture.context,
      store: fixture.store,
      operatorActorId: "operator-recovery",
      startedAt: "2026-05-20T01:21:00.000Z",
      completedAt: "2026-05-20T01:21:01.000Z",
      plan: {
        filter: {
          sourceEventId: fixture.sourceEvent.sourceEventId,
          objectId: fixture.object.objectId,
          targetKinds: ["mcp_resource"],
        },
        includeQuarantinedFailedOutbox: true,
        materializedAt: "2026-05-20T01:21:01.000Z",
      },
    });
    const after = await readRecoverySnapshot(fixture);
    const rebuiltMcpReceipt = after.outputReceipts.find((receipt) => receipt.targetKind === "mcp_resource");
    const rebuiltOutboxItem = after.projectionOutbox.find((item) => item.outboxItemId === quarantine.quarantinedOutboxItemIds[0]);

    expect(rebuild.commandName).toBe("rebuild_projection_target");
    expect(rebuild.deletedProjectionCount).toBe(1);
    expect(rebuild.deletedOutputReceiptCount).toBe(1);
    expect(rebuild.requeuedOutboxItemIds).toEqual(quarantine.quarantinedOutboxItemIds);
    expect(rebuild.materialization.outputReceipts).toHaveLength(1);
    expect(rebuiltOutboxItem?.status).toBe("materialized");
    expect(rebuiltMcpReceipt?.outputRef).toBe(initialMcpReceipt?.outputRef);
  });

  it("reconciles failed writeback receipts through compensation evidence", async () => {
    const harness = createCustomerGatewayPilotHarness();
    const oldWritebackToken = harness.tokens.writebackAdapter.tokenValue;
    harness.vault.rotateToken(oldWritebackToken, {
      issuedAt: "2026-05-20T00:03:00.000Z",
      expiresAt: "2026-05-20T01:10:00.000Z",
    });
    const failed = await harness.runPilotLoop({
      writebackTokenValue: oldWritebackToken,
    });
    const reconcile = await reconcileWritebackReceipt({
      context: harness.context,
      store: harness.stateEngineStore,
      operatorActorId: "operator-recovery",
      actor: failed.writebackRuntime.actor,
      scope: failed.writebackRuntime.scope,
      proposalId: failed.proposal.proposalId,
      receiptId: failed.writebackReceipt.receiptId,
      reason: "failed writeback chaos drill",
      startedAt: "2026-05-20T00:06:00.000Z",
      completedAt: "2026-05-20T00:06:01.000Z",
    });

    expect(failed.writebackReceipt.status).toBe("failed");
    expect(reconcile.commandName).toBe("reconcile_writeback_receipt");
    expect(reconcile.compensation).toMatchObject({
      proposalId: failed.proposal.proposalId,
      receiptId: failed.writebackReceipt.receiptId,
      action: "reconcile",
    });
    expect(reconcile.restoredReceipt).toBe(false);
  });

  it("recovers deleted writeback receipt state from durable dispatch and external ACK evidence", async () => {
    const harness = createCustomerGatewayPilotHarness();
    const success = await harness.runPilotLoop();
    const deleted = await harness.stateEngineStore.deleteWritebackReceipts({
      ...harness.context,
      proposalId: success.proposal.proposalId,
      receiptId: success.writebackReceipt.receiptId,
      dispatchId: success.dispatch.dispatchId,
    });
    const afterDelete = await harness.stateEngineStore.listWritebackReceipts(harness.context);

    expect(success.writebackReceipt.status).toBe("acknowledged");
    expect(deleted).toBe(1);
    expect(afterDelete).toHaveLength(0);

    const recovered = await reconcileWritebackReceipt({
      context: harness.context,
      store: harness.stateEngineStore,
      operatorActorId: "operator-recovery",
      actor: success.writebackRuntime.actor,
      scope: success.writebackRuntime.scope,
      proposalId: success.proposal.proposalId,
      dispatchId: success.dispatch.dispatchId,
      receiptId: success.writebackReceipt.receiptId,
      externalAckEvidence: {
        status: "acknowledged",
        externalAckId: success.writebackReceipt.externalAckId,
        externalVersionAfter: success.writebackReceipt.externalVersionAfter,
        failureClass: null,
        receivedAt: success.writebackReceipt.receivedAt,
      },
      reason: "deleted receipt recovery drill",
      startedAt: "2026-05-20T00:07:00.000Z",
      completedAt: "2026-05-20T00:07:01.000Z",
    });
    const afterRecovery = await harness.stateEngineStore.listWritebackReceipts(harness.context);

    expect(recovered.commandName).toBe("reconcile_writeback_receipt");
    expect(recovered.restoredReceipt).toBe(true);
    expect(recovered.compensation).toBeNull();
    expect(recovered.receipt).toEqual(success.writebackReceipt);
    expect(afterRecovery).toEqual([success.writebackReceipt]);
  });
});
