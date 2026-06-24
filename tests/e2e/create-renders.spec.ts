import { test, expect } from "@playwright/test";

test.describe("create renders workflow", () => {
  test("landing page loads", async ({ page }) => {
    await page.goto("/");
    await expect(
      page.getByRole("heading", {
        level: 1,
        name: "We run the automated sales engine that turns qualified leads into signed proposals.",
      }),
    ).toBeVisible();
  });

  test("founder network landing page loads", async ({ page }) => {
    await page.goto("/pathwai");
    await expect(
      page.getByRole("heading", {
        level: 1,
        name: "Your founder network should not go stale after intake.",
      }),
    ).toBeVisible();
  });

  test("signed-out users can reach the Google auth entrypoint", async ({ page }) => {
    await page.goto("/auth/login");
    await expect(page.getByText(/continue with google/i)).toBeVisible();
  });
});
