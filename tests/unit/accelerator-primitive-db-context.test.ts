import { describe, expect, it } from "vitest";
import {
  createPrimitiveDbContext,
  getAcceleratorPrimitiveContract,
  requirePrimitiveServiceRoleContext,
} from "@/lib/accelerator/primitives";
import { evaluateAcceleratorPrimitivePolicy } from "@/lib/accelerator/primitives/policy";

const serviceClient = { from: () => ({}) } as never;
const userClient = { from: () => ({}) } as never;

describe("accelerator primitive db context", () => {
  it("requires service-role operations to carry a primitive policy decision id", () => {
    const actor = {
      actorId: "worker-1",
      actorClass: "worker" as const,
      tenantId: "tenant-1",
      portalId: "portal-1",
    };
    const scope = {
      tenantId: "tenant-1",
      portalId: "portal-1",
      requestedSurface: "worker" as const,
    };
    const policy = evaluateAcceleratorPrimitivePolicy({
      actor,
      scope,
      contract: getAcceleratorPrimitiveContract("accelerator.index.document_context"),
    });
    const missingPolicy = createPrimitiveDbContext({
      actor,
      scope,
      serviceRoleClient: serviceClient,
      routeFamily: "worker",
    });
    const allowed = createPrimitiveDbContext({
      actor,
      scope,
      userClient,
      serviceRoleClient: serviceClient,
      routeFamily: "worker",
      host: "Tenant.EXAMPLE.com:443",
      policy,
    });

    expect(policy.decisionId).toMatch(/^primitive-policy:/);
    expect(() => requirePrimitiveServiceRoleContext(missingPolicy, "document_context.index"))
      .toThrow("policy decision id");
    expect(requirePrimitiveServiceRoleContext(allowed, "document_context.index")).toBe(serviceClient);
    expect(allowed).toMatchObject({
      host: "tenant.example.com",
      rlsPosture: "mixed",
      policyDecisionId: policy.decisionId,
    });
  });
});
