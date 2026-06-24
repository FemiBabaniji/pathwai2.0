// @vitest-environment jsdom

import { createElement } from "react";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, it } from "vitest";
import CampaignAttachedQuestionnairePanel from "@/components/dashboard/accelerator/campaigns/CampaignAttachedQuestionnairePanel";

function normalizeText(value: string | null | undefined) {
  return (value ?? "").replace(/\s+/g, " ").trim();
}

function findButtonByText(container: HTMLElement, text: string) {
  return Array.from(container.querySelectorAll("button"))
    .find((button) => normalizeText(button.textContent).includes(text)) as HTMLButtonElement | undefined;
}

describe("CampaignAttachedQuestionnairePanel", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("previews question, document, and request blocks from one attached questionnaire", async () => {
    (globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    const questionnaire = {
      id: "questionnaire-1",
      title: "Founder support check-in",
      description: "Capture both structured updates and support needs.",
      portalOnly: true,
      questions: [{
        id: "momentum",
        label: "What changed this week?",
        helpText: "Short answer",
        type: "text" as const,
        required: true,
        options: [],
        saveTarget: {
          kind: "custom_questionnaire_field" as const,
          fieldKey: "momentum",
        },
      }],
      sections: [{
        id: "section-1",
        title: "Weekly pulse",
        description: null,
        blocks: [
          {
            id: "momentum",
            kind: "question" as const,
            field: {
              id: "momentum",
              label: "What changed this week?",
              helpText: "Short answer",
              type: "text" as const,
              required: true,
              options: [],
              saveTarget: {
                kind: "custom_questionnaire_field" as const,
                fieldKey: "momentum",
              },
            },
          },
          {
            id: "deck_upload",
            kind: "upload" as const,
            label: "Upload your deck",
            helpText: "PDF or images are fine.",
            required: false,
            acceptedFileTypes: [".pdf", ".png"],
            maxFiles: 2,
          },
          {
            id: "support_request",
            kind: "request" as const,
            title: "Need help",
            description: "Ask for operator support right from this questionnaire.",
            requestPurpose: "founder_help_request" as const,
            required: true,
            fields: [{
              id: "detail",
              label: "What do you need?",
              helpText: null,
              type: "text" as const,
              required: true,
              options: [],
              validation: null,
            }],
          },
        ],
      }],
    };

    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(createElement(CampaignAttachedQuestionnairePanel, {
        automationPresetLabel: "Weekly pulse",
        questionnaire,
        templateSlug: "founder-support-check-in",
        templateTitle: "Founder support check-in",
      }));
    });

    expect(container.textContent).toContain("3 blocks");

    const previewButton = findButtonByText(container, "Preview questionnaire");
    expect(previewButton).toBeDefined();

    await act(async () => {
      previewButton?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });

    expect(container.textContent).toContain("Document upload");
    expect(container.textContent).toContain("Upload your deck");
    expect(container.textContent).toContain("Linked help request");
    expect(container.textContent).toContain("Need help");

    await act(async () => {
      root.unmount();
    });
  });
});
