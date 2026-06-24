import { execFileSync } from "node:child_process";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { HOSPITALITY_AUDIENCES } from "@/lib/hospitality/scope/audience";
import {
  getLifecycleDefinition,
  HOSPITALITY_LIFECYCLE_DEFINITIONS,
  HOSPITALITY_LIFECYCLE_STAGE_TUPLES,
} from "@/lib/hospitality/lifecycles";

const ROOT = process.cwd();
const TYPECHECK_CONFIG = path.join(
  ROOT,
  "tests",
  "typecheck",
  "tsconfig.hospitality-lifecycles.json",
);
const TSC_BIN = path.join(
  ROOT,
  "node_modules",
  "typescript",
  "bin",
  "tsc",
);

describe("hospitality lifecycle definitions", () => {
  it("returns the expected stage tuple head and tail for each audience", () => {
    expect(getLifecycleDefinition("owners").stages.at(0)?.key).toBe("inquiry");
    expect(getLifecycleDefinition("owners").stages.at(-1)?.key).toBe("active_management");

    expect(getLifecycleDefinition("corporate").stages.at(0)?.key).toBe("intro");
    expect(getLifecycleDefinition("corporate").stages.at(-1)?.key).toBe("active_account");

    expect(getLifecycleDefinition("investors").stages.at(0)?.key).toBe("intro");
    expect(getLifecycleDefinition("investors").stages.at(-1)?.key).toBe("ongoing_reporting");

    expect(getLifecycleDefinition("cleaners").stages.at(0)?.key).toBe("onboarded");
    expect(getLifecycleDefinition("cleaners").stages.at(-1)?.key).toBe("invoiced");
  });

  it("keeps every audience stage tuple distinct", () => {
    const tuples = HOSPITALITY_AUDIENCES.map((audience) => (
      JSON.stringify(HOSPITALITY_LIFECYCLE_STAGE_TUPLES[audience])
    ));

    expect(new Set(tuples).size).toBe(HOSPITALITY_AUDIENCES.length);
  });

  it("covers every seeded hospitality audience with a lifecycle definition", () => {
    expect(Object.keys(HOSPITALITY_LIFECYCLE_DEFINITIONS).sort()).toEqual(
      [...HOSPITALITY_AUDIENCES].sort(),
    );
  });

  it("enforces audience stage keys at compile time", () => {
    expect(() =>
      execFileSync(
        process.execPath,
        [TSC_BIN, "-p", TYPECHECK_CONFIG, "--noEmit", "--pretty", "false"],
        {
          cwd: ROOT,
          stdio: "pipe",
        },
      ),
    ).not.toThrow();
  });
});
