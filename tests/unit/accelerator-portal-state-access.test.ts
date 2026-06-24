import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { buildFounderPortalStateUpdateColumns } from "@/lib/founder/published-runtime-repository";
import { loadPortalStateForViewer } from "@/lib/accelerator/portal-state-access";
import { buildAcceleratorPublishedSnapshot } from "./tenant-portfolio-index.fixtures";

function buildFocusedSnapshot() {
  const snapshot = buildAcceleratorPublishedSnapshot({
    startupName: "Sora Health",
    founderName: "Naomi Clarke",
  });

  snapshot.acceleratorDataPack.founder.email = "naomi.private@example.com";
  snapshot.acceleratorDataPack.founder.phone = null;
  snapshot.acceleratorDataPack.startup.demoUrl = null;
  snapshot.acceleratorDataPack.startup.vision = null;
  snapshot.acceleratorDataPack.startup.incorporated = null;
  snapshot.acceleratorDataPack.startup.externalFunding = null;
  snapshot.acceleratorDataPack.traction.revenueStatus = null;
  snapshot.acceleratorDataPack.program.challenges = null;
  snapshot.acceleratorDataPack.program.successDefinition = null;
  snapshot.acceleratorDataPack.program.expectations = null;
  snapshot.acceleratorDataPack.networking.supportQuestions = [];
  snapshot.acceleratorDataPack.networking.expertiseOffered = [
    "Healthcare partnerships",
  ];
  snapshot.acceleratorDataPack.networking.peerTopics = [];
  snapshot.acceleratorDataPack.networking.currentTools = [];
  snapshot.acceleratorDataPack.networking.resourceGaps = null;
  snapshot.acceleratorDataPack.networking.biggestHurdle = null;
  snapshot.acceleratorDataPack.networking.learningPreference = null;
  snapshot.acceleratorDataPack.networking.giveHelpStyle = null;
  snapshot.acceleratorDataPack.networking.workingStyle = null;
  snapshot.acceleratorDataPack.networking.feedbackApproach = null;
  snapshot.acceleratorDataPack.networking.qualitiesContext = null;
  snapshot.acceleratorDataPack.networking.personalDevelopmentGoals = [];
  snapshot.acceleratorDataPack.networking.growthAreas = [];

  return snapshot;
}

describe("accelerator portal-state access", () => {
  it("passes the supplied viewer through portal context projection instead of forcing owner state", () => {
    const source = readFileSync(join(process.cwd(), "src/lib/accelerator/update-packet/context.ts"), "utf8");

    expect(source).toContain("viewer: args.viewer ??");
    expect(source).not.toContain("viewer: {\n      actorClass: \"operator_owner\"");
  });

  it("strips gated fields from the public portal projection", () => {
    const snapshot = buildFocusedSnapshot();
    const writeColumns = buildFounderPortalStateUpdateColumns({
      portalState: snapshot,
      updatedAt: "2026-05-13T12:00:00.000Z",
    });

    const publicSnapshot = loadPortalStateForViewer({
      portalState: writeColumns.portal_state,
      portalStateGated: writeColumns.portal_state_gated,
      viewer: null,
    }) as typeof snapshot;

    expect({
      publicProjection: {
        founderEmail: publicSnapshot.acceleratorDataPack.founder.email,
        founderPhone: publicSnapshot.acceleratorDataPack.founder.phone,
        demoUrl: publicSnapshot.acceleratorDataPack.startup.demoUrl,
        vision: publicSnapshot.acceleratorDataPack.startup.vision,
        incorporated: publicSnapshot.acceleratorDataPack.startup.incorporated,
        externalFunding: publicSnapshot.acceleratorDataPack.startup.externalFunding,
        revenueStatus: publicSnapshot.acceleratorDataPack.traction.revenueStatus,
        expertiseOffered: publicSnapshot.acceleratorDataPack.networking.expertiseOffered,
      },
      storedGatedValues: writeColumns.portal_state_gated,
    }).toMatchInlineSnapshot(`
      {
        "publicProjection": {
          "demoUrl": null,
          "expertiseOffered": [],
          "externalFunding": null,
          "founderEmail": null,
          "founderPhone": null,
          "incorporated": null,
          "revenueStatus": null,
          "vision": null,
        },
        "storedGatedValues": {
          "contact.email": "naomi.private@example.com",
          "networkIntent.expertiseOffered": [
            "Healthcare partnerships",
          ],
        },
      }
    `);
  });

  it("round-trips gated packet fields through storage helpers for no, partial, and full viewers", () => {
    const snapshot = buildFocusedSnapshot();
    const writeColumns = buildFounderPortalStateUpdateColumns({
      portalState: snapshot,
      updatedAt: "2026-05-13T12:00:00.000Z",
    });

    expect(writeColumns.portal_state_gated).toEqual({
      "contact.email": "naomi.private@example.com",
      "networkIntent.expertiseOffered": [
        "Healthcare partnerships",
      ],
    });

    const noScopeSnapshot = loadPortalStateForViewer({
      portalState: writeColumns.portal_state,
      portalStateGated: writeColumns.portal_state_gated,
    }) as typeof snapshot;
    const partialScopeSnapshot = loadPortalStateForViewer({
      portalState: writeColumns.portal_state,
      portalStateGated: writeColumns.portal_state_gated,
      viewer: {
        scopes: ["founder_private"],
        fieldScopes: ["admin:legal_disclosure"],
      },
    }) as typeof snapshot;
    const fullScopeSnapshot = loadPortalStateForViewer({
      portalState: writeColumns.portal_state,
      portalStateGated: writeColumns.portal_state_gated,
      viewer: {
        scopes: ["founder_private", "operator_only", "audit_only"],
        fieldScopes: ["operator:internal_notes", "admin:legal_disclosure"],
      },
    }) as typeof snapshot;

    expect(noScopeSnapshot.acceleratorDataPack.startup.name).toBe("Sora Health");
    expect(noScopeSnapshot.acceleratorDataPack.founder.email).toBeNull();
    expect(noScopeSnapshot.acceleratorDataPack.networking.expertiseOffered).toEqual([]);

    expect(partialScopeSnapshot.acceleratorDataPack.startup.name).toBe("Sora Health");
    expect(partialScopeSnapshot.acceleratorDataPack.founder.email).toBe("naomi.private@example.com");
    expect(partialScopeSnapshot.acceleratorDataPack.networking.expertiseOffered).toEqual([]);

    expect(fullScopeSnapshot.acceleratorDataPack.startup.name).toBe("Sora Health");
    expect(fullScopeSnapshot.acceleratorDataPack.founder.email).toBe("naomi.private@example.com");
    expect(fullScopeSnapshot.acceleratorDataPack.networking.expertiseOffered).toEqual([
      "Healthcare partnerships",
    ]);
  });
});
