import { execFileSync } from "node:child_process";
import { expect, test, type Page } from "@playwright/test";

function buildControlPrimitiveMarkup() {
  return execFileSync("node", ["--import", "tsx", "scripts/render-accelerator-control-primitives-operator-flow.ts"], {
    cwd: process.cwd(),
    encoding: "utf8",
  });
}

test.describe("accelerator control primitive operator flow", () => {
  test("operator projection renders the same headless primitive chain", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 920 });
    await page.setContent(buildControlPrimitiveMarkup());

    await expect(page.getByRole("heading", { name: "Accelerator Control Primitive Operator Flow" })).toBeVisible();
    await expect(page.getByText("mipad-honoree-portfolio")).toBeVisible();
    await expect(page.getByText("honoree_member")).toBeVisible();
    await expect(page.getByText("release graph bound")).toBeVisible();
    await expect(page.getByText("request block sequence created")).toBeVisible();
    await expect(page.getByText("member response captured")).toBeVisible();
    await expect(page.getByText("projection outbox materialized: 1")).toBeVisible();
    await expect(page.getByText("runtime snapshot read: 1 transition")).toBeVisible();
    await expect(page.getByText("AI/MCP Inspection Panel")).toBeVisible();
    await expect(page.getByText("Request response captured.")).toBeVisible();
    await expect(page.getByText("Request completion evaluated as completed.")).toBeVisible();
    await expectNoHorizontalOverflow(page);

    await page.setViewportSize({ width: 390, height: 900 });
    await expect(page.getByText("Accelerator Control Primitive Operator Flow")).toBeVisible();
    await expect(page.getByText("AI/MCP Inspection Panel")).toBeVisible();
    await expectNoHorizontalOverflow(page);
  });
});

async function expectNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(2);
}
