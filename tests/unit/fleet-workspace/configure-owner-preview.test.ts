import { describe, expect, it } from "vitest";
import { buildFleetConfigureOwnerPortalPreview } from "@/lib/hospitality/fleet-workspace/configure-owner-preview";
import { normalizeFleetConfigureDraft } from "@/lib/hospitality/fleet-workspace/configure-lifecycle";
import { buildLoadedHospitalityTemplate } from "@/lib/hospitality/repositories/template-repository";
import { buildFleetSurfacePolicy, buildFleetWorkspaceSeed } from "./fixtures";

describe("fleet configure owner portal preview", () => {
  it("prefers the fleet portal template while preserving live lifecycle document state", () => {
    const fleetTemplate = buildLoadedHospitalityTemplate({
      templateSlug: "owner",
      templateRef: "hospitality-owner-v1",
    });

    expect(fleetTemplate).toBeTruthy();

    const seed = buildFleetWorkspaceSeed();
    const previewEngagement = seed.engagements[0];
    const livePortalState = previewEngagement?.portalState as Record<string, unknown> | null;

    expect(livePortalState).toBeTruthy();

    const seededTemplate = {
      ...fleetTemplate!,
      branding: {
        logoUrl: null,
        customerLogoUrl: null,
        colors: {
          accent: "#123456",
          surface: "#ffffff",
          background: "#f5f4ef",
          text: "#17171b",
        },
        fonts: {
          heading: "canela" as const,
          body: "dm-sans" as const,
        },
        radius: "normal" as const,
        density: "normal" as const,
      },
      draft: {
        ...fleetTemplate!.draft,
        stages: fleetTemplate!.draft.stages.map((stage) => (
          stage.slug === "inquiry"
            ? { ...stage, label: "Template-owned inquiry" }
            : stage
        )),
      },
    };

    const stalePortalState = {
      ...livePortalState!,
      hospitalityTemplate: {
        ...((livePortalState?.hospitalityTemplate as Record<string, unknown> | undefined) ?? {}),
        branding: {
          colors: {
            accent: "#ff0066",
          },
        },
      },
      hospitalityLifecycle: {
        ...((livePortalState?.hospitalityLifecycle as Record<string, unknown> | undefined) ?? {}),
        recordState: {
          documentGroups: [
            {
              id: "group-inquiry-library",
              label: "Inquiry library",
              stageLabel: "Inquiry",
              documentIds: ["doc-1", "doc-2"],
            },
          ],
        },
      },
    };

    const previewSeed = buildFleetWorkspaceSeed({
      portalTemplate: seededTemplate,
      engagements: [
        {
          ...previewEngagement!,
          portalState: stalePortalState,
        },
        ...seed.engagements.slice(1),
      ],
    });

    const draft = normalizeFleetConfigureDraft({
      seed: previewSeed,
      policy: buildFleetSurfacePolicy(),
    });

    const selectedStageKey = draft.stageOrder[0] ?? "inquiry";
    const preview = buildFleetConfigureOwnerPortalPreview({
      seed: previewSeed,
      draft,
      selectedStageKey,
    });

    expect(preview).toBeTruthy();
    expect(preview?.branding?.colors.accent).toBe("#123456");
    expect(
      ((preview?.hospitalityLifecycle as Record<string, unknown> | null)?.recordState as Record<string, unknown> | undefined)
        ?.documentGroups,
    ).toEqual([
      {
        id: "group-inquiry-library",
        label: "Inquiry library",
        stageLabel: "Inquiry",
        documentIds: ["doc-1", "doc-2"],
      },
    ]);
    expect(
      ((preview?.hospitalityLifecycle as Record<string, unknown> | null)?.packet as Record<string, unknown> | undefined)
        ?.schema,
    ).toBe("hospitality_controller_packet_v1");
  });
});
