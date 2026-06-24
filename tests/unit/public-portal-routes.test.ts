import { describe, expect, it } from "vitest";
import {
  buildPublicPortalApiPath,
  buildPublicPortalPagePath,
  buildPublicPortalPageUrl,
  isPublicPortalRoomPath,
  resolvePortalRuntimeFamilyFromPathname,
} from "@/lib/public-runtime/shared/routes";

describe("public portal route helpers", () => {
  it("builds canonical page and api paths for all runtime families", () => {
    expect({
      hospitalityPage: buildPublicPortalPagePath({
        runtimeFamily: "hospitality",
        slug: "meridian-labs",
        token: "share-1",
      }),
      hospitalityApi: buildPublicPortalApiPath({
        runtimeFamily: "hospitality",
        slug: "meridian-labs",
        token: "share-1",
        suffix: "assistant",
      }),
      acceleratorPage: buildPublicPortalPagePath({
        runtimeFamily: "accelerator",
        slug: "atlas-health",
        token: "share-2",
        invite: "invite-2",
      }),
      acceleratorApi: buildPublicPortalApiPath({
        runtimeFamily: "accelerator",
        slug: "atlas-health",
        suffix: "founder-profile/document-access",
        token: "share-2",
        invite: "invite-2",
        searchParams: {
          path: "engagements/portal-1/documents/deck.pdf",
        },
      }),
      immigrationPage: buildPublicPortalPagePath({
        runtimeFamily: "immigration",
        slug: "case-review",
        token: "share-3",
        searchParams: {
          panel: "documents",
        },
      }),
    }).toMatchInlineSnapshot(`
      {
        "acceleratorApi": "/api/t/portal/atlas-health/founder-profile/document-access?token=share-2&invite=invite-2&path=engagements%2Fportal-1%2Fdocuments%2Fdeck.pdf",
        "acceleratorPage": "/t/portal/atlas-health?token=share-2&invite=invite-2",
        "hospitalityApi": "/api/portal/meridian-labs/assistant?token=share-1",
        "hospitalityPage": "/portal/meridian-labs?token=share-1",
        "immigrationPage": "/i/portal/case-review?token=share-3&panel=documents",
      }
    `);
  });

  it("builds canonical public urls for app-host and tenant-host surfaces", () => {
    expect({
      hospitalityAppUrl: buildPublicPortalPageUrl({
        runtimeFamily: "hospitality",
        slug: "meridian-labs",
        token: "share-1",
        appOrigin: "https://app.coarray.test",
      }),
      acceleratorAppUrl: buildPublicPortalPageUrl({
        runtimeFamily: "accelerator",
        slug: "atlas-health",
        token: "share-2",
        appOrigin: "https://app.coarray.test",
        publicRouteStyle: "tenant_slug",
      }),
      acceleratorTenantHostUrl: buildPublicPortalPageUrl({
        runtimeFamily: "accelerator",
        slug: "atlas-health",
        token: "share-2",
        tenantHostname: "bfn-uoft.coarray.com",
        currentHost: "lvh.me:3000",
        publicRouteStyle: "default_host",
      }),
      immigrationTenantHostUrl: buildPublicPortalPageUrl({
        runtimeFamily: "immigration",
        slug: "case-review",
        token: "share-3",
        tenantHostname: "global-bridge.coarray.com",
        currentHost: "lvh.me:3000",
        publicRouteStyle: "default_host",
      }),
    }).toMatchInlineSnapshot(`
      {
        "acceleratorAppUrl": "https://app.coarray.test/t/portal/atlas-health?token=share-2",
        "acceleratorTenantHostUrl": "http://bfn-uoft.lvh.me:3000/atlas-health?token=share-2",
        "hospitalityAppUrl": "https://app.coarray.test/portal/meridian-labs?token=share-1",
        "immigrationTenantHostUrl": "http://global-bridge.lvh.me:3000/case-review?token=share-3",
      }
    `);
  });

  it("resolves runtime family from page and api namespaces", () => {
    expect({
      hospitalityPage: resolvePortalRuntimeFamilyFromPathname("/portal/meridian-labs"),
      acceleratorPage: resolvePortalRuntimeFamilyFromPathname("/t/portal/atlas-health"),
      immigrationPage: resolvePortalRuntimeFamilyFromPathname("/i/portal/case-review"),
      hospitalityApi: resolvePortalRuntimeFamilyFromPathname("/api/portal/meridian-labs/assistant"),
      acceleratorApi: resolvePortalRuntimeFamilyFromPathname("/api/t/portal/atlas-health/access"),
      immigrationApi: resolvePortalRuntimeFamilyFromPathname("/api/i/portal/case-review/access"),
    }).toMatchInlineSnapshot(`
      {
        "acceleratorApi": "accelerator",
        "acceleratorPage": "accelerator",
        "hospitalityApi": "hospitality",
        "hospitalityPage": "hospitality",
        "immigrationApi": "immigration",
        "immigrationPage": "immigration",
      }
    `);
  });

  it("recognizes only canonical public room paths as room routes", () => {
    expect({
      hospitalityRoom: isPublicPortalRoomPath({
        pathname: "/portal/meridian-labs/documents",
        slug: "meridian-labs",
        roomKey: "documents",
      }),
      acceleratorRoom: isPublicPortalRoomPath({
        pathname: "/t/portal/atlas-health/documents",
        slug: "atlas-health",
        roomKey: "documents",
      }),
      tenantDirectory: isPublicPortalRoomPath({
        pathname: "/immigration-workspace-demo/directory",
        slug: "immigration-workspace-demo",
        roomKey: "directory",
      }),
    }).toMatchInlineSnapshot(`
      {
        "acceleratorRoom": true,
        "hospitalityRoom": true,
        "tenantDirectory": false,
      }
    `);
  });
});
