import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { FloatingPortalAssistant } from "@/components/portal/FloatingPortalAssistant";

describe("floating portal assistant", () => {
  it("renders a compact closed trigger for the live hospitality portal", () => {
    const html = renderToStaticMarkup(
      createElement(FloatingPortalAssistant, {
        slug: "qualification-smoke-2026-04-25t21-33-56",
        token: "share-token",
        currentStage: "recommendation",
        roomName: "Smoke Test Owner",
        brandName: "The Hospitality Brand",
      }),
    );

    expect(html).toContain("Ask HB");
    expect(html).toContain("Questions about Smoke Test Owner");
    expect(html).not.toContain("Open document workspace");
    expect(html).not.toContain("Select document");
  });
});
