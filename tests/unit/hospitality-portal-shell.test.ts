import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/font/google", () => ({
  Inter: () => ({ className: "inter" }),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn() }),
}));

import { RevenueRoomClientPortal } from "@/components/dashboard/RevenueRoomClientPortal";
import type { RevenueRoomClientPortalProps } from "@/components/dashboard/RevenueRoomClientPortal.types";
import { buildHospitalityDraftPreviewState } from "@/lib/hospitality/preview/build-draft-preview";
import {
  buildHospitalityTemplateDraftFromTemplate,
  getHospitalityTemplate,
  type HospitalityTemplateDraft,
} from "@/lib/hospitality/templates";

function buildLoadedOwnerTemplate() {
  const template = getHospitalityTemplate("owner");
  if (!template) {
    throw new Error("Owner template not found");
  }

  const draft: HospitalityTemplateDraft = buildHospitalityTemplateDraftFromTemplate(template);

  return {
    slug: template.slug,
    ref: template.slug,
    name: template.name,
    section: template.section,
    summary: template.summary,
    fleetId: null,
    version: 1,
    draft,
    branding: null,
  };
}

describe("hospitality portal shell", () => {
  it("does not render the legacy builder chrome for hospitality template previews", () => {
    const initialPortalState = buildHospitalityDraftPreviewState({
      template: buildLoadedOwnerTemplate(),
    });

    const portalProps: RevenueRoomClientPortalProps = {
      workspaceName: "The Hospitality Brand",
      clientName: "Femi Babaniji",
      clientInitials: "FB",
      clientLogoUrl: null,
      contactName: "Femi Babaniji",
      contactRole: "Owner",
      roomName: "120 Ossington Ave",
      ownerName: "HB team",
      ownerRole: "Ownership",
      serviceLabel: "Owner acquisition",
      updatedLabel: "Today",
      latestChanges: [],
      evidenceLabels: [],
      initialStage: "discovery",
      previewState: "draft",
      contractValueLabel: "Commercial approval",
      shareable: false,
      enableBuilder: true,
      templateOnly: true,
      initialEditMode: true,
      embeddedTemplatePreview: true,
      preferHospitalityBlockRenderer: true,
      initialPortalState,
    };

    const html = renderToStaticMarkup(createElement(RevenueRoomClientPortal, portalProps));

    expect(html).toContain("Welcome, Femi Babaniji");
    expect(html).toContain("Current stage");
    expect(html).not.toContain("Widget registry");
    expect(html).not.toContain("Template mode active");
    expect(html).not.toContain("Add widget after hero");
    expect(html).not.toContain(">Controls<");
    expect(html).not.toContain(">Preview<");
    expect(html).not.toContain(">Invite<");
  });
});
