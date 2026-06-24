import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createTextBundleFile } from "@/lib/documents/binary";

const {
  anthropicConstructorMock,
  deleteMock,
  downloadMock,
  messagesCreateMock,
  retrieveMetadataMock,
  uploadMock,
} = vi.hoisted(() => {
  const uploadMock = vi.fn();
  const messagesCreateMock = vi.fn();
  const retrieveMetadataMock = vi.fn();
  const downloadMock = vi.fn();
  const deleteMock = vi.fn();
  const anthropicConstructorMock = vi.fn(() => ({
    beta: {
      files: {
        delete: deleteMock,
        download: downloadMock,
        retrieveMetadata: retrieveMetadataMock,
        upload: uploadMock,
      },
      messages: {
        create: messagesCreateMock,
      },
    },
  }));
  return {
    anthropicConstructorMock,
    deleteMock,
    downloadMock,
    messagesCreateMock,
    retrieveMetadataMock,
    uploadMock,
  };
});

vi.mock("@anthropic-ai/sdk", () => ({
  default: anthropicConstructorMock,
}));

describe("Claude document provider", () => {
  const originalApiKey = process.env.ANTHROPIC_API_KEY;

  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    process.env.ANTHROPIC_API_KEY = "sk-ant-test";
    uploadMock.mockResolvedValue({ id: "file_bundle" });
    messagesCreateMock.mockResolvedValue({
      content: [{ type: "bash_code_execution_tool_result", content: [{ file_id: "file_pdf" }] }],
    });
    retrieveMetadataMock.mockResolvedValue({
      downloadable: true,
      filename: "export.pdf",
      mime_type: "application/pdf",
    });
    downloadMock.mockResolvedValue(new Response(new Uint8Array([37, 80, 68, 70])));
    deleteMock.mockResolvedValue({});
  });

  afterEach(() => {
    process.env.ANTHROPIC_API_KEY = originalApiKey;
  });

  it("uses code execution without sending an empty container object", async () => {
    const { createClaudeDocumentEngine } = await import("@/lib/documents/providers/claude");
    const engine = createClaudeDocumentEngine();

    await engine.bundle?.({
      files: [createTextBundleFile({ path: "prompt.md", text: "Create a one-page PDF." })],
    }, {
      provider: "claude",
      subject: { kind: "accelerator_results_export", id: "tenant-1" },
      templateId: "accelerator-founder-one-pager",
      templateVersion: "v1",
      tenantId: "tenant-1",
    });

    expect(messagesCreateMock).toHaveBeenCalledOnce();
    const messageRequest = messagesCreateMock.mock.calls[0]?.[0] as Record<string, unknown>;
    expect(messageRequest).not.toHaveProperty("container");
    expect(messageRequest).not.toHaveProperty("tool_choice");
    expect(messageRequest.betas).toEqual([
      "code-execution-2025-08-25",
      "files-api-2025-04-14",
    ]);
    expect(messageRequest.tools).toEqual([{
      type: "code_execution_20250825",
      name: "code_execution",
    }]);
    expect(messageRequest.max_tokens).toBe(8192);
    expect(JSON.stringify(messageRequest.messages)).toContain("python bundle/generate_flyer.py");
    expect(JSON.stringify(messageRequest.messages)).toContain("You must use the code_execution tool");
    expect(JSON.stringify(messageRequest.messages)).toContain("Return export.pdf as the only downloadable artifact");
  });

  it("reports Claude response details when no downloadable files are returned", async () => {
    messagesCreateMock.mockResolvedValueOnce({
      content: [{ type: "text", text: "I prepared the flyer." }],
    });
    const { createClaudeDocumentEngine } = await import("@/lib/documents/providers/claude");
    const engine = createClaudeDocumentEngine();

    await expect(engine.bundle?.({
      files: [
        createTextBundleFile({
          path: "manifest.json",
          text: JSON.stringify({
            members: [{ folder: "members/01-sora-health", portalId: "portal-sora" }],
          }),
        }),
        createTextBundleFile({
          path: "canon-bank.json",
          text: JSON.stringify({
            members: [{
              founderName: "Naomi Clarke",
              portalId: "portal-sora",
              startupName: "Sora Health",
              summary: "Sora Health helps care teams coordinate patient follow-up.",
            }],
          }),
        }),
        createTextBundleFile({
          path: "members/01-sora-health/data-pack.json",
          text: JSON.stringify({
            founder: { name: "Naomi Clarke" },
            startup: {
              industries: ["Health Tech"],
              name: "Sora Health",
              oneLiner: "Clinical workflow tools for care teams.",
            },
          }),
        }),
      ],
    }, {
      provider: "claude",
      subject: { kind: "accelerator_results_export", id: "tenant-1" },
      templateId: "accelerator-founder-one-pager",
      templateVersion: "v1",
      tenantId: "tenant-1",
    })).rejects.toThrow("Response summary: text: I prepared the flyer.");

    expect(downloadMock).not.toHaveBeenCalled();
  });
});
