import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/hooks/useBreakpoint", () => ({
  useBreakpoint: () => "lg",
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    refresh: vi.fn(),
  }),
}));

import { FleetConfigureLifecycle } from "@/components/dashboard/fleet-workspace/FleetConfigureLifecycle";
import { buildFleetControllerGate } from "@/lib/hospitality/fleet-workspace/controller-guards";
import {
  buildFleetAuditEvent,
  buildFleetConfigureLifecycleSeed,
  buildFleetSurfacePolicy,
} from "./fixtures";

describe("fleet configure lifecycle rendering", () => {
  it("renders the dedicated configure lifecycle shell with stage controls and settings entrypoint", () => {
    const html = renderToStaticMarkup(
      createElement(FleetConfigureLifecycle, {
        initialSeed: buildFleetConfigureLifecycleSeed({
          initialPolicy: buildFleetSurfacePolicy({
            stageLabels: {
              inquiry: "Warm intake",
            },
          }),
          audit: [
            buildFleetAuditEvent({
              diffs: [
                {
                  ownershipKey: "field.fleet.stage_labels",
                  before: null,
                  after: {
                    inquiry: "Warm intake",
                  },
                  clear: false,
                },
              ],
            }),
          ],
        }),
      }),
    );

    expect(html).toContain("Owners fleet");
    expect(html).toContain("Configure mode");
    expect(html).toContain("Warm intake");
    expect(html).toContain("Open portal editing view");
    expect(html).toContain("View client preview");
    expect(html).toContain("Settings");
    expect(html).toContain("Document library at this stage");
    expect(html).toContain("What must be complete to move forward");
    expect(html).toContain("Only required checks can block progression.");
    expect(html).toContain("Add gate");
    expect(html).toContain("Controller status");
    expect(html).not.toContain("Fleet policy settings");
  });

  it("does not render the outer preview inspector when the data engine owns inspection", () => {
    const html = renderToStaticMarkup(
      createElement(FleetConfigureLifecycle, {
        initialSeed: buildFleetConfigureLifecycleSeed(),
        initialWorkspaceMode: "preview",
        initialPreviewCanvasMode: "engine",
      }),
    );

    expect(html).toContain("Data engine");
    expect(html).toContain("Data engine view");
    expect(html).not.toContain("Preview inspector");
    expect(html).not.toContain("Adjust this workspace");
  });

  it("renders a blocking controller gate from the live preview runtime", () => {
    const html = renderToStaticMarkup(
      createElement(FleetConfigureLifecycle, {
        initialSeed: buildFleetConfigureLifecycleSeed({
          initialPolicy: buildFleetSurfacePolicy({
            gateRequirements: {
              inquiry: {
                gates: [buildFleetControllerGate("photos_uploaded")],
              },
            },
          }),
        }),
      }),
    );

    expect(html).toContain("Property photos");
    expect(html).toContain("Blocking");
  });

  it("renders a passing controller gate when the live preview packet contains the required evidence", () => {
    const seed = buildFleetConfigureLifecycleSeed({
      initialPolicy: buildFleetSurfacePolicy({
        gateRequirements: {
          inquiry: {
            gates: [buildFleetControllerGate("photos_uploaded")],
          },
        },
      }),
    });
    const inquiryEngagement = seed.workspace.engagements[0];
    inquiryEngagement.portalState = {
      ...(inquiryEngagement.portalState ?? {}),
      hospitalityLifecycle: {
        ...((inquiryEngagement.portalState as Record<string, unknown> | null)?.hospitalityLifecycle as Record<string, unknown> ?? {}),
        portalPackages: [
          {
            id: "pkg-inquiry",
            label: "Inquiry library",
            stageLabel: "Inquiry",
            purpose: "Inquiry package",
            documents: [
              {
                id: "file:photo-1",
                title: "living-room-photo.jpg",
                sourceKind: "file",
                formatLabel: "JPG",
                statusLabel: "Attached",
                summary: "Property photo",
                updatedLabel: "Apr 29, 2026",
                sourceLabel: "Deliverables",
                previewUrl: "https://example.com/photo.jpg",
                thumbnailUrl: "https://example.com/photo-thumb.jpg",
              },
            ],
          },
        ],
      },
    };

    const html = renderToStaticMarkup(
      createElement(FleetConfigureLifecycle, {
        initialSeed: seed,
      }),
    );

    expect(html).toContain("Property photos");
    expect(html).toContain("Passing");
    expect(html).toContain("1 image asset are already attached to this stage package.");
  });
});
