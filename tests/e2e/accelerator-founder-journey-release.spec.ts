import { test, expect } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";

function createServiceRoleClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceRoleKey) return null;
  return createClient(supabaseUrl, serviceRoleKey);
}

function resolveAppOrigin() {
  const baseUrl = new URL(process.env.PLAYWRIGHT_BASE_URL || "http://127.0.0.1:3000");
  if (baseUrl.hostname === "127.0.0.1" || baseUrl.hostname === "localhost" || baseUrl.hostname === "[::1]") {
    baseUrl.hostname = "lvh.me";
  }
  return baseUrl.origin;
}

function resolveTenantOrigin() {
  const explicitOrigin = process.env.ACCELERATOR_RELEASE_TENANT_ORIGIN?.trim();
  if (explicitOrigin) {
    return explicitOrigin;
  }

  const slug = (process.env.ACCELERATOR_RELEASE_TENANT_SLUG || "bfn-uoft").trim().toLowerCase();
  const baseUrl = new URL(resolveAppOrigin());
  const explicitHost = process.env.ACCELERATOR_RELEASE_TENANT_HOST?.trim()
    || process.env.ACCELERATOR_RELEASE_TENANT_HOSTNAME?.trim()
    || null;

  if (explicitHost) {
    baseUrl.host = explicitHost;
    return baseUrl.origin;
  }

  if (baseUrl.hostname === "lvh.me" || baseUrl.hostname.endsWith(".lvh.me")) {
    baseUrl.hostname = `${slug}.lvh.me`;
    return baseUrl.origin;
  }

  if (baseUrl.hostname.endsWith(".coarray.com")) {
    baseUrl.hostname = `${slug}.coarray.com`;
    return baseUrl.origin;
  }

  return baseUrl.origin;
}

