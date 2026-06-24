import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  assertAcceleratorPrimitiveWorkflowStateModel,
  buildAcceleratorPrimitiveRelease,
  buildAcceleratorWorkflowStateModelDecision,
} from "@/lib/accelerator/primitives";

function walkTsFiles(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) return walkTsFiles(fullPath);
    return /\.(ts|tsx)$/.test(entry.name) ? [fullPath] : [];
  });
}

describe("accelerator workflow state model", () => {
  it("selects database-backed workflow/block runs as primitive state authority", () => {
    const decision = buildAcceleratorWorkflowStateModelDecision();

    expect(decision).toMatchObject({
      schema: "accelerator.workflow_state_model_decision",
      selectedModel: "database_block_runs",
      xstateAvailable: true,
      xstatePosition: "available_for_local_ui_or_simulation_not_primitive_runtime_state",
    });
    expect(decision.durableStores).toEqual(expect.arrayContaining([
      "accelerator_workflow_runs",
      "accelerator_workflow_block_runs",
      "background_jobs",
      "accelerator_primitive_runs",
    ]));
  });

  it("rejects a second primitive workflow authority", () => {
    expect(assertAcceleratorPrimitiveWorkflowStateModel({ requestedModel: "database_block_runs" }))
      .toEqual({ allowed: true, reason: null, selectedModel: "database_block_runs" });
    expect(assertAcceleratorPrimitiveWorkflowStateModel({ requestedModel: "xstate" }))
      .toEqual({
        allowed: false,
        reason: "primitive_workflow_state_model_mismatch",
        selectedModel: "database_block_runs",
      });
  });

  it("publishes the workflow-state decision in primitive releases and keeps primitive paths free of xstate imports", () => {
    const release = buildAcceleratorPrimitiveRelease({ createdAt: "2026-05-16T00:00:00.000Z" });
    const primitiveFiles = walkTsFiles(path.join(process.cwd(), "src/lib/accelerator/primitives"));
    const xstateImports = primitiveFiles
      .filter((file) => fs.readFileSync(file, "utf8").match(/from\s+["']xstate["']/))
      .map((file) => path.relative(process.cwd(), file));

    expect(release.workflowStateModel.selectedModel).toBe("database_block_runs");
    expect(xstateImports).toEqual([]);
  });
});
