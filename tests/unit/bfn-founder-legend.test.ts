import { describe, expect, it } from "vitest";
import { buildBfnPortfolioViewModel } from "@/components/accelerator/shell/bfn-view-model";
import {
  buildBfnSamplePortalDataPack,
  buildBfnSamplePortalPresentation,
  buildBfnSamplePortalTemplate,
} from "@/lib/accelerator/demo/bfn-sample-portal";

describe("BFN founder portfolio legend runtime", () => {
  it("renders revenue, stage, and open-to from direct packet-backed founder fields", () => {
    const template = buildBfnSamplePortalTemplate();
    const dataPack = buildBfnSamplePortalDataPack();
    const presentation = buildBfnSamplePortalPresentation(template, dataPack);
    const viewModel = buildBfnPortfolioViewModel(dataPack, presentation);

    expect(viewModel.metrics).toEqual(expect.arrayContaining([
      expect.objectContaining({
        label: "Revenue",
        value: "Pre-revenue",
      }),
      expect.objectContaining({
        label: "Stage",
        value: "MVP",
      }),
    ]));

    expect(viewModel.openTo.map((item) => item.title)).toEqual([
      "Co-founder",
      "Investors",
      "Brand Partners",
      "Mentorship",
    ]);
  });
});
