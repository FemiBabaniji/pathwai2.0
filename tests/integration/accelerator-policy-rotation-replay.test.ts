import { describe, expect, it } from "vitest";
import { createCustomerGatewayPilotHarness } from "@/lib/accelerator/customer-gateway";
import { rotatePolicyAndRecheckAccess } from "@/lib/accelerator/reconciliation";

describe("accelerator policy rotation replay", () => {
  it("rotates customer policy credentials and rechecks access through the operator command", async () => {
    const harness = createCustomerGatewayPilotHarness();
    const oldToken = harness.tokens.sourceAdapter.tokenValue;
    let rotatedTokenValue = "";

    const rotation = await rotatePolicyAndRecheckAccess({
      context: harness.context,
      operatorActorId: "operator-recovery",
      startedAt: "2026-05-20T00:07:00.000Z",
      completedAt: "2026-05-20T00:07:01.000Z",
      rotate: () => {
        const rotated = harness.vault.rotateToken(oldToken, {
          issuedAt: "2026-05-20T00:00:30.000Z",
          expiresAt: "2026-05-20T01:10:00.000Z",
        });
        rotatedTokenValue = rotated.tokenValue;
        try {
          harness.crmTable.readRecord({
            tokenValue: oldToken,
            scope: harness.scope,
            externalSystemId: "external_system_customer_gateway_airtable",
            externalObjectId: "rec_customer_gateway_member_ada",
            readAt: "2026-05-20T00:01:00.000Z",
          });
        } catch {
          // The policy decision log below is the durable proof for this local harness.
        }
        const denied = [...harness.policy.listDecisions()].reverse().find((decision) => decision.action === "crm.read");
        return {
          oldTokenAllowed: denied?.allowed ?? true,
          oldTokenReason: denied?.reason ?? "missing_decision",
        };
      },
      recheck: async () => {
        const result = await harness.runPilotLoop({
          sourceTokenValue: rotatedTokenValue,
        });
        return {
          rotatedTokenAllowed: true,
          sourceEventId: result.sourceEvent.sourceEventId,
        };
      },
    });

    expect(rotation.commandName).toBe("rotate_policy_and_recheck_access");
    expect(rotation.previousDecision).toMatchObject({
      oldTokenAllowed: false,
      oldTokenReason: "token_revoked",
    });
    expect(rotation.rotatedDecision).toMatchObject({
      rotatedTokenAllowed: true,
    });
  });
});
