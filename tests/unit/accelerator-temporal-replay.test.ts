import path from "node:path";
import { Worker } from "@temporalio/worker";
import { defaultPayloadConverter, toPayloads } from "@temporalio/common";
import { describe, expect, it } from "vitest";
import {
  buildCompletedPortalProvisioningHistory,
  buildCompletedSourceEventHistory,
} from "../fixtures/accelerator-temporal-replay-histories";
import { buildPortalArchivePromotionFailureHistory } from "../fixtures/accelerator-temporal-failure-replay-history";

describe("accelerator Temporal replay gate", () => {
  it("runs a real Temporal SDK history replay instead of only recreating activity factories", async () => {
    await expect(Worker.runReplayHistory({
      workflowsPath: path.join(process.cwd(), "tests/fixtures/temporal-replay-workflows.ts"),
    }, buildCompletedReplayHistory(), "accelerator-replay-fixture")).resolves.toBeUndefined();
  });

  it("replays the real accelerator document workflow through its durable signal timer", async () => {
    await expect(Worker.runReplayHistory({
      workflowsPath: path.join(process.cwd(), "src/lib/accelerator/orchestration/temporal/workflows.ts"),
    }, buildAcceleratorDocumentTimerHistory(), "accelerator-document-replay")).resolves.toBeUndefined();
  });

  it("replays a completed source-event workflow with activities and search attributes", async () => {
    await expect(Worker.runReplayHistory({
      workflowsPath: path.join(process.cwd(), "src/lib/accelerator/orchestration/temporal/workflows.ts"),
    }, buildCompletedSourceEventHistory(), "accelerator-source-event-replay")).resolves.toBeUndefined();
  });

  it("replays a completed portal provisioning workflow with durable outputs", async () => {
    await expect(Worker.runReplayHistory({
      workflowsPath: path.join(process.cwd(), "src/lib/accelerator/orchestration/temporal/workflows.ts"),
    }, buildCompletedPortalProvisioningHistory(), "accelerator-portal-provisioning-replay")).resolves.toBeUndefined();
  });

  it("replays portal provisioning archive failure classification", async () => {
    await expect(Worker.runReplayHistory({
      workflowsPath: path.join(process.cwd(), "src/lib/accelerator/orchestration/temporal/workflows.ts"),
    }, buildPortalArchivePromotionFailureHistory(), "accelerator-portal-failure-replay")).resolves.toBeUndefined();
  });
});

function buildCompletedReplayHistory() {
  return {
    events: [
      {
        eventId: 1,
        eventTime: "2026-05-19T12:00:00.000Z",
        eventType: 1,
        workflowExecutionStartedEventAttributes: {
          input: payloads({ value: "restart-proof" }),
          taskQueue: { name: "accelerator-primitives" },
          workflowTaskTimeout: { seconds: 10 },
          workflowType: { name: "acceleratorReplayFixtureWorkflow" },
        },
      },
      {
        eventId: 2,
        eventTime: "2026-05-19T12:00:00.001Z",
        eventType: 5,
        workflowTaskScheduledEventAttributes: { taskQueue: { name: "accelerator-primitives" } },
      },
      {
        eventId: 3,
        eventTime: "2026-05-19T12:00:00.002Z",
        eventType: 6,
        workflowTaskStartedEventAttributes: { scheduledEventId: 2 },
      },
      {
        eventId: 4,
        eventTime: "2026-05-19T12:00:00.003Z",
        eventType: 7,
        workflowTaskCompletedEventAttributes: {
          scheduledEventId: 2,
          startedEventId: 3,
        },
      },
      {
        eventId: 5,
        eventTime: "2026-05-19T12:00:00.004Z",
        eventType: 2,
        workflowExecutionCompletedEventAttributes: {
          result: payloads({
            schema: "accelerator.temporal.replay_fixture_result",
            value: "restart-proof",
          }),
          workflowTaskCompletedEventId: 4,
        },
      },
    ],
  };
}

function payloads(...values: readonly unknown[]) {
  return { payloads: toPayloads(defaultPayloadConverter, ...values) };
}

function buildAcceleratorDocumentTimerHistory() {
  return {
    events: [
      {
        eventId: 1,
        eventTime: "2026-05-19T12:00:00.000Z",
        eventType: 1,
        workflowExecutionStartedEventAttributes: {
          input: payloads({
            actorId: "operator-1",
            entityId: "document-1",
            fileRef: "deck.pdf",
            inputHash: "input-hash",
            portalId: "portal-1",
            primitiveReleaseId: "accelerator-release:test",
            sourceEventId: "source-event-1",
            tenantId: "tenant-1",
          }),
          taskQueue: { name: "accelerator-primitives" },
          workflowTaskTimeout: { seconds: 10 },
          workflowType: { name: "acceleratorWorkflowDocumentIngestion" },
        },
      },
      {
        eventId: 2,
        eventTime: "2026-05-19T12:00:00.001Z",
        eventType: 5,
        workflowTaskScheduledEventAttributes: { taskQueue: { name: "accelerator-primitives" } },
      },
      {
        eventId: 3,
        eventTime: "2026-05-19T12:00:00.002Z",
        eventType: 6,
        workflowTaskStartedEventAttributes: { scheduledEventId: 2 },
      },
      {
        eventId: 4,
        eventTime: "2026-05-19T12:00:00.003Z",
        eventType: 7,
        workflowTaskCompletedEventAttributes: {
          scheduledEventId: 2,
          startedEventId: 3,
        },
      },
      {
        eventId: 5,
        eventTime: "2026-05-19T12:00:00.004Z",
        eventType: 17,
        timerStartedEventAttributes: {
          startToFireTimeout: { seconds: 30 },
          timerId: "1",
          workflowTaskCompletedEventId: 4,
        },
      },
    ],
  };
}
