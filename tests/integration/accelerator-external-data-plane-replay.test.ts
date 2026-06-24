import { describe, expect, it } from "vitest";
import {
  readRecoverySnapshot,
  replayPrimitiveRun,
  replaySourceEvent,
} from "@/lib/accelerator/reconciliation";
import { hashAcceleratorPrimitiveValue } from "@/lib/accelerator/primitives";
import { buildExternalDataPlaneRecoveryFixture } from "./accelerator-reconciliation-fixture";

describe("accelerator external data-plane replay", () => {
  it("replays duplicate source events without duplicating the activated object", async () => {
    const fixture = await buildExternalDataPlaneRecoveryFixture();
    const replay = await replaySourceEvent({
      context: fixture.context,
      store: fixture.store,
      operatorActorId: "operator-recovery",
      sourceEventId: fixture.sourceEvent.sourceEventId,
      objectClass: "member",
      businessFunctionId: "function.member.publish_external_runtime_package",
      startedAt: "2026-05-20T01:10:00.000Z",
      completedAt: "2026-05-20T01:10:01.000Z",
    });
    const snapshot = await readRecoverySnapshot(fixture);

    expect(replay.commandName).toBe("replay_source_event");
    expect(replay.object?.objectId).toBe(fixture.object.objectId);
    expect(snapshot.objects).toHaveLength(1);
    expect(snapshot.sourceEvents).toHaveLength(1);
  });

  it("wraps primitive replay with operator evidence and stable output hash", async () => {
    const fixture = await buildExternalDataPlaneRecoveryFixture();
    const replayedOutput = {
      objectId: fixture.object.objectId,
      sourceEventId: fixture.sourceEvent.sourceEventId,
    };
    const replay = await replayPrimitiveRun({
      context: fixture.context,
      operatorActorId: "operator-recovery",
      primitiveRun: {
        runId: "primitive_run_replay_fixture",
        primitiveId: "accelerator.function.execute",
        status: "succeeded",
        idempotencyKey: "primitive:replay",
        inputHash: "input_hash_replay",
        outputHash: hashAcceleratorPrimitiveValue(replayedOutput),
      },
      replay: () => replayedOutput,
      startedAt: "2026-05-20T01:11:00.000Z",
      completedAt: "2026-05-20T01:11:01.000Z",
    });

    expect(replay.commandName).toBe("replay_primitive_run");
    expect(replay.primitiveRunId).toBe("primitive_run_replay_fixture");
    expect(replay.evidenceHash).toHaveLength(64);
  });

  it("fails primitive replay when deterministic output no longer matches the run record", async () => {
    const fixture = await buildExternalDataPlaneRecoveryFixture();

    await expect(replayPrimitiveRun({
      context: fixture.context,
      operatorActorId: "operator-recovery",
      primitiveRun: {
        runId: "primitive_run_replay_fixture",
        primitiveId: "accelerator.function.execute",
        status: "succeeded",
        idempotencyKey: "primitive:replay",
        inputHash: "input_hash_replay",
        outputHash: "expected_output_hash",
      },
      replay: () => ({
        objectId: fixture.object.objectId,
        sourceEventId: fixture.sourceEvent.sourceEventId,
      }),
      startedAt: "2026-05-20T01:12:00.000Z",
      completedAt: "2026-05-20T01:12:01.000Z",
    })).rejects.toThrow("Primitive replay output hash mismatch");
  });
});
