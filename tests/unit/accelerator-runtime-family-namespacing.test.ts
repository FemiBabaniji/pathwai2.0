import { describe, expect, it } from "vitest";
import {
  buildAcceleratorPrimitiveProcessCacheKey,
  buildAcceleratorPrimitiveRelease,
  buildAcceleratorRuntimeFamilyCacheTag,
  buildAcceleratorRuntimeFamilyResourceKey,
  evaluateAcceleratorPrimitivePolicy,
  getAcceleratorPrimitiveContract,
} from "@/lib/accelerator/primitives";

describe("accelerator runtime family namespacing", () => {
  it("namespaces resource keys, cache tags, releases, and vector rows by runtime family", () => {
    const resourceKey = buildAcceleratorRuntimeFamilyResourceKey({
      runtimeFamily: "immigration",
      resourceId: "resource.document_context_store",
      tenantId: "tenant-1",
      portalId: "portal-1",
      resourceKey: "context-1",
    });
    const cacheTag = buildAcceleratorRuntimeFamilyCacheTag({
      runtimeFamily: "immigration",
      tag: "accelerator-vector-source-context:tenant-1:portal-1",
    });
    const release = buildAcceleratorPrimitiveRelease({
      runtimeFamily: "immigration",
      createdAt: "2026-05-16T00:00:00.000Z",
    });

    expect(resourceKey).toBe("immigration:resource.document_context_store:tenant-1:portal-1:context-1");
    expect(cacheTag).toBe("immigration:accelerator-vector-source-context:tenant-1:portal-1");
    expect(release.runtimeFamily).toBe("immigration");
    expect(release.vectorRelease.runtimeFamily).toBe("immigration");
  });

  it("prevents raw document context reads across runtime families unless policy permits it", () => {
    const contract = getAcceleratorPrimitiveContract("accelerator.index.document_context");
    const denied = evaluateAcceleratorPrimitivePolicy({
      contract,
      actor: { actorId: "worker-1", actorClass: "worker", tenantId: "tenant-1", runtimeFamily: "immigration" },
      scope: {
        tenantId: "tenant-1",
        portalId: "portal-1",
        requestedSurface: "worker",
        runtimeFamily: "immigration",
        resourceRuntimeFamily: "accelerator",
      },
    });
    const allowed = evaluateAcceleratorPrimitivePolicy({
      contract,
      actor: { actorId: "worker-1", actorClass: "worker", tenantId: "tenant-1", runtimeFamily: "immigration" },
      scope: {
        tenantId: "tenant-1",
        portalId: "portal-1",
        requestedSurface: "worker",
        runtimeFamily: "immigration",
        resourceRuntimeFamily: "accelerator",
        allowCrossRuntimeRaw: true,
      },
    });

    expect(denied).toMatchObject({
      allowed: false,
      reason: "Cross-runtime raw document context access requires explicit policy permission.",
    });
    expect(denied.auditLabels).toContain("runtime:immigration");
    expect(allowed.allowed).toBe(true);
    expect(allowed.auditLabels).toContain("runtime:immigration");
  });

  it("keeps process cache keys separate by runtime family", () => {
    const base = {
      primitiveId: "accelerator.query.document_context_search",
      query: { q: "traction" },
    };

    expect(buildAcceleratorPrimitiveProcessCacheKey({
      ...base,
      scope: { tenantId: "tenant-1", portalId: "portal-1", runtimeFamily: "accelerator" },
    })).not.toBe(buildAcceleratorPrimitiveProcessCacheKey({
      ...base,
      scope: { tenantId: "tenant-1", portalId: "portal-1", runtimeFamily: "immigration" },
    }));
  });
});
