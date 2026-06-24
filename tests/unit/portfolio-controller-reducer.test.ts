import { describe, expect, it } from "vitest";
import {
  applyPortfolioFieldEdit,
  applyPortfolioStoredStateMutation,
  buildPortfolioDomainState,
} from "@/lib/accelerator/portfolio";
import {
  buildBfnSamplePortalDataPack,
  buildBfnSamplePortalPresentation,
  buildBfnSamplePortalTemplate,
} from "@/lib/accelerator/demo/bfn-sample-portal";
import { buildFounderProfileDraft } from "@/lib/accelerator/founder-profile-draft";

describe("portfolio controller reducer", () => {
  it("maps visible.openTo edits through the shared draft reducer", () => {
    const dataPack = buildBfnSamplePortalDataPack();
    const mutation = applyPortfolioFieldEdit({
      currentDraft: buildFounderProfileDraft(dataPack),
      event: {
        kind: "field_edited",
        source: "operator_update",
        path: "visible.openTo",
        value: ["Investors", "Mentorship"],
        at: "2026-04-30T12:00:00.000Z",
      },
    });

    expect(mutation.updates).toMatchObject({
      openToSelections: "Investors\nMentorship",
    });
    expect(mutation.patch.networking.openTo).toEqual(["Investors", "Mentorship"]);
    expect(mutation.changedCanonicalPaths).toEqual(["networkIntent.openTo"]);
  });

  it("hydrates domain-state provenance from stored portfolio mutations", () => {
    const template = buildBfnSamplePortalTemplate();
    const dataPack = buildBfnSamplePortalDataPack();
    const presentation = buildBfnSamplePortalPresentation(template, dataPack);
    const storedState = applyPortfolioStoredStateMutation({
      source: "founder_portal_update",
      changedCanonicalPaths: ["snapshot.bio"],
      at: "2026-04-30T12:00:00.000Z",
      summary: "Founder updated Founder snapshot.",
      widgetId: "founder_snapshot",
    });

    const state = buildPortfolioDomainState({
      dataPack,
      presentation,
      storedState,
    });

    expect(state.snapshot.bio.source).toBe("founder_portal_update");
    expect(state.snapshot.bio.updatedAt).toBe("2026-04-30T12:00:00.000Z");
    expect(state.meta.latestActivity[0]?.summary).toBe("Founder updated Founder snapshot.");
  });

  it("maps contact edits without reassigning founder identity links", () => {
    const dataPack = buildBfnSamplePortalDataPack();
    const mutation = applyPortfolioFieldEdit({
      currentDraft: buildFounderProfileDraft(dataPack),
      event: {
        kind: "field_edited",
        source: "operator_update",
        path: "visible.contact",
        value: [
          { kind: "email", value: "hello@sora.health" },
          { kind: "phone", value: "+1 416 555 0101" },
          { kind: "website", value: "https://sora.example" },
          { kind: "schedule", value: "https://cal.com/sora" },
          { kind: "linkedin", value: "https://linkedin.com/in/should-not-move" },
        ],
        at: "2026-04-30T12:00:00.000Z",
      },
    });

    expect(mutation.updates).toMatchObject({
      founderEmail: "hello@sora.health",
      founderPhone: "+1 416 555 0101",
      startupWebsite: "https://sora.example",
      scheduleUrl: "https://cal.com/sora",
    });
    expect("founderLink" in mutation.updates).toBe(false);
    expect(mutation.changedCanonicalPaths).toEqual([
      "contact.email",
      "contact.phone",
      "contact.website",
      "contact.scheduleUrl",
    ]);
  });
});