function resolveReleaseTenantSlug() {
  return (process.env.ACCELERATOR_RELEASE_TENANT_SLUG || "bfn-uoft").trim().toLowerCase();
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

function buildFounderPayload(uniqueSuffix: string) {
  return {
    firstName: "Naomi",
    lastName: "Clarke",
    email: `naomi+${uniqueSuffix}@example.com`,
    contactPhoneNumber: "+1 416 555 0188",
    mailingAddress: "123 College St, Toronto, ON",
    cohortAcceptedInto: "BFN Cohort Spring 2026",
    uoftStudentNumberAndAffiliation: "100123456 · Rotman Commerce",
    founderBio: "Former nurse turned founder building accessible care.",
    founderStrengths: "Community building\nCustomer discovery",
    founderGrowthAreas: "Financial modelling\nCold outreach",
    startupName: `Sora Health ${uniqueSuffix}`,
    startupStage: "MVP",
    industryAffiliation: "FemTech\nHealth & Wellness",
    incorporated: "yes",
    startupMailingAddress: "Toronto, Ontario",
    companyVisionMission: "Close health equity gaps with culturally competent care.",
    companyBioElevatorPitch: "A period care subscription platform designed for Black and Brown women.",
    businessModel: "Subscription revenue from curated period care plans.",
    externalFunding: "Pre-revenue and bootstrapped",
    revenueStatus: "Pre-revenue",
    topGoals: "Launch waitlist\nFirst 50 subscribers\nSeed round prep",
    milestones: "Jun 2025\nAug 2025\nOct 2025",
    challenges: "Need stronger customer acquisition loops.",
    supportRanking: ["Marketing/Branding/PR", "Financial Planning/Fundraising", "Pitching/Storytelling"],
    biggestHurdle: "Unsure how to acquire the first 50 paying customers.",
    supportQuestions: "How should we structure early GTM?\nWhich channels are best for initial traction?",
    technicalSupportNeeded: "no",
    mentorExpertiseNeeded: "Consumer subscription\nHealthcare partnerships",
    learningPreference: "Warm introductions and tactical operator sessions.",
    resourceGaps: "Need investor-ready financial model templates.",
    legalCounselStatus: "no",
    legalSupportType: "Incorporation and commercial terms review.",
    expertiseAreas: "Brand storytelling\nCustomer interviews",
    peerAdviceTopics: "Community-led growth\nLanding page design",
    giveHelpStyle: "Happy to jump on a short peer working session.",
    openToSelections: ["Co-founder", "Investors", "Brand Partners", "Mentorship"],
    founderQualitiesSought: "Values-aligned investors\nExperienced operators",
    founderQualitiesDetails: "Best with people who know regulated consumer healthcare.",
    workingStyle: "Direct, collaborative, and fast-moving.",
    personalDevelopmentGoals: "Sharper executive communication\nMore confidence in fundraising",
    wellbeingSupport: "Protected deep-work time and realistic pacing.",
    feedbackApproach: "Direct feedback with clear next steps.",
    successfulProgramExperience: "A confident founder profile, pilot demand, and a sharper fundraising story.",
    programExpectations: "Mentor access, warm intros, and practical GTM support.",
    priorAcceleratorPrograms: "no",
    hoursPerWeek: "8-10",
    absences: "None expected.",
    virtualDays: "Tuesdays and Thursdays",
    virtualTimes: "Afternoons",
    virtualAccessibility: "No virtual accessibility needs at the moment.",
    inPersonDays: "Wednesdays",
    inPersonTimes: "Late afternoons",
    inPersonAccessibility: "No in-person accessibility needs at the moment.",
    currentTools: "HubSpot\nNotion\nFigma",
    shirtSize: "M",
    crewneckSize: "L",
    dietaryRestrictions: "Vegetarian",
  };
}

test.describe("accelerator founder journey release gate", () => {
  test("public intake creates a founder portal, unlocks directory access, and supports operator preview", async ({ page }) => {
    const admin = createServiceRoleClient();
    test.skip(!admin, "set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY for the seeded release gate");
    if (!admin) {
      return;
    }

    const tenantOrigin = resolveTenantOrigin();
    const uniqueSuffix = `${Date.now()}`;
    const founderPayload = buildFounderPayload(uniqueSuffix);
    const startupName = founderPayload.startupName;
    const intakeResponse = await fetch(new URL("/api/intake/founder", tenantOrigin), {
      method: "POST",
      headers: {
        "content-type": "application/json",
      },
      body: JSON.stringify(founderPayload),
    });

    expect(intakeResponse.ok).toBeTruthy();
    const intake = await intakeResponse.json() as {
      engagementId: string;
      portalSlug: string;
      portalToken: string;
      portalUrl: string;
    };

    expect(intake.engagementId).toBeTruthy();
    expect(intake.portalSlug).toBeTruthy();
    expect(intake.portalToken).toBeTruthy();

    await page.setViewportSize({ width: 1440, height: 960 });
    await page.goto(new URL(intake.portalUrl, tenantOrigin).toString(), { waitUntil: "networkidle" });
    await expect(page.getByRole("button", { name: "Open Venture" })).toContainText(startupName);
    await expect(page.getByRole("button", { name: "Edit profile" })).toBeVisible();
    await expect(page.getByRole("heading", { name: /Naomi Clarke/ })).toBeVisible();

    const directoryUrl = new URL("/directory", tenantOrigin);
    directoryUrl.searchParams.set("portal", intake.portalSlug);
    directoryUrl.searchParams.set("from", intake.portalSlug);
    directoryUrl.searchParams.set("token", intake.portalToken);
    await page.goto(directoryUrl.toString(), { waitUntil: "networkidle" });
    await expect(page.getByRole("heading", { name: "Directory" })).toBeVisible();
    await expect(page.getByRole("textbox", { name: /Ask anything/i })).toBeVisible();

    const previewPath = `/dashboard/portal-preview/${intake.engagementId}?mode=operator`;
    const operatorEmail = `playwright-accelerator-release-${uniqueSuffix}@example.com`;
    const { data: tenantRow, error: tenantLookupError } = await admin
      .from("tenants")
      .select("id")
      .eq("slug", resolveReleaseTenantSlug())
      .maybeSingle();
    if (tenantLookupError || typeof tenantRow?.id !== "string") {
      throw new Error(tenantLookupError?.message || "Failed to resolve the accelerator release tenant.");
    }
    const { data: createdUser, error: createUserError } = await admin.auth.admin.createUser({
      email: operatorEmail,
      email_confirm: true,
    });
    if (createUserError || !createdUser.user) {
      throw new Error(createUserError?.message || "Failed to create the accelerator release-gate user.");
    }

    const { error: memberError } = await admin
      .from("tenant_members")
      .insert({
        tenant_id: tenantRow.id,
        user_id: createdUser.user.id,
        role: "viewer",
      });
    if (memberError) {
      await admin.auth.admin.deleteUser(createdUser.user.id);
      throw new Error(memberError.message || "Failed to grant accelerator release-gate access.");
    }

    const { data: linkData, error: linkError } = await admin.auth.admin.generateLink({
      type: "magiclink",
      email: operatorEmail,
      options: {
        redirectTo: `${resolveAppOrigin()}/auth/callback?next=${encodeURIComponent(previewPath)}`,
      },
    });
    if (linkError || !linkData.properties?.action_link) {
      await admin
        .from("tenant_members")
        .delete()
        .eq("tenant_id", tenantRow.id)
        .eq("user_id", createdUser.user.id);
      await admin.auth.admin.deleteUser(createdUser.user.id);
      throw new Error(linkError?.message || "Failed to generate a magic link for the accelerator release-gate user.");
    }

    try {
      await page.goto(buildAuthCallbackUrl({
        nextPath: previewPath,
        actionLink: linkData.properties.action_link,
        hashedToken: linkData.properties.hashed_token,
        verificationType: linkData.properties.verification_type,
      }), { waitUntil: "networkidle" });
      await expect(page).toHaveURL(new RegExp(`/dashboard/portal-preview/${intake.engagementId}\\?mode=operator(?:&.*)?$`));
      await expect(page.getByText(operatorPreviewBodyMatcher())).toBeVisible();

      const founderPreviewLink = page.getByRole("link", { name: "Client" });
      await expect(founderPreviewLink).toBeVisible();

      await Promise.all([
        page.waitForURL(new RegExp(`/dashboard/portal-preview/${intake.engagementId}(?:\\?.*)?$`)),
        founderPreviewLink.click(),
      ]);
      await page.waitForLoadState("networkidle");

      await expect(page.getByText("Current startup portfolio surface.")).toBeVisible();
      await expect(page.getByRole("button", { name: "Open Venture" })).toContainText(startupName);
    } finally {
      await admin
        .from("tenant_members")
        .delete()
        .eq("tenant_id", tenantRow.id)
        .eq("user_id", createdUser.user.id);
      await admin.auth.admin.deleteUser(createdUser.user.id);
    }
  });
});
