import { execFileSync } from "node:child_process";
import { expect, test, type Page } from "@playwright/test";

function buildPortalBuilderMarkup() {
  return execFileSync("node", ["--import", "tsx", "scripts/render-accelerator-dynamic-portal-builder.ts"], {
    cwd: process.cwd(),
    encoding: "utf8",
  });
}

test.describe("accelerator dynamic portal builder", () => {
  test("operator can inspect drag handles, bindings, preview modes, and primitive publish path", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 980 });
    await page.setContent(buildPortalBuilderMarkup());

    await expect(page.getByText("Portal builder")).toBeVisible();
    await expect(page.getByText("Responsive canvas")).toBeVisible();
    await expect(page.getByText("Honoree member portfolio")).toBeVisible();
    await expect(page.getByText("Document room template")).toBeVisible();
    await expect(page.locator("[data-layout-kind='grid_v1']")).toBeVisible();
    await expect(page.locator("[data-dnd-kit-sortable]").first()).toBeVisible();
    await expect(page.getByLabel("resize").first()).toBeVisible();
    await expect(page.getByText("accelerator.release.bind_graph")).toBeVisible();
    await expect(page.getByText("accelerator.portal.instantiate_solution", { exact: true }).first()).toBeVisible();
    await expect(page.getByText("function.portal.instantiate_solution").first()).toBeVisible();
    await expect(page.getByText("accelerator.snapshot.read_runtime", { exact: true }).first()).toBeVisible();
    await expect(page.getByText("accelerator.lineage.read_timeline")).toBeVisible();
    await expectNoHorizontalOverflow(page);

    await page.setViewportSize({ width: 390, height: 900 });
    await expect(page.getByText("Portal builder")).toBeVisible();
    await expect(page.getByText("Primitive publish path")).toBeVisible();
    await expectNoHorizontalOverflow(page);
  });
});

async function expectNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(2);
}
