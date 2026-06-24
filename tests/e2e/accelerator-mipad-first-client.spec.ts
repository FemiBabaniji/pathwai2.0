import { execFileSync } from "node:child_process";
import { expect, test, type Page } from "@playwright/test";

function buildMipadMarkup() {
  return execFileSync("node", ["--import", "tsx", "scripts/render-accelerator-mipad-first-client.ts"], {
    cwd: process.cwd(),
    encoding: "utf8",
  });
}

test.describe("accelerator MIPAD first-client browser journey", () => {
  test("operator can inspect fixture portal creation while production gates stay blocked for durable evidence", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 980 });
    await page.setContent(buildMipadMarkup());

    await expect(page.getByRole("heading", { name: "MIPAD Honoree Portfolio Workspace" })).toBeVisible();
    await expect(page.getByText("fixture-backed Accelerator workspace preview")).toBeVisible();
    await expect(page.getByText("Fixture preview")).toBeVisible();
    await expect(page.getByText("durable tenant workspace row required")).toBeVisible();
    await expect(page.getByText("mipad_honoree_portfolio")).toBeVisible();
    await expect(page.getByText("mipad-honoree-portfolio", { exact: true })).toBeVisible();
    await expect(page.getByText("honoree_member", { exact: true })).toBeVisible();
    await expect(page.getByText("Operator opens Accelerator workspace")).toBeVisible();
    await expect(page.getByText("New solution")).toBeVisible();
    await expect(page.getByText("Airtable roster")).toBeVisible();
    await expect(page.getByText("CSV roster import")).toBeVisible();
    await expect(page.getByText("Portal profile form")).toBeVisible();
    await expect(page.getByText("Portal document upload")).toBeVisible();
    await expect(page.getByText("Source events", { exact: true })).toBeVisible();
    await expect(page.getByText("PortalObjects", { exact: true })).toBeVisible();
    await expect(page.getByText("Primitive runs", { exact: true })).toBeVisible();
    await expect(page.getByText("Temporal workflow")).toBeVisible();
    await expect(page.getByText("accelerator.workflow.document_ingestion", { exact: true })).toBeVisible();
    await expect(page.getByText("MCP hierarchy", { exact: true })).toBeVisible();
    await expect(page.getByText("rollback_release")).toBeVisible();
    await expect(page.getByText("inspect_mcp_context")).toBeVisible();
    await expectNoHorizontalOverflow(page);

    await page.setViewportSize({ width: 390, height: 900 });
    await expect(page.getByText("MIPAD Honoree Portfolio Workspace")).toBeVisible();
    await expect(page.getByText("accelerator.workflow.document_ingestion", { exact: true })).toBeVisible();
    await expectNoHorizontalOverflow(page);
  });
});

async function expectNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(2);
}
