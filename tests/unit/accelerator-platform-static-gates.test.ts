import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { listAcceleratorPrimitiveContracts } from "@/lib/accelerator/packet/primitive-contracts";
import { getAcceleratorResource } from "@/lib/accelerator/primitives";
import { ACCELERATOR_SOURCE_SPLIT_PLAN } from "@/lib/accelerator/platform/split-plan";

const repoRoot = process.cwd();

function walkSourceFiles(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];

  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) return walkSourceFiles(fullPath);
    if (/\.(ts|tsx)$/.test(entry.name)) return [fullPath];
    return [];
  });
}

function relativePath(filePath: string) {
  return path.relative(repoRoot, filePath).replaceAll(path.sep, "/");
}

describe("accelerator platform static gates", () => {
  it("keeps completed architecture-cleanup split modules below the line cap", () => {
    const completedSplitRoots = [
      "src/lib/accelerator/portal-block-stream.ts",
      "src/lib/accelerator/portal-block-stream",
      "src/lib/accelerator/portfolio/widget-definitions.ts",
      "src/lib/accelerator/portfolio/widget-definitions",
    ].map((entry) => path.join(repoRoot, entry));
    const oversized = completedSplitRoots.flatMap((entry) => {
      if (!fs.existsSync(entry)) return [];
      if (fs.statSync(entry).isFile()) return [entry];
      return walkSourceFiles(entry);
    })
      .map((filePath) => ({
        path: relativePath(filePath),
        lines: fs.readFileSync(filePath, "utf8").split("\n").length,
      }))
      .filter((entry) => entry.lines > 350);

    expect(oversized).toEqual([]);
  });

  it("requires executable lifecycle, policy, resource, cache, and release metadata for every primitive", () => {
    const contracts = listAcceleratorPrimitiveContracts();

    for (const contract of contracts) {
      expect(contract.lifecycle.inputSchema, contract.primitiveId).toMatch(/^accelerator\./);
      expect(contract.lifecycle.outputSchema, contract.primitiveId).toMatch(/^accelerator\./);
      expect(contract.lifecycle.idempotency.semanticKeyParts.length, contract.primitiveId).toBeGreaterThan(0);
      expect(contract.lifecycle.releaseCompatibility.requiresKnownRelease, contract.primitiveId).toBe(true);
      expect(contract.policyBinding.permissionClass, contract.primitiveId).toMatch(/^accelerator\./);
      expect(contract.cacheTags.length, contract.primitiveId).toBeGreaterThan(0);
      expect(contract.resourceBindings.length, contract.primitiveId).toBeGreaterThan(0);

      for (const binding of contract.resourceBindings) {
        expect(getAcceleratorResource(binding.resourceId), `${contract.primitiveId} -> ${binding.resourceId}`).not.toBeNull();
      }
    }
  });

  it("keeps widget UI on primitive query projections with explicit mutation policy", () => {
    const widgetContracts = listAcceleratorPrimitiveContracts()
      .filter((contract) => contract.primitiveId.startsWith("accelerator.query.widget."));

    expect(widgetContracts.length).toBeGreaterThan(0);
    expect(widgetContracts.every((contract) => contract.kind === "query")).toBe(true);
    expect(widgetContracts.every((contract) => contract.policyBinding.mutationPolicy === "none")).toBe(true);
    expect(widgetContracts.every((contract) => contract.cacheTags.some((tag) => tag.includes("widget-projection")))).toBe(true);
  });

  it("requires a ticketed split plan for grandfathered over-350-line accelerator files", () => {
    const planned = new Set(ACCELERATOR_SOURCE_SPLIT_PLAN.map((entry) => entry.path));
    const roots = [
      "src/lib/accelerator",
      "src/lib/portal-ai/core",
      "src/lib/public-runtime/accelerator",
      "src/app/api/accelerator",
      "src/app/api/t/portal",
      "src/app/api/i/portal",
    ].map((entry) => path.join(repoRoot, entry));
    const oversized = roots.flatMap(walkSourceFiles)
      .map((filePath) => ({
        path: relativePath(filePath),
        lines: fs.readFileSync(filePath, "utf8").split("\n").length,
      }))
      .filter((entry) => entry.lines > 350);
    const unplanned = oversized.filter((entry) => !planned.has(entry.path));

    expect(unplanned).toEqual([]);
  });

  it("keeps primitive data modules free of React component imports", () => {
    const dataModuleRoots = [
      "src/lib/accelerator/packet",
      "src/lib/accelerator/primitives",
      "src/lib/accelerator/background-jobs",
      "src/lib/accelerator/records",
      "src/lib/portal-ai/core",
    ].map((entry) => path.join(repoRoot, entry));
    const offenders = dataModuleRoots.flatMap(walkSourceFiles)
      .filter((filePath) => fs.readFileSync(filePath, "utf8").includes("@/components/"))
      .map(relativePath);

    expect(offenders).toEqual([]);
  });

  it("keeps local harness publish out of production service barrels", () => {
    for (const filePath of [
      "src/lib/accelerator/solutions/client-portal-service.ts",
      "src/lib/accelerator/solutions/client-portal/publisher.ts",
    ]) {
      expect(fs.readFileSync(path.join(repoRoot, filePath), "utf8")).not.toContain(
        "publishClientPortalSolutionDraftForLocalHarnessOnly",
      );
    }
    expect(fs.readFileSync(path.join(repoRoot, "src/lib/accelerator/solutions/client-portal/publisher-local.ts"), "utf8")).toContain(
      "NODE_ENV === \"production\"",
    );
  });

  it("keeps completed cleanup split modules free of UI and route imports", () => {
    const splitRoots = [
      "src/lib/accelerator/portal-block-stream",
      "src/lib/accelerator/portfolio/widget-definitions",
    ].map((entry) => path.join(repoRoot, entry));
    const forbiddenPatterns = [
      "@/components/",
      "@/app/",
      "next/navigation",
      "next/server",
      "react",
      "react-dom",
    ];
    const offenders = splitRoots.flatMap(walkSourceFiles)
      .flatMap((filePath) => {
        const contents = fs.readFileSync(filePath, "utf8");
        return forbiddenPatterns
          .filter((pattern) => contents.includes(pattern))
          .map((pattern) => `${relativePath(filePath)} -> ${pattern}`);
      });

    expect(offenders).toEqual([]);
  });
});
