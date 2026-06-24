import { describe, expect, it } from "vitest";
import { createCustomerGatewayPilotHarness } from "@/lib/accelerator/customer-gateway";

describe("accelerator customer-side gateway boundary", () => {
  it("denies CoArray raw payload reads while allowing the customer admin to inspect the same ref", async () => {
    const harness = createCustomerGatewayPilotHarness();
    const result = await harness.runPilotLoop();
    const sourceInputText = JSON.stringify(result.sourceCapture.sourceInput);

    expect(result.sourceCapture.sourceInput.rawPayloadRef).toBeNull();
    expect(result.sourceCapture.sourceInput.customerRawPayloadRef).toBe(result.sourceCapture.rawPayloadRef);
    expect(result.sourceCapture.sourceInput.payloadStoragePolicy).toBe("hash_ref_only");
    expect(sourceInputText).not.toContain("Ada Lovelace");
    expect(sourceInputText).not.toContain("Analytical Engines Ltd.");
    expect(sourceInputText).not.toContain("ada@gateway.example");
    expect(harness.rawPayloadStore.hasRawPayload(result.sourceCapture.rawPayloadRef)).toBe(true);
    expect(result.sourceCapture.policyDecisionIds).toHaveLength(3);

    expect(() => harness.rawPayloadStore.readRawPayload({
      tokenValue: harness.tokens.coarrayRuntime.tokenValue,
      rawPayloadRef: result.sourceCapture.rawPayloadRef,
    })).toThrow(/Customer gateway policy denied raw_payload.read/);

    const rawPayload = harness.rawPayloadStore.readRawPayload({
      tokenValue: harness.tokens.customerAdmin.tokenValue,
      rawPayloadRef: result.sourceCapture.rawPayloadRef,
      readAt: "2026-05-20T00:05:00.000Z",
    });
    expect(rawPayload).toMatchObject({
      fields: {
        name: "Ada Lovelace",
        company: "Analytical Engines Ltd.",
      },
    });
  });
});
