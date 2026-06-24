import { describe, expect, it } from "vitest";
import {
  buildFounderPortalPatchFromDraft,
  buildFounderProfileDraft,
} from "@/lib/accelerator/founder-profile-draft";
import { buildBfnSamplePortalDataPack } from "@/lib/accelerator/demo/bfn-sample-portal";

describe("founder profile draft", () => {
  it("treats founder image as a first-class canonical identity field", () => {
    const dataPack = buildBfnSamplePortalDataPack();
    dataPack.founder.imageUrl = "https://cdn.example.com/founders/amina-yusuf.webp";

    const draft = buildFounderProfileDraft(dataPack);
    expect(draft.founderImageUrl).toBe("https://cdn.example.com/founders/amina-yusuf.webp");

    const patch = buildFounderPortalPatchFromDraft({
      ...draft,
      founderImageUrl: "data:image/webp;base64,founder-avatar",
    });

    expect(patch.founder.imageUrl).toBe("data:image/webp;base64,founder-avatar");
  });
});
