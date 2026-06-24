/**
 * PR 6: rendering / visual-alignment regression tests for the hospitality
 * workspace surfaces.
 *
 * These tests anchor what *future* style changes can't break:
 *   - the workspace entry-point modules still export their public API
 *   - the client-workspace boundary contract (no data fetching, no seeded
 *     fallback, references the canonical reference image) is documented
 *   - the visual-regression playwright spec exists and references the
 *     correct reference image paths
 *
 * Pixel-level diff lives in
 * tests/e2e/visual-regression-workspaces.spec.ts (gated by
 * PLAYWRIGHT_VISUAL_REGRESSION=1; run pre-merge by an engineer or designer).
 */
import { describe, expect, it } from "vitest";
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";

describe("PR 6: workspace module shape", () => {
  it("OperatorWorkspaceView module exports are intact", async () => {
    const mod = await import(
      "@/components/dashboard/hospitality/operator-workspace/OperatorWorkspaceView"
    );
    expect(typeof mod.OperatorWorkspaceView).toBe("function");
  });

  it("HospitalityCustomerPortalView module exports are intact", async () => {
    const mod = await import(
      "@/components/dashboard/hospitality/CustomerPortalView"
    );
    expect(typeof mod.HospitalityCustomerPortalView).toBe("function");
  });

  it("HospitalityCorporateBlockTree module exports are intact", async () => {
    const mod = await import(
      "@/components/dashboard/hospitality/CorporateBlockTree"
    );
    expect(typeof mod.HospitalityCorporateBlockTree).toBe("function");
  });
});

describe("PR 6: client-workspace boundary contract", () => {
  const readme = readFileSync(
    join(process.cwd(), "src/components/dashboard/hospitality/client-workspace/README.md"),
    "utf8",
  );

  it("documents that subcomponents have no data-fetching responsibility", () => {
    expect(readme).toMatch(/no data-fetching responsibility/);
  });

  it("documents the seeded-fallback contract from PR 5", () => {
    expect(readme).toMatch(/never re-introduces seeded fallback content/);
  });

  it("references the canonical reference image", () => {
    expect(readme).toMatch(/client-workspace-reference\.png/);
  });
});

describe("PR 6: visual regression baseline assets", () => {
  const referencePath = (file: string) =>
    join(process.cwd(), "docs/references/hospitality-portal-surface-system", file);

  it("client workspace reference image is checked in", () => {
    expect(existsSync(referencePath("client-workspace-reference.png"))).toBe(true);
  });

  it("operator workspace reference image is checked in", () => {
    expect(existsSync(referencePath("operator-workspace-reference.png"))).toBe(true);
  });

  it("alternate client workspace reference is checked in", () => {
    expect(existsSync(referencePath("client-workspace-alt-reference.png"))).toBe(true);
  });

  it("playwright visual-regression spec exists and gates on env var", () => {
    const spec = readFileSync(
      join(process.cwd(), "tests/e2e/visual-regression-workspaces.spec.ts"),
      "utf8",
    );
    expect(spec).toMatch(/PLAYWRIGHT_VISUAL_REGRESSION/);
    expect(spec).toMatch(/client-workspace-reference\.png/);
    expect(spec).toMatch(/operator-workspace-reference\.png/);
  });
});
