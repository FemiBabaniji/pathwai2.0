import fs from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type {
  SmartIntakeFormTemplateVersion,
  SmartIntakeRenderArtifact,
} from "@/lib/immigration/smart-intakes/types";

const { spawnSyncMock, previewRenderMock } = vi.hoisted(() => ({
  spawnSyncMock: vi.fn(),
  previewRenderMock: vi.fn().mockResolvedValue({
    bytes: new Uint8Array([9, 9, 9]),
    contentHash: "preview-sha",
    byteSize: 3,
  }),
}));

vi.mock("node:child_process", () => ({
  spawnSync: spawnSyncMock,
}));

vi.mock("@/lib/documents/providers/puppeteer", () => ({
  createPuppeteerEngine: () => ({
    render: previewRenderMock,
  }),
}));

describe("Smart Intake XFA adapter python fallback", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    spawnSyncMock.mockImplementation((command: string, args: string[]) => {
      if (args[0] === "-c") {
        return {
          status: 0,
          stdout: "ok\n",
          stderr: "",
          error: undefined,
        };
      }

      const outputIndex = args.indexOf("--output");
      if (outputIndex >= 0) {
        fs.writeFileSync(args[outputIndex + 1]!, Buffer.from("filled-bytes"));
        return {
          status: 0,
          stdout: "",
          stderr: "",
          error: undefined,
        };
      }

      return {
        status: 1,
        stdout: "",
        stderr: `unexpected python invocation: ${command} ${args.join(" ")}`,
        error: undefined,
      };
    });
  });

  it("uses the configured python adapter when the form version prefers it", async () => {
    const { generateSmartIntakePdfArtifacts } = await import("@/lib/immigration/smart-intakes/xfa-adapter");

    const formVersion: SmartIntakeFormTemplateVersion = {
      id: "version-5562",
      formTemplateId: "form-5562",
      slug: "imm5562",
      title: "IMM 5562",
      officialFormCode: "IMM 5562",
      jurisdiction: "IRCC",
      description: null,
      scopeLabel: null,
      metadata: {},
      versionLabel: "2024-07-01",
      locale: "en",
      activationStatus: "active",
      assetStoragePath: "forms/imm5562.pdf",
      assetFileName: "imm5562e.pdf",
      assetChecksum: null,
      fieldMappingJson: {},
      formatterBindingsJson: {},
      ruleJson: {
        assetStorageBucket: "immigration-form-assets",
        preferredPdfAdapter: "python-pikepdf-xfa",
      },
      samplePayloadJson: {},
      bankRequirements: [],
      bankFieldMappings: [],
      xfaPaths: [],
    };

    const previewArtifact: SmartIntakeRenderArtifact = {
      formTemplateVersionId: "version-5562",
      formCode: "IMM 5562",
      title: "IMM 5562",
      outputType: "xfa_dataset_preview",
      label: "IMM 5562 XFA dataset preview",
      outputJson: {
        fieldWrites: [
          {
            canonicalPath: "client.family_name",
            xfaPathTemplate: "IMM_5562.Page1.Name.Item1.FamilyName",
            datasetPath: "$record/IMM_5562/Page1/Name/Item1/FamilyName",
            formatter: null,
            repeatIndexStrategy: null,
            value: "Singh",
          },
        ],
      },
    };

    const db = {
      storage: {
        from() {
          return {
            async download() {
              return {
                data: new Blob([Buffer.from("source-pdf")], { type: "application/pdf" }),
                error: null,
              };
            },
          };
        },
      },
    };

    const artifacts = await generateSmartIntakePdfArtifacts({
      db: db as never,
      formVersions: [formVersion],
      renderArtifacts: [previewArtifact],
    });

    expect(artifacts).toHaveLength(2);
    expect(Buffer.from(artifacts[0]!.bytes).toString("utf8")).toBe("filled-bytes");
    expect(artifacts[0]!.outputJson).toMatchObject({
      adapterProvider: "python-pikepdf-xfa",
      writeCount: 1,
    });
    expect(artifacts[1]).toMatchObject({
      outputType: "pdf_preview",
      fileName: "imm5562e-preview.pdf",
      contentSha256: "preview-sha",
    });
    expect(spawnSyncMock).toHaveBeenCalled();
  });
});
