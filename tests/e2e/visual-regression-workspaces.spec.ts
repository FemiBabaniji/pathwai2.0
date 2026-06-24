/**
 * PR 6: Visual regression baseline for the client and operator workspaces.
 *
 * This spec is run manually by an engineer or designer pre-merge to verify
 * styling changes haven't drifted from the reference images. It is NOT in
 * the default CI run because a) baseline screenshots are OS-dependent and
 * b) it requires a seeded local dev server.
 *
 * Run:
 *   PLAYWRIGHT_VISUAL_REGRESSION=1 npx playwright test tests/e2e/visual-regression-workspaces.spec.ts --update-snapshots   # baseline
 *   PLAYWRIGHT_VISUAL_REGRESSION=1 npx playwright test tests/e2e/visual-regression-workspaces.spec.ts                       # compare
 *
 * Reference targets:
 *   docs/references/hospitality-portal-surface-system/client-workspace-reference.png
 *   docs/references/hospitality-portal-surface-system/operator-workspace-reference.png
 */
import { test, expect } from "@playwright/test";

const SHOULD_RUN = process.env.PLAYWRIGHT_VISUAL_REGRESSION === "1";

test.describe("hospitality workspace visual regression", () => {
  test.skip(!SHOULD_RUN, "set PLAYWRIGHT_VISUAL_REGRESSION=1 to run");

  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
  });

  test("client workspace matches reference layout", async ({ page }) => {
    const slug = process.env.VR_PORTAL_SLUG;
    test.skip(!slug, "set VR_PORTAL_SLUG to a seeded portal slug");

    await page.goto(`/portal/${slug}`);
    await page.waitForLoadState("networkidle");
    await expect(page).toHaveScreenshot("client-workspace.png", {
      fullPage: true,
      maxDiffPixelRatio: 0.02,
    });
  });

  test("operator workspace matches reference layout", async ({ page }) => {
    const engagementId = process.env.VR_ENGAGEMENT_ID;
    test.skip(!engagementId, "set VR_ENGAGEMENT_ID to a seeded engagement id");

    await page.goto(`/dashboard/portal-preview/${engagementId}?mode=operator`);
    await page.waitForLoadState("networkidle");
    await expect(page).toHaveScreenshot("operator-workspace.png", {
      fullPage: true,
      maxDiffPixelRatio: 0.02,
    });
  });
});
