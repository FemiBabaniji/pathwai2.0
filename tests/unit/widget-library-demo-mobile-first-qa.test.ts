import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

describe("MW-5 widget-library-demo QA gate", () => {
  const checklistPath = join(
    process.cwd(),
    "docs/archive/BFN_WIDGET_LIBRARY_MOBILE_FIRST_PR_CHECKLIST.md",
  );
  const specPath = join(
    process.cwd(),
    "tests/e2e/widget-library-demo-composition-mobile-first.spec.ts",
  );

  it("keeps the MW-5 checklist and follow-up targets checked in", () => {
    const checklist = readFileSync(checklistPath, "utf8");

    expect(checklist).toMatch(/## MW-5 Visual QA And Regression Gates/);
    expect(checklist).toMatch(/### Follow-Up Items/);
    expect(checklist).toMatch(/BfnEditableDemoComposition\.tsx/);
    expect(checklist).toMatch(/widget-library-demo-composition-mobile-first\.spec\.ts/);
    expect(checklist).toMatch(/BfnPortfolioDesign\.tsx/);
  });

  it("checks in the opt-in multi-viewport playwright gate", () => {
    expect(existsSync(specPath)).toBe(true);

    const spec = readFileSync(specPath, "utf8");
    expect(spec).toMatch(/PLAYWRIGHT_WIDGET_LIBRARY_MOBILE_QA/);
    expect(spec).toMatch(/widget-library-demo\?tab=composition&view=top/);
    expect(spec).toMatch(/PHONE_VIEWPORT/);
    expect(spec).toMatch(/TABLET_VIEWPORT/);
    expect(spec).toMatch(/LAPTOP_VIEWPORT/);
    expect(spec).toMatch(/Contact/);
    expect(spec).toMatch(/Profile readiness/);
  });
});
