import { describe, expect, it } from "vitest";
import { renderFounderCampaignEmail } from "@/lib/accelerator/notifications/founder-campaign-email-templates";
import { buildFounderNotificationCampaign } from "@/lib/accelerator/notifications/founder-campaigns";

describe("founder campaign email templates", () => {
  it("renders placeholder-driven founder campaign copy with widget context and portal CTA", () => {
    const campaign = buildFounderNotificationCampaign({
      tenantId: "tenant-1",
      audience: "specific_portals",
      purpose: "stale_profile_nudge",
      targetPortalIds: ["portal-sparrow"],
      subject: "Update {{startupName}} for {{tenantName}}",
      body: "Your profile would be stronger if you add more signal to {{targetWidgetLabel}}.\n\nOpen {{portalUrl}} when you are ready.",
    });

    const rendered = renderFounderCampaignEmail({
      campaign,
      target: {
        portalId: "portal-sparrow",
        portalSlug: "sparrow-labs",
        founderName: "Sara Pope",
        founderEmail: "sara@sparrowlabs.example.com",
        startupName: "Sparrow Labs",
        targetWidgetId: "open_to",
        rationale: "Matching quality is low because support-needs detail is still sparse.",
      },
      tenantName: "BFN Incubator UofT",
      portalUrl: "https://bfn-uoft.coarray.com/sparrow-labs?token=share-123",
    });

    expect(rendered.subject).toBe("Update Sparrow Labs for BFN Incubator UofT");
    expect(rendered.text).toContain("Hi Sara Pope,");
    expect(rendered.text).toContain("Open To");
    expect(rendered.text).toContain("https://bfn-uoft.coarray.com/sparrow-labs?token=share-123");
    expect(rendered.text).toContain("Why this request: Matching quality is low because support-needs detail is still sparse.");
    expect(rendered.html).toContain("Update your profile");
    expect(rendered.actionUrl).toBe("https://bfn-uoft.coarray.com/sparrow-labs?token=share-123");
  });
});
