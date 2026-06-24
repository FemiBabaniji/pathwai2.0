import { test, expect } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";

function isAcceleratorPortalState(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const record = value as Record<string, unknown>;
  return record.vertical === "accelerator"
    && record.acceleratorDataPack !== undefined
    && record.acceleratorPresentation !== undefined;
}

async function resolveAcceleratorPreviewEngagementId() {
  const directEngagementId = process.env.ACCELERATOR_PREVIEW_ENGAGEMENT_ID
    ?? process.env.VR_ENGAGEMENT_ID
    ?? null;

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceRoleKey) return null;

  const db = createClient(supabaseUrl, serviceRoleKey);
  if (directEngagementId) {
    const { data, error } = await db
      .from("engagements")
      .select("id, tenant_id, portal_state")
      .eq("id", directEngagementId)
      .maybeSingle();

    if (error) {
      throw new Error(error.message || "Failed to load the configured accelerator preview engagement.");
    }

    if (!data?.id || typeof data.tenant_id !== "string") {
      return null;
    }

    return {
      engagementId: data.id,
      tenantId: data.tenant_id,
    };
  }

  const { data, error } = await db
    .from("engagements")
    .select("id, tenant_id, portal_state")
    .not("portal_state", "is", null)
    .order("updated_at", { ascending: false })
    .limit(25);

  if (error) {
    throw new Error(error.message || "Failed to discover an accelerator preview engagement.");
  }

  const match = (data ?? []).find((row) => isAcceleratorPortalState(row.portal_state));
  return typeof match?.id === "string" && typeof match?.tenant_id === "string"
    ? {
        engagementId: match.id,
        tenantId: match.tenant_id,
      }
    : null;
}

function resolveAppOrigin() {
  const baseUrl = new URL(process.env.PLAYWRIGHT_BASE_URL || "http://127.0.0.1:3000");
  if (baseUrl.hostname === "127.0.0.1" || baseUrl.hostname === "localhost" || baseUrl.hostname === "[::1]") {
    baseUrl.hostname = "lvh.me";
  }
  return baseUrl.origin;
}

function createServiceRoleClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceRoleKey) return null;
  return createClient(supabaseUrl, serviceRoleKey);
}

function buildAuthCallbackUrl(args: {
  nextPath: string;
  actionLink?: string | null;
  hashedToken?: string | null;
  verificationType?: string | null;
}) {
  if (args.hashedToken && args.verificationType) {
    return `${resolveAppOrigin()}/auth/callback?token_hash=${encodeURIComponent(args.hashedToken)}&type=${encodeURIComponent(args.verificationType)}&next=${encodeURIComponent(args.nextPath)}`;
  }

  return args.actionLink ?? `${resolveAppOrigin()}/auth/login`;
}

function operatorPreviewBodyMatcher() {
  return /Current accelerator operator (workspace|view)\./;
}

test.describe("accelerator preview smoke", () => {
  test("operator preview stays on the accelerator workspace and can switch back to founder preview", async ({ page }) => {
    const previewTarget = await resolveAcceleratorPreviewEngagementId();
    const admin = createServiceRoleClient();
    test.skip(
      !previewTarget || !admin,
      "set ACCELERATOR_PREVIEW_ENGAGEMENT_ID or VR_ENGAGEMENT_ID and provide Supabase service-role env for auth bootstrap",
    );
    if (!previewTarget || !admin) {
      return;
    }

    const { engagementId, tenantId } = previewTarget;
    const previewPath = `/dashboard/portal-preview/${engagementId}?mode=operator`;
    const email = `playwright-accelerator-preview-${Date.now()}@example.com`;
    const { data: createdUser, error: createUserError } = await admin.auth.admin.createUser({
      email,
      email_confirm: true,
    });
    if (createUserError || !createdUser.user) {
      throw new Error(createUserError?.message || "Failed to create the accelerator smoke-test user.");
    }

    const { error: memberError } = await admin
      .from("tenant_members")
      .insert({
        tenant_id: tenantId,
        user_id: createdUser.user.id,
        role: "viewer",
      });
    if (memberError) {
      await admin.auth.admin.deleteUser(createdUser.user.id);
      throw new Error(memberError.message || "Failed to grant accelerator preview access to the smoke-test user.");
    }

    const { data: linkData, error: linkError } = await admin.auth.admin.generateLink({
      type: "magiclink",
      email,
      options: {
        redirectTo: `${resolveAppOrigin()}/auth/callback?next=${encodeURIComponent(previewPath)}`,
      },
    });
    if (linkError || !linkData.properties?.action_link) {
      throw new Error(linkError?.message || "Failed to generate a magic link for the accelerator smoke-test user.");
    }

    await page.setViewportSize({ width: 1440, height: 960 });
    await page.goto(buildAuthCallbackUrl({
      nextPath: previewPath,
      actionLink: linkData.properties.action_link,
      hashedToken: linkData.properties.hashed_token,
      verificationType: linkData.properties.verification_type,
    }), { waitUntil: "networkidle" });
    await expect(page).toHaveURL(new RegExp(`/dashboard/portal-preview/${engagementId}\\?mode=operator(?:&.*)?$`));

    try {
      await expect(page.getByText("Accelerator preview")).toBeVisible();
      await expect(page.getByText(operatorPreviewBodyMatcher())).toBeVisible();

      const founderPreviewLink = page.getByRole("link", { name: "Client" });
      await expect(founderPreviewLink).toBeVisible();

      await Promise.all([
        page.waitForURL(new RegExp(`/dashboard/portal-preview/${engagementId}(?:\\?.*)?$`)),
        founderPreviewLink.click(),
      ]);
      await page.waitForLoadState("networkidle");

      await expect(page.getByText("Current startup portfolio surface.")).toBeVisible();

      const operatorModeLink = page.getByRole("link", { name: "Operator" });
      await expect(operatorModeLink).toBeVisible();

      await Promise.all([
        page.waitForURL(new RegExp(`/dashboard/portal-preview/${engagementId}\\?mode=operator(?:&.*)?$`)),
        operatorModeLink.click(),
      ]);
      await page.waitForLoadState("networkidle");

      await expect(page.getByText(operatorPreviewBodyMatcher())).toBeVisible();
      await expect(page.getByRole("link", { name: "Client" })).toBeVisible();
    } finally {
      await admin
        .from("tenant_members")
        .delete()
        .eq("tenant_id", tenantId)
        .eq("user_id", createdUser.user.id);
      await admin.auth.admin.deleteUser(createdUser.user.id);
    }
  });
});
