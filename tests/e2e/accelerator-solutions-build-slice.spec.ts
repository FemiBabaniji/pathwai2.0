import { execFileSync } from "node:child_process";
import { test, expect, type Page } from "@playwright/test";

function buildSolutionsMarkup() {
  return execFileSync("node", ["--import", "tsx", "scripts/render-accelerator-solutions-build-slice.ts"], {
    cwd: process.cwd(),
    encoding: "utf8",
  });
}

test.describe("accelerator Solutions workspace", () => {
  test("does not render the removed green mock builder", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 980 });
    await page.setContent(buildSolutionsMarkup());

    await expect(page.getByRole("heading", { name: "Solutions workspace" })).toBeVisible();
    await expect(page.getByText("Mock builder removed")).toBeVisible();
    await expect(page.getByText("Green route shell")).toBeVisible();
    await expect(page.getByText("Static portal builder canvas")).toBeVisible();
    await expect(page.getByText("Operator production solution builder")).toHaveCount(0);
    await expect(page.getByText("Portal builder", { exact: true })).toHaveCount(0);
    await expect(page.getByText("Responsive canvas")).toHaveCount(0);
    await expect(page.getByText("New solution: member_portfolio")).toHaveCount(0);
    await expect(page.getByText("PortalObject created")).toHaveCount(0);
    await expect(page.getByText("Release center", { exact: true })).toHaveCount(0);
    await expectNoHorizontalOverflow(page);

    await page.setViewportSize({ width: 390, height: 900 });
    await expect(page.getByRole("heading", { name: "Solutions workspace" })).toBeVisible();
    await expect(page.getByText("Mock builder removed")).toBeVisible();
    await expectNoHorizontalOverflow(page);
  });
});

async function expectNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(2);
}
