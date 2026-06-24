/**
 * Fife Run — full two-sided workflow.
 *
 * Owner side (Fife) drives real UI.
 * Operator side (Santiago / The Hospitality Brand tenant) drives operator-only
 * actions through the Supabase service-role client because most operator
 * dashboard surfaces are auth-gated and several Tier 1 PRs (4.8, 7, 7.1, 8, 28)
 * are not yet on main. The service-role path exercises the same DB rows and
 * RPCs the operator UI would mutate.
 *
 * Stages (matches Santiago's described workflow):
 *   A. Fife fills owner intake → lands on portal at intake stage
 *   B. Fife uploads photos → waits
 *   C. Operator sees Fife profile → qualifies him → advances to qualification
 *   D. Fife sees transition + notification, sees revenue fit + new docs
 *   E. Operator advances Fife to proposal stage
 *   F. Operator runs control-room analysis on the data packet
 *   G. Operator asks question on portal → Fife answers
 *   H. Operator generates contract via doc generator
 *   I. Fife signs + pays via Stripe
 *   J. Fife → onboarding
 *
 * Requires:
 *   NEXT_PUBLIC_SUPABASE_URL
 *   SUPABASE_SERVICE_ROLE_KEY
 *
 * Run:
 *   npm run test:e2e -- tests/e2e/fife-run.spec.ts
 */
import { test, expect, type Page } from "@playwright/test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { applyOperatorAction } from "../../src/lib/control-room/operator-actions";
import { processHospitalityNotifications } from "../../src/lib/hospitality/notifications/runtime";
import { FifeRunNotebook } from "./helpers/fife-run-notebook";

const TENANT_SLUG = process.env.FIFE_TENANT_SLUG ?? "thehospitalitybrand";

const FIFE = {
  context: { source: "Direct outreach from HB", research_depth: "Ready to decide" },
  property: {
    count: 1,
    type: "Condo",
    markets: "Fife, Scotland",
    tier: "Premium",
    valueBand: "$500k – $2M",
  },
  ops: {
    model: "I self-manage",
    painPoints: ["Inconsistent bookings", "Pricing feels off"],
  },
  goals: {
    primaryOutcome: "Maximize revenue",
    personalUseWeeks: 2,
    involvement: "Monthly reports",
    timeline: "Within 30 days",
  },
  qualification: {
    exclusivityOk: "Yes",
    priorOperator: "Never worked with one",
  },
  contact: {
    name: "Fife Owner — World Cup 2026",
    email: `fife+${Date.now()}@example.com`,
    phone: "+1 555 010 2026",
    entity: "Individual",
    decisionRole: "I decide",
  },
} as const;

// 1x1 transparent PNG — smallest possible valid file Fife can upload.
const TINY_PNG = Buffer.from(
  "89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d49444154789c63000100000005000100" +
    "0d0a2db40000000049454e44ae426082",
  "hex",
);

test.describe.configure({ mode: "serial" });

