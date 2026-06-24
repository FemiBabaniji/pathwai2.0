/**
 * MW-5: manual multi-viewport QA gate for the widget-library composition flow.
 *
 * This spec is intentionally opt-in rather than part of the default CI run.
 * It verifies the live composition route at phone, tablet, and laptop widths,
 * captures screenshots into the Playwright report, and exercises the add/remove
 * widget flow after the mobile-first ordering changes.
 *
 * Run:
 *   PLAYWRIGHT_WIDGET_LIBRARY_MOBILE_QA=1 npx playwright test tests/e2e/widget-library-demo-composition-mobile-first.spec.ts
 */
import { test, expect, type Locator, type Page, type TestInfo } from "@playwright/test";

const SHOULD_RUN = process.env.PLAYWRIGHT_WIDGET_LIBRARY_MOBILE_QA === "1";
const COMPOSITION_ROUTE = "/widget-library-demo?tab=composition&view=top";
const PHONE_VIEWPORT = { width: 390, height: 844 };
const TABLET_VIEWPORT = { width: 820, height: 1180 };
const LAPTOP_VIEWPORT = { width: 1440, height: 960 };

async function waitForCompositionReady(page: Page) {
  await page.goto(COMPOSITION_ROUTE, { waitUntil: "domcontentloaded" });
  await expect(page.getByText("Widget composer")).toBeVisible();
  await page.getByText("Loading demo session…").waitFor({ state: "hidden" }).catch(() => undefined);
  await expect(page.getByRole("button", { name: "Add widget", exact: true })).toBeVisible();
}

async function readTop(locator: Locator) {
  await expect(locator).toBeVisible();
  return locator.evaluate((node) => {
    const rect = node.getBoundingClientRect();
    return rect.top + window.scrollY;
  });
}

async function readBox(locator: Locator) {
  await expect(locator).toBeVisible();
  const box = await locator.boundingBox();
  expect(box).not.toBeNull();
  return box!;
}

async function setComposerLayout(page: Page, layout: { left: string[]; right: string[] }) {
  const token = await page.evaluate(async () => {
    const response = await fetch("/api/widget-library-demo/session", {
      method: "GET",
      credentials: "same-origin",
    });
    const payload = await response.json().catch(() => null) as {
      session?: { token?: string | null };
    } | null;
    return payload?.session?.token ?? null;
  });

  expect(token).toBeTruthy();

  await page.evaluate(({ nextToken, nextLayout }) => {
    window.localStorage.setItem(
      `widget-library-demo-layout:${nextToken}`,
      JSON.stringify(nextLayout),
    );
  }, {
    nextToken: token,
    nextLayout: layout,
  });

  await page.reload({ waitUntil: "domcontentloaded" });
  await expect(page.getByText("Widget composer")).toBeVisible();
  await page.getByText("Loading demo session…").waitFor({ state: "hidden" }).catch(() => undefined);
}

async function attachScreenshot(page: Page, name: string, testInfo: TestInfo) {
  const image = await page.screenshot({ fullPage: true });
  await testInfo.attach(name, {
    body: image,
    contentType: "image/png",
  });
}

