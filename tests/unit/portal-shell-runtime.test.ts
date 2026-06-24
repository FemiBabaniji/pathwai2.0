import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PortalShell } from "@/components/portal-shell/PortalShell";
import { BFNPortfolioHeader } from "@/components/accelerator/shell/BFNPortfolioHeader";
import {
  buildBfnPortfolioPacket,
  buildBfnPortfolioWidgetInstances,
} from "@/lib/packets/bfn-portfolio";
import type { WidgetInstance } from "@/lib/packets/types";
import { resolveWidgetProps } from "@/lib/widgets/resolve-widget-props";
import {
  buildBfnSamplePortalDataPack,
  buildBfnSamplePortalPresentation,
  buildBfnSamplePortalTemplate,
} from "@/lib/accelerator/demo/bfn-sample-portal";

describe("portal shell runtime", () => {
  it("builds a BFN packet and widget list that render through the generic shell", () => {
    const template = buildBfnSamplePortalTemplate();
    const dataPack = buildBfnSamplePortalDataPack();
    const presentation = buildBfnSamplePortalPresentation(template, dataPack);
    const packet = buildBfnPortfolioPacket({
      packetId: "packet-1",
      engagementId: "eng-1",
      template,
      dataPack,
      presentation,
    });
    const widgets = buildBfnPortfolioWidgetInstances(packet.id);

    const html = renderToStaticMarkup(
      createElement(PortalShell, {
        packet,
        widgets,
        viewer: { role: "client" },
        context: {
          headingFont: template.draft.theme.headingFont,
        },
        variant: "bfn_founder_portfolio",
        header: createElement(BFNPortfolioHeader, {
          initials: "NC",
        }),
      }),
    );

    expect(widgets).toHaveLength(9);
    expect(packet.schemaVersion).toBe("founder_portfolio.v1");
    expect(html).toContain("Naomi Clarke");
    expect(html).toContain("Sora Health");
    expect(html).toContain("Founder identity");
    expect(html).toContain("Latest activity");
    expect(html).toContain("Contact");
    expect(html).toContain("Intro video");
  });

  it("resolves widget props from packet-visible fields and blocks internal-only bindings for clients", () => {
    const template = buildBfnSamplePortalTemplate();
    const dataPack = buildBfnSamplePortalDataPack();
    const presentation = buildBfnSamplePortalPresentation(template, dataPack);
    const packet = buildBfnPortfolioPacket({
      packetId: "packet-2",
      engagementId: "eng-2",
      template,
      dataPack,
      presentation,
    });
    const widgets = buildBfnPortfolioWidgetInstances(packet.id);
    const founderIdentity = widgets.find((widget) => widget.widgetType === "founder_identity");

    expect(founderIdentity).toBeTruthy();

    const founderProps = resolveWidgetProps({
      widget: founderIdentity!,
      packet,
      viewer: { role: "client" },
      context: {
        headingFont: template.draft.theme.headingFont,
      },
    }) as { founder?: { name?: string } } | null;

    expect(founderProps?.founder?.name).toBe("Naomi Clarke");

    const blockedWidget: WidgetInstance = {
      id: "blocked-1",
      packetId: packet.id,
      widgetType: "metric_strip",
      shellRegion: "metrics",
      orderIndex: 99,
      binding: {
        mode: "direct",
        paths: ["internal.acceleratorDataPack"],
      },
      visibility: "client_visible",
      editable: false,
    };

    const blockedProps = resolveWidgetProps({
      widget: blockedWidget,
      packet,
      viewer: { role: "client" },
    });

    expect(blockedProps).toBeNull();
  });
});