test.describe("Fife Run — Santiago two-sided workflow", () => {
  const notebook = new FifeRunNotebook();
  let admin: SupabaseClient | null = null;

  test.beforeAll(async () => {
    await FifeRunNotebook.reset();
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (url && key) admin = createClient(url, key);
  });

  test.afterAll(async () => {
    await notebook.finalize();
    // eslint-disable-next-line no-console
    console.log(`\n[Fife Run] Notes: ${FifeRunNotebook.notesPath()}\n`);
  });

  test("Fife → operator → Fife: full lifecycle to onboarding", async ({ page, request, browser }, testInfo) => {
    test.setTimeout(360_000);
    notebook.attachPage(page);

    let portalSlug: string | null = null;
    let portalToken: string | null = null;
    let portalUrl: string | null = null;
    let engagementId: string | null = null;
    let tenantId: string | null = null;
    let recordId: string | null = null;
    let operatorActorId: string | null = null;

    // ════════════════════════════════════════════════════════════════════
    // STAGE A — FIFE FILLS INTAKE → LANDS ON PORTAL
    // ════════════════════════════════════════════════════════════════════

    await test.step("A1 — Fife: fill /intake/owner form (6 steps)", async () => {
      notebook.beginStep("A1-intake-fill", null);
      await page.goto("/intake/owner", { waitUntil: "domcontentloaded" });

      // step 1: context
      await selectRadio(page, FIFE.context.source);
      await selectRadio(page, FIFE.context.research_depth);
      await page.getByRole("button", { name: /^Next$/ }).click();

      // step 2: property
      await fillNumber(page, "1", FIFE.property.count);
      await selectRadio(page, FIFE.property.type);
      await fillText(page, "Toronto, ON", FIFE.property.markets);
      await selectRadio(page, FIFE.property.tier);
      await selectRadio(page, FIFE.property.valueBand);
      await page.getByRole("button", { name: /^Next$/ }).click();

      // step 3: operation
      await selectRadio(page, FIFE.ops.model);
      for (const p of FIFE.ops.painPoints) await selectRadio(page, p);
      await page.getByRole("button", { name: /^Next$/ }).click();

      // step 4: goals
      await selectRadio(page, FIFE.goals.primaryOutcome);
      await fillNumber(page, "0", FIFE.goals.personalUseWeeks);
      await selectRadio(page, FIFE.goals.involvement);
      await selectRadio(page, FIFE.goals.timeline);
      await page.getByRole("button", { name: /^Next$/ }).click();

      // step 5: qualification
      await selectRadio(page, FIFE.qualification.exclusivityOk);
      await selectRadio(page, FIFE.qualification.priorOperator);
      await page.getByRole("button", { name: /^Next$/ }).click();

      // step 6: contact
      await fillText(page, "Jane Doe", FIFE.contact.name);
      await fillText(page, "jane@example.com", FIFE.contact.email);
      await fillText(page, "+1 555 000 0000", FIFE.contact.phone);
      await selectRadio(page, FIFE.contact.entity);
      await selectRadio(page, FIFE.contact.decisionRole);

      notebook.observe("INFO", "All 6 intake steps filled with Fife persona data.");
      await notebook.snapshot(page, "form-ready-to-submit");
    });
    await notebook.endStep(testInfo);

    await test.step("A2 — Fife: submit → backend creates engagement + portal", async () => {
      notebook.beginStep("A2-intake-submit", "PR 17 onboarding seam");

      const intakePromise = page.waitForResponse(
        (r) => r.url().includes("/api/intake/owner") && r.request().method() === "POST",
        { timeout: 30_000 },
      );
      await page.getByRole("button", { name: /^Submit$/ }).click();
      const intakeResp = await intakePromise;
      const body = (await intakeResp.json().catch(() => ({}))) as Record<string, unknown>;

      if (intakeResp.status() >= 400) {
        notebook.observe("BLOCKER", `Intake POST returned ${intakeResp.status()}: ${JSON.stringify(body).slice(0, 300)}`);
        throw new Error("Intake submit failed — workflow cannot continue.");
      }

      portalSlug = typeof body.portalSlug === "string" ? body.portalSlug : null;
      portalToken = typeof body.portalToken === "string" ? body.portalToken : null;
      portalUrl = typeof body.portalUrl === "string" ? body.portalUrl : null;

      if (!portalSlug || !portalToken) {
        notebook.observe("BLOCKER", `Backend returned no portalSlug/portalToken. Body: ${JSON.stringify(body).slice(0, 300)}`);
        throw new Error("No portal slug/token from intake.");
      }

      notebook.observe("INFO", `Engagement created. slug=${portalSlug}.`);
      await page.waitForURL(/\/portal\//, { timeout: 15_000 });
      await notebook.snapshot(page, "landed-on-portal");
    });
    await notebook.endStep(testInfo);

    await test.step("A3 — resolve engagementId + tenantId via service-role", async () => {
      notebook.beginStep("A3-resolve-ids", null);
      if (!admin) {
        notebook.observe(
          "BLOCKER",
          "SUPABASE_SERVICE_ROLE_KEY not set — operator-side stages cannot run. Set it and retry.",
        );
        throw new Error("Missing service role.");
      }
      const { data, error } = await admin
        .from("engagements")
        .select("id, tenant_id, phase, name, owner_id")
        .eq("slug", portalSlug!)
        .maybeSingle();
      if (error || !data) {
        notebook.observe("BLOCKER", `Could not resolve engagement by slug ${portalSlug}: ${error?.message ?? "not found"}`);
        throw new Error("Engagement not in DB.");
      }
      engagementId = data.id as string;
      tenantId = data.tenant_id as string;
      operatorActorId = typeof data.owner_id === "string" ? data.owner_id : null;
      const { data: record } = await admin
        .from("lifecycle_records")
        .select("id")
        .eq("engagement_id", engagementId)
        .order("updated_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      recordId = typeof record?.id === "string" ? record.id : null;
      notebook.observe(
        "INFO",
        `engagement.id=${engagementId}, tenant_id=${tenantId}, record_id=${recordId ?? "missing"}, operator_actor=${operatorActorId ?? "missing"}, initial phase=${data.phase}, name="${data.name}".`,
      );
    });
    await notebook.endStep(testInfo);

    // ════════════════════════════════════════════════════════════════════
    // STAGE B — FIFE UPLOADS PHOTOS, WAITS
    // ════════════════════════════════════════════════════════════════════

    await test.step("B1 — Fife: upload property photo", async () => {
      notebook.beginStep("B1-photo-upload", null);

      const uploadResp = await request.post("/api/portal/owner/upload", {
        multipart: {
          engagementId: engagementId!,
          token: portalToken!,
          file: {
            name: "fife-property-front.png",
            mimeType: "image/png",
            buffer: TINY_PNG,
          },
        },
      });

      if (!uploadResp.ok()) {
        const errBody = await uploadResp.text();
        notebook.observe("MAJOR", `Photo upload failed: ${uploadResp.status()} ${errBody.slice(0, 200)}`);
      } else {
        notebook.observe("INFO", `Photo upload accepted: ${uploadResp.status()}.`);
      }

      // Verify the observation row landed
      const { data: obs } = await admin!
        .from("raw_observations")
        .select("id, observation_type, raw_content_json")
        .eq("engagement_id", engagementId!)
        .order("created_at", { ascending: false })
        .limit(5);
      const photoObs = (obs ?? []).find((o) => String(o.observation_type ?? "").includes("portal_upload"));
      if (!photoObs) {
        notebook.observe("MAJOR", "No portal_upload observation row found — operator won't see Fife's photo in the data packet.");
      } else {
        notebook.observe("INFO", `Observation row created (id=${photoObs.id}).`);
      }
    });
    await notebook.endStep(testInfo);

    // ════════════════════════════════════════════════════════════════════
    // STAGE C — OPERATOR QUALIFIES FIFE
    // ════════════════════════════════════════════════════════════════════

    await test.step("C1 — operator: read Fife profile + photos (control-room data)", async () => {
      notebook.beginStep("C1-operator-review", "PR 9 triage view");

      const { data: eng } = await admin!
        .from("engagements")
        .select("id, name, phase, persona, slug, tenant_id, created_at")
        .eq("id", engagementId!)
        .single();
      const { data: observations } = await admin!
        .from("raw_observations")
        .select("id, observation_type, raw_content_json, created_at")
        .eq("engagement_id", engagementId!);
      const ledger = await loadLedgerSlots(admin!, engagementId!);

      notebook.observe(
        "INFO",
        `Operator sees: phase=${eng?.phase}, ${observations?.length ?? 0} observations, ${ledger?.length ?? 0} ledger entries.`,
      );
      const slotsPresent = (ledger ?? []).map((l) => l.slot_key as string);
      const required = ["owner.name", "owner.email", "property.markets", "ops.model", "goals.primary_outcome"];
      const missing = required.filter((k) => !slotsPresent.includes(k));
      if (missing.length > 0) {
        notebook.observe("MAJOR", `Operator review is missing these required slots: ${missing.join(", ")}. Qualification cannot be confident.`);
      }
    });
    await notebook.endStep(testInfo);

    await test.step("C2 — operator: qualify Fife → advance phase intake → qualification", async () => {
      notebook.beginStep("C2-advance-qualification", "PR 4.8 lifecycle");

      const transition = await advancePhase(admin!, engagementId!, "qualification", "Operator qualified Fife from photos + intake data");
      if (!transition.ok) {
        notebook.observe("BLOCKER", `Phase advance to qualification failed: ${transition.error}`);
        throw new Error("Phase advance failed.");
      }
      notebook.observe("INFO", `Phase advanced: ${transition.fromPhase} → qualification.`);
    });
    await notebook.endStep(testInfo);

    // ════════════════════════════════════════════════════════════════════
    // STAGE D — FIFE SEES TRANSITION + NOTIFICATION
    // ════════════════════════════════════════════════════════════════════

    await test.step("D1 — Fife: refresh portal, see new stage", async () => {
      notebook.beginStep("D1-fife-sees-qualification", null);
      await page.reload({ waitUntil: "domcontentloaded" });
      await page.waitForLoadState("networkidle").catch(() => {});

      const portalGet = await request.get(`/api/portal/${portalSlug}?token=${encodeURIComponent(portalToken!)}`);
      const data = (await portalGet.json().catch(() => null)) as { engagement?: { phase?: string } } | null;
      const phase = data?.engagement?.phase ?? null;
      notebook.observe("INFO", `Fife sees engagement.phase = ${phase}.`);
      if (phase !== "qualification") {
        notebook.observe(
          "MAJOR",
          `Phase did not propagate to portal payload (expected qualification, saw ${phase}). Stage transition will look broken to Fife.`,
        );
      }
      await notebook.snapshot(page, "fife-after-qualification");
    });
    await notebook.endStep(testInfo);

    await test.step("D2 — Fife: notification of stage change", async () => {
      notebook.beginStep("D2-notification", "PR 11 notifications");
      await processHospitalityNotifications(admin! as never, {
        engagementId: engagementId!,
        sinceHours: 2,
      });
      const { data: notifs } = await admin!
        .from("notification_deliveries")
        .select("id, trigger_kind, subject, created_at")
        .eq("engagement_id", engagementId!)
        .order("created_at", { ascending: false })
        .limit(10);
      if (!notifs || notifs.length === 0) {
        notebook.observe(
          "MAJOR",
          "No notification delivery row found after forcing the runtime for this engagement. Phase-change communication is still not reaching the owner.",
        );
      } else {
        notebook.observe(
          "INFO",
          `${notifs.length} notification delivery row(s) on the engagement. Latest trigger: ${notifs[0].trigger_kind}.`,
        );
      }
    });
    await notebook.endStep(testInfo);

    // ════════════════════════════════════════════════════════════════════
    // STAGE E — OPERATOR ADVANCES TO PROPOSAL
    // ════════════════════════════════════════════════════════════════════

    await test.step("E1 — operator: advance qualification → proposal", async () => {
      notebook.beginStep("E1-advance-proposal", null);
      const transition = await advancePhase(admin!, engagementId!, "proposal", "Initiating proposal — revenue fit + document set");
      if (!transition.ok) {
        notebook.observe("BLOCKER", `Phase advance to proposal failed: ${transition.error}`);
        throw new Error("Cannot continue past qualification.");
      }
      notebook.observe("INFO", "Phase → proposal.");
    });
    await notebook.endStep(testInfo);

    await test.step("E2 — Fife: sees revenue fit + new document set + 'add more info' affordances", async () => {
      notebook.beginStep("E2-fife-proposal-stage", "PR 5 real document truth · PR 6 visual alignment");

      await page.reload({ waitUntil: "domcontentloaded" });
      await page.waitForLoadState("networkidle").catch(() => {});

      const portalGet = await request.get(`/api/portal/${portalSlug}?token=${encodeURIComponent(portalToken!)}`);
      const data = (await portalGet.json().catch(() => null)) as { engagement?: Record<string, unknown> } | null;
      const eng = data?.engagement ?? null;
      notebook.observe("INFO", `Phase on portal payload: ${(eng as { phase?: string })?.phase ?? "?"}.`);

      // Look for revenue fit text or document presence in DOM
      const hasRevenueFit = (await page.getByText(/revenue|fit|projection/i).count()) > 0;
      const hasDocCallout = (await page.getByText(/agreement|document|contract|proposal/i).count()) > 0;
      const hasMoreInfoCta = (await page.getByRole("button", { name: /add|continue|complete|provide/i }).count()) > 0;

      if (!hasRevenueFit) notebook.observe("MAJOR", "No revenue/fit/projection content visible on Fife's portal at proposal stage.");
      if (!hasDocCallout) notebook.observe("MAJOR", "No document/agreement/contract callout visible — proposal stage is bare.");
      if (!hasMoreInfoCta) notebook.observe("MAJOR", "No 'add more information' affordance visible — Fife has nowhere to continue.");

      await notebook.snapshot(page, "fife-proposal-stage");
    });
    await notebook.endStep(testInfo);

    // ════════════════════════════════════════════════════════════════════
    // STAGE F — OPERATOR CONTROL-ROOM ANALYSIS
    // ════════════════════════════════════════════════════════════════════

    await test.step("F1 — operator: build control-room case file", async () => {
      notebook.beginStep("F1-control-room", "PR 4.5 control room · PR 9 triage");

      // Reuse the same case-file builder the API does, via direct DB queries.
      const [ledger, { data: observations }, { data: refs }] = await Promise.all([
        loadLedgerSlots(admin!, engagementId!),
        admin!.from("raw_observations").select("observation_type, raw_content_json, created_at").eq("engagement_id", engagementId!),
        admin!.from("engagement_references").select("id, kind, payload").eq("engagement_id", engagementId!),
      ]);

      notebook.observe(
        "INFO",
        `Case file: ${ledger?.length ?? 0} slots, ${observations?.length ?? 0} observations, ${refs?.length ?? 0} references.`,
      );

      const dataPacketComplete = (ledger?.length ?? 0) >= 15 && (observations?.length ?? 0) >= 1;
      if (!dataPacketComplete) {
        notebook.observe("MAJOR", "Data packet looks thin — operator cannot do meaningful analysis without the photo + full slot set.");
      }
    });
    await notebook.endStep(testInfo);

    // ════════════════════════════════════════════════════════════════════
    // STAGE G — Q&A LOOP
    // ════════════════════════════════════════════════════════════════════

    await test.step("G1 — operator: post a clarifying question on the portal", async () => {
      notebook.beginStep("G1-operator-question", null);
      if (!recordId) {
        notebook.observe("BLOCKER", "Lifecycle record id is missing, so operator follow-up could not be posted.");
        throw new Error("Missing record id for owner follow-up.");
      }

      await applyOperatorAction({
        db: admin!,
        recordId,
        action: "owner_follow_up_request",
        actorId: operatorActorId ?? undefined,
        payload: {
          roomKey: "scope",
          requestTitle: "Need two final details",
          message: "Please confirm furnishing readiness and whether blackout blinds are needed before we finalize the package.",
        },
      });
      await processHospitalityNotifications(admin! as never, {
        engagementId: engagementId!,
        sinceHours: 2,
      });
      await page.reload({ waitUntil: "domcontentloaded" });
      await page.waitForLoadState("networkidle").catch(() => {});
      const promptVisible = (await page.getByText(/Need two final details|blackout blinds/i).count()) > 0;
      if (!promptVisible) {
        notebook.observe("MAJOR", "Operator follow-up did not appear in the live owner portal thread.");
      } else {
        notebook.observe("INFO", "Operator follow-up is visible in the live owner portal thread.");
      }
    });
    await notebook.endStep(testInfo);

    await test.step("G2 — Fife: see + answer question", async () => {
      notebook.beginStep("G2-fife-answers", null);
      const replyPromise = page.waitForResponse(
        (r) => r.url().includes(`/api/portal/${portalSlug!}/context`) && r.request().method() === "POST",
        { timeout: 30_000 },
      );
      const continuityBox = page.locator("textarea").last();
      await continuityBox.fill("Blackout blinds are needed in both bedrooms. Furnishing is already in place and photo-ready.");
      await page.getByRole("button", { name: /Send reply|Send update/i }).click();
      const replyResp = await replyPromise;
      if (!replyResp.ok()) {
        notebook.observe("MAJOR", `Owner reply failed: ${replyResp.status()} ${(await replyResp.text()).slice(0, 200)}`);
      } else {
        notebook.observe("INFO", `Owner reply saved: ${replyResp.status()}.`);
      }
      await processHospitalityNotifications(admin! as never, {
        engagementId: engagementId!,
        sinceHours: 2,
      });
    });
    await notebook.endStep(testInfo);

    // ════════════════════════════════════════════════════════════════════
    // STAGE H — DOC GENERATION (CONTRACT)
    // ════════════════════════════════════════════════════════════════════

    await test.step("H1 — operator: generate contract via document-runs API", async () => {
      notebook.beginStep("H1-doc-generation", "PR 27 — current branch");
      if (!recordId) {
        notebook.observe("BLOCKER", "Lifecycle record id is missing, so agreement send could not run.");
        throw new Error("Missing record id for agreement send.");
      }
      await applyOperatorAction({
        db: admin!,
        recordId,
        action: "agreement_send",
        actorId: operatorActorId ?? undefined,
        payload: {
          provider: "static",
          roomKey: "deliverables",
          packageLabel: "Agreement package",
          packageStageLabel: "Agreement",
        },
      });

      const { data: envelope } = await admin!
        .from("signature_envelopes")
        .select("id, provider, status")
        .eq("subject_kind", "engagement")
        .eq("subject_id", engagementId!)
        .order("initiated_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (!envelope?.id) {
        notebook.observe("MAJOR", "Agreement send did not create a signature envelope.");
      } else {
        notebook.observe("INFO", `Agreement envelope ready (id=${envelope.id}, provider=${envelope.provider}, status=${envelope.status}).`);
      }

      // Move to negotiation/signed phase to expose the agreement page
      const transition = await advancePhase(admin!, engagementId!, "negotiation", "Contract generated, awaiting signature");
      if (!transition.ok) {
        notebook.observe("MAJOR", `Phase advance to negotiation failed: ${transition.error}`);
      } else {
        notebook.observe("INFO", "Phase → negotiation.");
      }
    });
    await notebook.endStep(testInfo);

    // ════════════════════════════════════════════════════════════════════
    // STAGE I — FIFE SIGNS + PAYS
    // ════════════════════════════════════════════════════════════════════

    await test.step("I1 — Fife: signature lifecycle sent → viewed → signed", async () => {
      notebook.beginStep("I1-signature", "PR 28 — not on main");
      for (const status of ["sent", "viewed", "signed"] as const) {
        const resp = await request.post(`/api/portal/${portalSlug}/signature`, {
          data: { status, token: portalToken },
        });
        if (!resp.ok()) {
          notebook.observe("MAJOR", `signature → ${status} returned ${resp.status()}: ${(await resp.text()).slice(0, 200)}`);
        } else {
          notebook.observe("INFO", `signature → ${status}: ${resp.status()}.`);
        }
      }
      await page.reload({ waitUntil: "domcontentloaded" });
      await waitForPortalReady(page);
      await notebook.snapshot(page, "after-signed");
    });
    await notebook.endStep(testInfo);

    await test.step("I2 — Fife: pay via Stripe widget", async () => {
      notebook.beginStep("I2-stripe-pay", "PR 30 billing");
      await waitForPortalReady(page);
      const paymentCtaVisible = (await page.getByRole("button", { name: /payment|secure|wire|ach/i }).count()) > 0;
      const paymentResp = await request.get(`/api/portal/${portalSlug}/payment-link?token=${encodeURIComponent(portalToken!)}`);
      const paymentPayload = (await paymentResp.json().catch(() => null)) as { url?: string; sessionId?: string; error?: string } | null;
      if (!paymentResp.ok()) {
        notebook.observe("MAJOR", `Payment checkout could not be opened: ${paymentResp.status()} ${paymentPayload?.error ?? ""}`.trim());
      } else if (typeof paymentPayload?.url !== "string" || !paymentPayload.url) {
        notebook.observe("MAJOR", "Payment checkout response did not include a live Stripe URL.");
      } else {
        notebook.observe(
          "INFO",
          `${paymentCtaVisible ? "Portal CTA visible" : "Portal CTA hidden"} · secure checkout session created (${paymentPayload.sessionId ?? "no session id"}). Headless card entry is intentionally skipped.`,
        );
      }
      // Advance phase to signed since Fife has 'paid' (simulated)
      const transition = await advancePhase(admin!, engagementId!, "signed", "Fife signed and paid (simulated for test)");
      if (transition.ok) notebook.observe("INFO", "Phase → signed.");
    });
    await notebook.endStep(testInfo);

    // ════════════════════════════════════════════════════════════════════
    // STAGE J — ONBOARDING
    // ════════════════════════════════════════════════════════════════════

    await test.step("J1 — Fife: lands in onboarding", async () => {
      notebook.beginStep("J1-onboarding", "PR 17 onboarding wizard");
      const transition = await advancePhase(admin!, engagementId!, "delivery", "Onboarding kicked off");
      if (transition.ok) notebook.observe("INFO", "Phase → delivery.");
      await page.reload({ waitUntil: "domcontentloaded" });
      await page.waitForLoadState("networkidle").catch(() => {});

      const portalGet = await request.get(`/api/portal/${portalSlug}?token=${encodeURIComponent(portalToken!)}`);
      const data = (await portalGet.json().catch(() => null)) as { engagement?: { phase?: string } } | null;
      notebook.observe("INFO", `Final phase: ${data?.engagement?.phase}.`);

      const onboardingCues = await page.getByText(/onboarding|welcome|setup|next steps|getting started/i).count();
      if (onboardingCues === 0) {
        notebook.observe("MAJOR", "No onboarding/welcome content surfaces on the portal at delivery phase. Fife sees the same proposal-stage shell.");
      } else {
        notebook.observe("INFO", `${onboardingCues} onboarding-cue text occurrence(s) found.`);
      }
      await notebook.snapshot(page, "onboarding-final");
    });
    await notebook.endStep(testInfo);

    // ════════════════════════════════════════════════════════════════════
    // CLEANUP — make the test re-runnable by archiving the engagement
    // ════════════════════════════════════════════════════════════════════
    await test.step("Z1 — cleanup: archive engagement", async () => {
      notebook.beginStep("Z1-cleanup", null);
      if (admin && engagementId) {
        await admin.from("engagements").update({ phase: "archived" }).eq("id", engagementId);
        notebook.observe("INFO", `Archived engagement ${engagementId}.`);
      }
    });
    await notebook.endStep(testInfo);

    expect(FifeRunNotebook.notesPath()).toMatch(/fife-run-notes\.md$/);
    // suppress unused warning — captured for future steps
    void browser;
  });
});

// ──────────────────────────────────────────────────────────────────────────
// Helpers
// ──────────────────────────────────────────────────────────────────────────

async function advancePhase(
  admin: SupabaseClient,
  engagementId: string,
  toPhase: string,
  reason: string,
): Promise<{ ok: true; fromPhase: string } | { ok: false; error: string }> {
  const { data: cur, error: readErr } = await admin
    .from("engagements")
    .select("phase")
    .eq("id", engagementId)
    .single();
  if (readErr || !cur) return { ok: false, error: readErr?.message ?? "engagement not found" };
  const fromPhase = cur.phase as string;
  if (fromPhase === toPhase) return { ok: true, fromPhase };

  const { error: updErr } = await admin.from("engagements").update({ phase: toPhase }).eq("id", engagementId);
  if (updErr) return { ok: false, error: updErr.message };

  // Best-effort transition row
  await admin
    .from("engagement_phase_transitions")
    .insert({
      engagement_id: engagementId,
      from_phase: fromPhase,
      to_phase: toPhase,
      reason,
    })
    .then(() => undefined, () => undefined);

  return { ok: true, fromPhase };
}

async function loadLedgerSlots(
  admin: SupabaseClient,
  engagementId: string,
): Promise<Array<{ slot_key: string; value?: unknown; value_json?: unknown; created_at?: string | null }>> {
  const legacy = await admin
    .from("engagement_slot_values")
    .select("slot_key, value_json, created_at")
    .eq("engagement_id", engagementId);

  if (!legacy.error && Array.isArray(legacy.data)) {
    return legacy.data as Array<{ slot_key: string; value_json?: unknown; created_at?: string | null }>;
  }

  const modern = await admin
    .from("engagement_ledger_entries")
    .select("slot_key, value, created_at")
    .eq("engagement_id", engagementId);

  return Array.isArray(modern.data)
    ? modern.data as Array<{ slot_key: string; value?: unknown; created_at?: string | null }>
    : [];
}

async function selectRadio(page: Page, label: string): Promise<void> {
  const btn = page.getByRole("button", { name: new RegExp(`^${escapeRegex(label)}$`) });
  await expect(btn, `option "${label}" should be visible`).toBeVisible({ timeout: 15_000 });
  await btn.click();
}

async function fillText(page: Page, placeholder: string, value: string): Promise<void> {
  const input = page.getByPlaceholder(placeholder, { exact: true });
  await expect(input, `input "${placeholder}"`).toBeVisible({ timeout: 15_000 });
  await input.fill(value);
}

async function fillNumber(page: Page, placeholder: string, value: number): Promise<void> {
  const input = page.locator(`input[type="number"][placeholder="${placeholder}"]`).first();
  await expect(input, `number input "${placeholder}"`).toBeVisible({ timeout: 15_000 });
  await input.fill(String(value));
}

async function waitForPortalReady(page: Page): Promise<void> {
  await page.waitForLoadState("networkidle").catch(() => {});
  const loadingShell = page.getByText("Loading room...");
  if (await loadingShell.count()) {
    await loadingShell.first().waitFor({ state: "hidden", timeout: 15_000 }).catch(() => {});
  }
}

function escapeRegex(input: string): string {
  return input.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
