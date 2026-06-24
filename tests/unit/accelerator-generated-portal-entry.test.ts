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

    expect(html).toContain("Projection awaiting display fields");
    expect(html).toContain("No display fields have been produced");
    expect(html).not.toContain("Your workspace is ready");
    expect(html).not.toContain("Synced projection ready");
  });
});
