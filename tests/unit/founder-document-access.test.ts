import { describe, expect, it } from "vitest";
import {
  buildFounderPortalDocumentAccessUrl,
  extractFounderDocumentStoragePath,
} from "@/lib/accelerator/founder-document-access";

describe("founder document access helpers", () => {
  it("extracts a private-bucket storage path from legacy public URLs", () => {
    expect(
      extractFounderDocumentStoragePath(
        "https://example.supabase.co/storage/v1/object/public/engagement-files/engagements/portal-1/documents/deck.pdf",
      ),
    ).toBe("engagements/portal-1/documents/deck.pdf");
  });

  it("builds a portal access URL that preserves access params", () => {
    expect(
      buildFounderPortalDocumentAccessUrl({
        slug: "pathwai",
        storagePath: "engagements/portal-1/documents/deck.pdf",
        token: "share-token",
        invite: "invite-token",
      }),
    ).toBe(
      "/api/t/portal/pathwai/founder-profile/document-access?path=engagements%2Fportal-1%2Fdocuments%2Fdeck.pdf&token=share-token&invite=invite-token",
    );
  });

  it("builds the immigration profile document access URL for immigration runtimes", () => {
    expect(
      buildFounderPortalDocumentAccessUrl({
        slug: "maple",
        storagePath: "engagements/portal-1/documents/passport.pdf",
        runtimeFamily: "immigration",
      }),
    ).toBe(
      "/api/i/portal/maple/profile/document-access?path=engagements%2Fportal-1%2Fdocuments%2Fpassport.pdf",
    );
  });
});
