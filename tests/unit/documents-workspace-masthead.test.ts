import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { DocumentsWorkspaceMasthead } from "@/components/accelerator/portfolio/widgets/documents/primitives/DocumentsWorkspaceMasthead";

describe("documents workspace masthead", () => {
  it("renders a back-to-portal action when the workspace can close", () => {
    const html = renderToStaticMarkup(createElement(DocumentsWorkspaceMasthead, {
      backLabel: "Back to portal",
      onBack: vi.fn(),
    }));

    expect(html).toContain("Back to portal");
    expect(html).toContain("Document Workspace");
  });
});
