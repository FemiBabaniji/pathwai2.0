import { describe, expect, it } from "vitest";
import { createCustomerGatewayPilotHarness } from "@/lib/accelerator/customer-gateway";

describe("accelerator customer IAM policy rotation", () => {
  it("revokes old customer gateway tokens and requires the rotated token for source capture", async () => {
    const harness = createCustomerGatewayPilotHarness();
    const oldToken = harness.tokens.sourceAdapter.tokenValue;
    const rotated = harness.vault.rotateToken(oldToken, {
      issuedAt: "2026-05-20T00:00:30.000Z",
      expiresAt: "2026-05-20T01:10:00.000Z",
    });

    await expect(harness.runPilotLoop({
      sourceTokenValue: oldToken,
    })).rejects.toThrow(/token_revoked/);

    const result = await harness.runPilotLoop({
      sourceTokenValue: rotated.tokenValue,
    });
    expect(result.sourceEvent.customerRawPayloadRef).toBe(result.sourceCapture.rawPayloadRef);
    expect(harness.policy.listDecisions().some((decision) => (
      decision.action === "crm.read"
      && decision.reason === "token_revoked"
      && !decision.allowed
    ))).toBe(true);
  });

  it("routes governed writeback through the customer policy and fails closed on stale writeback tokens", async () => {
    const harness = createCustomerGatewayPilotHarness();
    const oldWritebackToken = harness.tokens.writebackAdapter.tokenValue;
    const rotatedWritebackToken = harness.vault.rotateToken(oldWritebackToken, {
      issuedAt: "2026-05-20T00:03:00.000Z",
      expiresAt: "2026-05-20T01:10:00.000Z",
    });

    const result = await harness.runPilotLoop({
      writebackTokenValue: oldWritebackToken,
    });

    expect(result.writebackReceipt).toMatchObject({
      status: "failed",
      failureClass: "customer_policy_token_revoked",
      externalAckId: null,
      externalVersionAfter: null,
    });
    expect(harness.crmTable.readRecord({
      tokenValue: harness.tokens.customerAdmin.tokenValue,
      scope: harness.scope,
      externalSystemId: "external_system_customer_gateway_airtable",
      externalObjectId: "rec_customer_gateway_member_ada",
      readAt: "2026-05-20T00:05:00.000Z",
    }).fields).toMatchObject({
      coarrayReportRef: null,
    });

    const mismatch = harness.writebackApi.dispatchGovernedWriteback({
      tokenValue: rotatedWritebackToken.tokenValue,
      proposal: result.proposal,
      dispatch: {
        ...result.dispatch,
        proposalId: "writeback_proposal_other",
      },
      receivedAt: "2026-05-20T00:05:30.000Z",
    });
    expect(mismatch).toMatchObject({
      status: "failed",
      failureClass: "dispatch_proposal_mismatch",
    });
    expect(harness.crmTable.readRecord({
      tokenValue: harness.tokens.customerAdmin.tokenValue,
      scope: harness.scope,
      externalSystemId: "external_system_customer_gateway_airtable",
      externalObjectId: "rec_customer_gateway_member_ada",
      readAt: "2026-05-20T00:06:00.000Z",
    }).fields).toMatchObject({
      coarrayReportRef: null,
    });
  });
});
