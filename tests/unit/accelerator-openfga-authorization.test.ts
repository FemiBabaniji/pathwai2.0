import fs from "node:fs";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";
import {
  ACCELERATOR_OPENFGA_AUTHORIZATION_MODEL_VERSION,
  buildAcceleratorOpenFgaObject,
  buildAcceleratorRelationshipCacheScope,
  buildAcceleratorRelationshipCheck,
  checkAcceleratorRelationshipAccess,
} from "@/lib/accelerator/authorization";
import {
  evaluateAcceleratorPrimitivePolicy,
  getAcceleratorPrimitiveContract,
} from "@/lib/accelerator/primitives";

describe("accelerator OpenFGA relationship authorization", () => {
  it("declares the OpenFGA SDK dependency", () => {
    const pkg = JSON.parse(fs.readFileSync(path.join(process.cwd(), "package.json"), "utf8")) as {
      dependencies?: Record<string, string>;
    };

    expect(pkg.dependencies).toMatchObject({
      "@openfga/sdk": "^0.9.6",
    });
  });

  it("builds shared relationship checks for MCP, worker, AI, and UI surfaces", async () => {
    const check = buildAcceleratorRelationshipCheck({
      actor: { actorId: "operator-1", actorClass: "operator", tenantId: "tenant-1", portalId: "portal-1" },
      scope: { tenantId: "tenant-1", portalId: "portal-1", requestedSurface: "mcp" },
      objectType: "block_pocket",
      objectId: "community/tenant-1/portal-1/documents/chunk-1",
      relation: "can_read",
      releaseId: "accelerator-release:test",
      policyVersion: "policy-v1",
      redactionMode: "redacted",
      contextualTuples: [{
        user: "portal:portal-1",
        relation: "parent",
        object: buildAcceleratorOpenFgaObject({ objectType: "community", objectId: "tenant-1" }),
      }],
    });
    const clientCheck = vi.fn().mockResolvedValue({ allowed: true });
    const result = await checkAcceleratorRelationshipAccess({
      client: { check: clientCheck },
      check,
    });

    expect(check).toMatchObject({
      schema: "accelerator.openfga_authorization",
      modelVersion: ACCELERATOR_OPENFGA_AUTHORIZATION_MODEL_VERSION,
      user: "operator:operator-1",
      relation: "can_read",
      object: "block_pocket:community/tenant-1/portal-1/documents/chunk-1",
    });
    expect(clientCheck).toHaveBeenCalledWith(expect.objectContaining({
      user: "operator:operator-1",
      relation: "can_read",
      object: "block_pocket:community/tenant-1/portal-1/documents/chunk-1",
      contextualTuples: check.contextualTuples,
    }));
    expect(result.allowed).toBe(true);
    expect(buildAcceleratorRelationshipCacheScope(check)).toContain("redacted:policy-v1:accelerator-release:test");
  });

  it("stores the authorization model version in primitive policy decisions", () => {
    const policy = evaluateAcceleratorPrimitivePolicy({
      actor: { actorId: "worker-1", actorClass: "worker", tenantId: "tenant-1", portalId: "portal-1" },
      scope: { tenantId: "tenant-1", portalId: "portal-1", requestedSurface: "worker" },
      contract: getAcceleratorPrimitiveContract("accelerator.index.document_context"),
    });

    expect(policy.authorizationModelVersion).toBe(ACCELERATOR_OPENFGA_AUTHORIZATION_MODEL_VERSION);
  });
});
