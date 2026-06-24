import { describe, expect, it } from "vitest";
import { createCustomerGatewayPilotHarness } from "@/lib/accelerator/customer-gateway";

describe("accelerator customer gateway harness", () => {
  it("completes the pilot loop with customer custody, CoArray hash/ref receipts, and governed writeback ACK", async () => {
    const harness = createCustomerGatewayPilotHarness();
    const result = await harness.runPilotLoop();

    expect(result.sourceEvent).toMatchObject({
      rawPayloadRef: null,
      customerRawPayloadRef: result.sourceCapture.rawPayloadRef,
      payloadStoragePolicy: "hash_ref_only",
    });
    expect(JSON.stringify(result.sourceEvent.normalizedPayload)).not.toContain("Ada Lovelace");
    expect(JSON.stringify(result.sourceEvent.normalizedPayload)).not.toContain("ada@gateway.example");
    expect(result.sourcePayloadRefs).toHaveLength(1);
    expect(result.sourcePayloadRefs[0]).toMatchObject({
      customerRawPayloadRef: result.sourceCapture.rawPayloadRef,
      payloadHash: result.sourceCapture.payloadHash,
      storagePolicy: "hash_ref_only",
    });
    expect(result.sourceEvent.customerRawPayloadHash).toBe(result.sourceCapture.payloadHash);
    expect(result.outputReceipt).toMatchObject({
      targetKind: "external_writeback",
      materializationStatus: "materialized",
      requiredCitationPolicy: "strict",
      citationPacket: {
        redactionState: "hash_ref_only",
        externalObjectId: "rec_customer_gateway_member_ada",
      },
    });
    expect(result.validation).toMatchObject({
      allowed: true,
      approvalMode: "auto_approved_by_policy",
      approvalPolicyId: "customer_gateway_writeback_auto_approval.v1",
    });
    expect(result.writebackReceipt).toMatchObject({
      status: "acknowledged",
      externalAckId: expect.stringMatching(/^customer_ack_/),
      externalVersionAfter: "customer_version_2",
    });
    expect(harness.writebackApi.listRequests()).toHaveLength(1);
    expect(harness.crmTable.readRecord({
      tokenValue: harness.tokens.customerAdmin.tokenValue,
      scope: harness.scope,
      externalSystemId: "external_system_customer_gateway_airtable",
      externalObjectId: "rec_customer_gateway_member_ada",
      readAt: "2026-05-20T00:05:00.000Z",
    }).fields).toMatchObject({
      coarrayReportRef: "report_artifact://customer-gateway/pilot-report",
    });
    expect(result.primitiveRuns.map((run) => run.primitiveId)).toEqual(expect.arrayContaining([
      "accelerator.writeback.propose",
      "accelerator.writeback.validate",
      "accelerator.writeback.dispatch",
      "accelerator.writeback.record_ack",
    ]));
  });
});
