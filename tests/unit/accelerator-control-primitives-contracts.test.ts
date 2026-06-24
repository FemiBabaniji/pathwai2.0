import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  ACCELERATOR_CONTROL_PLANE_PRIMITIVE_IDS,
  listAcceleratorPrimitiveContracts,
} from "@/lib/accelerator/packet/primitive-contracts";
import { getAcceleratorResource } from "@/lib/accelerator/primitives";

const repoRoot = process.cwd();

describe("accelerator control primitive contracts", () => {
  it("registers all eight control primitives with schemas, cache tags, resources, and release compatibility", () => {
    const contracts = listAcceleratorPrimitiveContracts()
      .filter((contract) => ACCELERATOR_CONTROL_PLANE_PRIMITIVE_IDS.includes(contract.primitiveId as never));

    expect(contracts.map((contract) => contract.primitiveId)).toEqual([...ACCELERATOR_CONTROL_PLANE_PRIMITIVE_IDS]);
    for (const contract of contracts) {
      expect(contract.lifecycle.inputSchema).toBe(`${contract.primitiveId}.input`);
      expect(contract.lifecycle.outputSchema).toBe(`${contract.primitiveId}.output`);
      expect(contract.lifecycle.releaseCompatibility.requiresKnownRelease).toBe(true);
      expect(contract.cacheTags.length).toBeGreaterThan(0);
      expect(contract.resourceBindings.length).toBeGreaterThan(0);
      for (const binding of contract.resourceBindings) {
        expect(getAcceleratorResource(binding.resourceId), `${contract.primitiveId} -> ${binding.resourceId}`).toBeTruthy();
      }
    }
  });

  it("keeps request writes, read-only queries, and projection replay policy explicit", () => {
    const byId = new Map(listAcceleratorPrimitiveContracts().map((contract) => [contract.primitiveId, contract]));

    expect(byId.get("accelerator.request.create")?.policyBinding.permissionClass).toBe("accelerator.request.write");
    expect(byId.get("accelerator.request.dispatch")?.policyBinding.permissionClass).toBe("accelerator.request.dispatch");
    expect(byId.get("accelerator.request.capture_response")?.policyBinding.permissionClass)
      .toBe("accelerator.request.response.write");
    expect(byId.get("accelerator.request.evaluate_completion")?.policyBinding.permissionClass)
      .toBe("accelerator.request.evaluate");

    expect(byId.get("accelerator.snapshot.read_runtime")).toMatchObject({
      kind: "query",
      policyBinding: { mutationPolicy: "none" },
    });
    expect(byId.get("accelerator.lineage.read_timeline")).toMatchObject({
      kind: "query",
      policyBinding: { mutationPolicy: "none" },
    });
    expect(byId.get("accelerator.projection.materialize_outbox")).toMatchObject({
      kind: "project",
      surfaces: expect.arrayContaining(["worker", "operator"]),
    });
  });

  it("keeps control primitive contract modules below 350 lines", () => {
    const files = [
      "src/lib/accelerator/packet/contracts/control-plane.ts",
      "src/lib/accelerator/control-plane/runtime.ts",
      "src/lib/accelerator/control-plane/request-runtime.ts",
      "src/lib/accelerator/control-plane/request-lifecycle.ts",
      "src/lib/accelerator/control-plane/store.ts",
      "src/lib/accelerator/primitives/control-plane-resources.ts",
    ];
    const oversized = files
      .map((file) => ({
        file,
        lines: fs.readFileSync(path.join(repoRoot, file), "utf8").split("\n").length,
      }))
      .filter((entry) => entry.lines > 350);

    expect(oversized).toEqual([]);
  });
});
