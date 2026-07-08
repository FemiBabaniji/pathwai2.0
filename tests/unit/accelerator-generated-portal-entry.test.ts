import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { GeneratedPortalCommunityEntry } from "@/components/accelerator/generated-portal/GeneratedPortalCommunityEntry";
import { GeneratedPortalRuntimeView } from "@/components/accelerator/generated-portal/GeneratedPortalRuntimeView";

describe("generated portal community entry", () => {
  it("renders a public login doorway for community self-serve portal creation", () => {
    const html = renderToStaticMarkup(createElement(GeneratedPortalCommunityEntry, {
      loginHref: "/auth/login?next=%2Fapp%2Fportal%2Fportal_live",
      portalId: "portal_live",
    }));

    expect(html).toContain("Community portal");
    expect(html).toContain("Create your member portal");
    expect(html).toContain("Sign in to answer the member intake");
    expect(html).toContain("href=\"/auth/login?next=%2Fapp%2Fportal%2Fportal_live\"");
  });

  it("keeps the public portal page behind the generated runtime access service", () => {
    const pagePath = path.join(process.cwd(), "src/app/app/portal/[portalId]/page.tsx");
    const source = fs.readFileSync(pagePath, "utf8");

    expect(source).toContain("resolveGeneratedPortalRuntimeAccess");
    expect(source).toContain("if (!releaseId) notFound()");
    expect(source).not.toContain("getDemoAdminClient");
    expect(source).not.toContain("ensureCommunitySelfServePortalAccess");
    expect(source).not.toContain("createSupabaseAcceleratorStateEngineStore");
    expect(source).not.toContain("resolveTenantPortalAppSession");
  });

  it("does not imply generated portal readiness without projected data lineage", () => {
    const html = renderToStaticMarkup(createElement(GeneratedPortalRuntimeView, {
      portalApp: {
        memberSetup: { sourceIntake: null },
      } as never,
      runtimeState: {
        capturedCount: 0,
        fields: {},
        objectEventCount: 0,
        projectedWidgets: [],
        projections: [],
        requiredCount: 1,
        request: null,
        sourceEvents: [],
        status: "ready",
        submission: null,
      },
      userLabel: "Member One",
    }));

    expect(html).toContain("Member canvas");
    expect(html).toContain("Profile");
    expect(html).toContain("Documents");
    expect(html).toContain("Readiness");
    expect(html).toContain("Requests");
    expect(html).toContain("Your profile details will collect here");
    expect(html).toContain("Getting started");
    expect(html).not.toContain("Projection awaiting display fields");
    expect(html).not.toContain("source events");
    expect(html).not.toContain("primitive");
    expect(html).not.toContain("Your workspace is ready");
    expect(html).not.toContain("Synced projection ready");
  });

  it("renders logged-in members into a simple module canvas", () => {
    const html = renderToStaticMarkup(createElement(GeneratedPortalRuntimeView, {
      portalApp: {
        memberSetup: { sourceIntake: null },
      } as never,
      runtimeState: {
        capturedCount: 1,
        fields: {
          company: "Northstar Labs",
          displayName: "Ari Founder",
          oneLiner: "AI workflow tooling for operators",
        },
        objectEventCount: 1,
        projectedWidgets: [{
          fields: {
            company: "Northstar Labs",
            oneLiner: "AI workflow tooling for operators",
          },
          outputRef: "widget_projection://founder_snapshot/source_evt_1",
          projection: {
            channel: "object_projection.widget",
            objectId: "managed_object_1",
            outputRef: "widget_projection://founder_snapshot/source_evt_1",
            projectionId: "projection_1",
            sourceEventId: "source_evt_1",
            status: "succeeded",
          },
          requirement: {
            consumesObjectFields: ["company", "oneLiner"],
            runtimeKind: "profile_module",
            widgetId: "founder_snapshot",
          },
        }],
        projections: [{
          channel: "object_projection.widget",
          objectId: "managed_object_1",
          outputRef: "widget_projection://founder_snapshot/source_evt_1",
          projectionId: "projection_1",
          sourceEventId: "source_evt_1",
          status: "succeeded",
        }],
        requiredCount: 1,
        request: null,
        sourceEvents: [{
          normalizedPayload: {
            company: "Northstar Labs",
            oneLiner: "AI workflow tooling for operators",
          },
          sourceEventId: "source_evt_1",
        }],
        status: "ready",
        submission: null,
      } as never,
      userLabel: "ari@example.com",
    }));

    expect(html).toContain("Member canvas");
    expect(html).toContain("Ari Founder");
    expect(html).toContain("Founder Snapshot");
    expect(html).toContain("Northstar Labs");
    expect(html).toContain("Open");
    expect(html).toContain("Up to date");
    expect(html).toContain("Review or update");
    expect(html).not.toContain("Run module");
    expect(html).not.toContain("Primitive input context");
    expect(html).not.toContain("managedObjectId");
    expect(html).not.toContain("managed_object_1");
  });
});
