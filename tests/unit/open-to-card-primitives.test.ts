import { describe, expect, it } from "vitest";

import { buildBfnSamplePortalDataPack } from "@/lib/accelerator/demo/bfn-sample-portal";
import {
  buildOpenToCardPrimitivesFromDataPack,
  buildOpenToCardPrimitivesFromValue,
} from "@/lib/accelerator/open-to-card-primitives";

describe("open-to card primitives", () => {
  it("builds reusable card data directly from the packet networking state", () => {
    const dataPack = buildBfnSamplePortalDataPack();

    const cards = buildOpenToCardPrimitivesFromDataPack(dataPack);

    expect(cards.map((card) => card.label)).toEqual(dataPack.networking.openTo);
    expect(cards[0]?.description).toContain("co-founder");
  });

  it("preserves fallback descriptions for matching rows and generates descriptions for founder edits", () => {
    const cards = buildOpenToCardPrimitivesFromValue({
      fallbackRows: [
        {
          label: "Investors",
          sourceLabel: "Founder intake",
          value: "Pre-seed and seed-stage investors aligned with the mission and market.",
        },
      ],
      value: "Investors\nPilot Customers",
    });

    expect(cards).toEqual([
      {
        description: "Pre-seed and seed-stage investors aligned with the mission and market.",
        id: "open-to-0",
        label: "Investors",
        sourceLabel: "Founder intake",
      },
      {
        description: "Open to aligned introductions and collaborative conversations.",
        id: "open-to-1",
        label: "Pilot Customers",
        sourceLabel: "Founder edit",
      },
    ]);
  });
});
