import { test, expect } from "@playwright/test";

const COMPOSITION_ROUTE = "/widget-library-demo?tab=composition";

test.describe("BFN widget-library composition editing", () => {
  test("keeps profile editing in sidebars and document adding in the document workspace", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 960 });
    await page.goto(COMPOSITION_ROUTE, { waitUntil: "networkidle" });

    const founderNoteCard = page.getByRole("button", { name: "Open Founder note" });
    const ventureCard = page.getByRole("button", { name: "Open Venture" });
    const documentsCard = page.getByRole("button", { name: "Open Documents" });

    await expect(founderNoteCard).toBeVisible();
    await expect(ventureCard).toBeVisible();
    await expect(documentsCard).toBeVisible();
    await expect(page.getByRole("button", { name: "Add documents" })).toHaveCount(0);

    await ventureCard.click();
    const ventureDrawer = page.locator("aside");
    await expect(ventureDrawer.getByText("Venture brief")).toBeVisible();
    await expect(ventureDrawer.getByText("Sora Health")).toBeVisible();
    await ventureDrawer.getByRole("button", { name: "Close detail drawer" }).click();
    await expect(page.locator("aside")).toHaveCount(0);

    await founderNoteCard.click();
    const founderDrawer = page.locator("aside");
    await expect(founderDrawer.getByText("What I'm looking for")).toBeVisible();
    await expect(founderDrawer.getByText("Naomi Clarke")).toBeVisible();
    await expect(founderDrawer.getByText("Founder & CEO")).toBeVisible();
    await expect(founderDrawer.getByText("Toronto, Ontario")).toBeVisible();
    await expect(founderDrawer.getByText("Add founder name")).toHaveCount(0);
    await founderDrawer.getByRole("button", { name: "Close detail drawer" }).click();
    await expect(page.locator("aside")).toHaveCount(0);

    await documentsCard.click();
    await expect(page.locator("aside")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Add documents" })).toBeVisible();
    await expect(page.getByText("Packet-backed library")).toBeVisible();
  });
});
