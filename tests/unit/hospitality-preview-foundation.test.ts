import { describe, expect, it } from "vitest";
import { buildHospitalityDraftPreviewState } from "@/lib/hospitality/preview/build-draft-preview";
import { buildHospitalityEditorPreviewLinks } from "@/lib/hospitality/preview/build-editor-links";
import { buildHospitalityTemplateDraftFromTemplate, getHospitalityTemplate } from "@/lib/hospitality/templates";
import { buildSidebarSectionsData } from "@/components/dashboard/sidebar/SidebarSectionView";

describe("hospitality preview foundation", () => {
  it("builds realistic draft preview state without placeholder tokens", () => {
    const template = getHospitalityTemplate("owner");
    if (!template) {
      throw new Error("Owner template not found");
    }

    const previewState = buildHospitalityDraftPreviewState({
      template: {
        slug: template.slug,
        ref: template.slug,
        name: template.name,
        section: template.section,
        summary: template.summary,
        fleetId: null,
        version: 1,
        draft: buildHospitalityTemplateDraftFromTemplate(template),
        branding: null,
      },
    });

    const serialized = JSON.stringify(previewState);
    expect(serialized).toContain("120 Ossington Ave");
    expect(serialized).toContain("Femi Babaniji");
    expect(serialized).not.toContain("[property address]");
    expect(serialized).not.toContain("[customer name]");
  });

  it("builds live portal, share, and control-room links for the editor", () => {
    expect(buildHospitalityEditorPreviewLinks({
      engagementId: "eng-123",
      portalSlug: "femi-babaniji-mixed-asset",
      shareToken: "share-456",
    })).toEqual({
      portalUrl: "/portal/femi-babaniji-mixed-asset",
      shareUrl: "/portal/femi-babaniji-mixed-asset?token=share-456",
      controlRoomUrl: "/dashboard/portal-preview/eng-123?view=live&controls=1",
      portalPreviewUrl: "/dashboard/portal-preview/eng-123?view=live",
      portalEditorUrl: "/dashboard/portal-preview/eng-123",
    });
  });

  it("does not fabricate sidebar content when synthetic preview fallback is disabled", () => {
    const sections = buildSidebarSectionsData(
      {
        workspaceName: "The Hospitality Brand",
        workspaceSubtitle: "Ownership",
        logoMode: "initials",
        logoText: "HB",
        clientName: "Femi Babaniji",
        clientInitials: "FB",
        contactName: "Femi Babaniji",
        contactRole: "Owner",
        roomName: "120 Ossington Ave",
        ownerName: "HB team",
        ownerRole: "Ownership",
        serviceLabel: "Owner acquisition",
        updatedLabel: "Today",
        latestChanges: [],
        evidenceLabels: [],
        contractValueLabel: "Commercial approval",
        previewState: "draft",
        shareable: false,
      },
      {
        id: "discovery",
        label: "Inquiry",
        greeting: "Review",
        stageLabel: "Inquiry",
        owner: "HB team",
        ownerRole: "Ownership",
        ownerNote: "",
        subtitle: "Review in progress",
        bannerClass: "default",
        accent: "neutral",
        primaryAction: "Upload supporting files",
        secondaryAction: "Review inquiry",
        tasks: [],
        actions: [],
        widgets: [],
        automations: [],
        customized: false,
      },
      [],
      [],
      { useSyntheticFallback: false },
    );

    expect(sections.Messages.items).toEqual([]);
    expect(sections.Files.items).toEqual([]);
    expect(sections.Forms.items).toEqual([]);
    expect(sections.Contracts.items).toEqual([]);
    expect(sections.Billing.items).toEqual([]);
  });
});