test.describe("widget-library-demo mobile-first QA", () => {
  test.skip(!SHOULD_RUN, "set PLAYWRIGHT_WIDGET_LIBRARY_MOBILE_QA=1 to run");

  test("phone width keeps a deliberate reading order for the default composition", async ({ page }, testInfo) => {
    await page.setViewportSize(PHONE_VIEWPORT);
    await waitForCompositionReady(page);

    const mobileStack = page.locator("section.lg\\:hidden").first();
    const portfolioMetrics = mobileStack.getByRole("heading", { name: "Portfolio metrics" });
    const openTo = mobileStack.getByRole("heading", { name: "Open To" });
    const founderSnapshot = mobileStack.getByRole("heading", { name: "Founder snapshot" });
    const ventureSummary = mobileStack.getByRole("heading", { name: "Sora Health" });
    const programGoals = mobileStack.getByRole("heading", { name: "Program goals" });
    const readiness = page.locator("aside").first().getByText("Profile readiness");

    expect(await readTop(portfolioMetrics)).toBeLessThan(await readTop(openTo));
    expect(await readTop(openTo)).toBeLessThan(await readTop(founderSnapshot));
    expect(await readTop(founderSnapshot)).toBeLessThan(await readTop(ventureSummary));
    expect(await readTop(ventureSummary)).toBeLessThan(await readTop(programGoals));
    expect(await readTop(readiness)).toBeGreaterThan(await readTop(programGoals));

    await attachScreenshot(page, "phone-default-composition", testInfo);
  });

  test("phone width stays intentional when the composition becomes sparse", async ({ page }, testInfo) => {
    await page.setViewportSize(PHONE_VIEWPORT);
    await waitForCompositionReady(page);
    await setComposerLayout(page, {
      left: [],
      right: ["metric_strip", "open_to"],
    });

    const mobileStack = page.locator("section.lg\\:hidden").first();
    const portfolioMetrics = mobileStack.getByRole("heading", { name: "Portfolio metrics" });
    const openTo = mobileStack.getByRole("heading", { name: "Open To" });
    const readiness = page.locator("aside").first().getByText("Profile readiness");

    expect(await readTop(portfolioMetrics)).toBeLessThan(await readTop(openTo));
    expect(await readTop(readiness)).toBeGreaterThan(await readTop(openTo));
    await expect(mobileStack.getByText("Supporting artifacts")).toHaveCount(0);

    await attachScreenshot(page, "phone-sparse-composition", testInfo);
  });

  test("tablet width keeps the add and remove widget flow stable", async ({ page }, testInfo) => {
    await page.setViewportSize(TABLET_VIEWPORT);
    await waitForCompositionReady(page);

    const removeButtons = page.getByRole("button", { name: "Remove widget" });
    const removeCountBefore = await removeButtons.count();

    await page.getByRole("button", { name: "Add widget", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Add widget" })).toBeVisible();
    await expect(page.getByText("Support blocks and contact paths")).toBeVisible();

    await page.getByRole("button", { name: "Contact Add to the utility stack.", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Where should Contact live?" })).toBeVisible();

    await page.getByRole("button", {
      name: "Left column Use for narrative and founder story modules.",
      exact: true,
    }).click();

    const mobileStack = page.locator("section.lg\\:hidden").first();
    await expect(mobileStack.getByRole("heading", { name: "Contact" })).toBeVisible();

    const removeButtonsAfterAdd = page.getByRole("button", { name: "Remove widget" });
    const removeCountAfterAdd = await removeButtonsAfterAdd.count();
    expect(removeCountAfterAdd).toBe(removeCountBefore + 1);

    await removeButtonsAfterAdd.nth(removeCountAfterAdd - 1).click();
    await expect(mobileStack.getByRole("heading", { name: "Contact" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Remove widget" })).toHaveCount(removeCountBefore);

    await attachScreenshot(page, "tablet-add-remove-flow", testInfo);
  });

  test("laptop width preserves the desktop bento structure and secondary rail", async ({ page }, testInfo) => {
    await page.setViewportSize(LAPTOP_VIEWPORT);
    await waitForCompositionReady(page);

    const desktopGrid = page.locator("section.hidden.lg\\:grid").first();
    const founderSnapshotBox = await readBox(
      desktopGrid.getByRole("heading", { name: "Founder snapshot" }),
    );
    const portfolioMetricsBox = await readBox(
      desktopGrid.getByRole("heading", { name: "Portfolio metrics" }),
    );
    const readinessBox = await readBox(
      page.locator("aside").first().getByText("Profile readiness"),
    );

    expect(Math.abs(founderSnapshotBox.y - portfolioMetricsBox.y)).toBeLessThan(80);
    expect(founderSnapshotBox.x).toBeLessThan(portfolioMetricsBox.x);
    expect(readinessBox.x).toBeGreaterThan(portfolioMetricsBox.x);

    await attachScreenshot(page, "laptop-bento-layout", testInfo);
  });
});
