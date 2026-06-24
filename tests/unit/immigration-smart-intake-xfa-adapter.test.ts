import { describe, expect, it, vi } from "vitest";
import {
  PDFArray,
  PDFDict,
  PDFDocument,
  PDFName,
  PDFRawStream,
  PDFRef,
  PDFString,
} from "pdf-lib";
import {
  generateSmartIntakePdfArtifacts,
} from "@/lib/immigration/smart-intakes/xfa-adapter";
import type {
  SmartIntakeFormTemplateVersion,
  SmartIntakeRenderArtifact,
} from "@/lib/immigration/smart-intakes/types";

const { previewRenderMock } = vi.hoisted(() => ({
  previewRenderMock: vi.fn().mockResolvedValue({
    bytes: new Uint8Array([1, 2, 3]),
    contentHash: "preview-sha",
    byteSize: 3,
  }),
}));

vi.mock("@/lib/documents/providers/puppeteer", () => ({
  createPuppeteerEngine: () => ({
    render: previewRenderMock,
  }),
}));

async function buildSyntheticXfaPdf() {
  const pdfDoc = await PDFDocument.create();
  pdfDoc.addPage();

  const templateRef = pdfDoc.context.register(pdfDoc.context.stream("<template/>"));
  const datasetsRef = pdfDoc.context.register(pdfDoc.context.stream(
    "<?xml version=\"1.0\" encoding=\"UTF-8\"?><xfa:datasets xmlns:xfa=\"http://www.xfa.org/schema/xfa-data/1.0/\"><xfa:data><Applicant/></xfa:data></xfa:datasets>",
  ));
  const xfaArray = pdfDoc.context.obj([
    PDFString.of("template"),
    templateRef,
    PDFString.of("datasets"),
    datasetsRef,
  ]);
  const acroForm = pdfDoc.context.register(pdfDoc.context.obj({ XFA: xfaArray }));
  pdfDoc.catalog.set(PDFName.of("AcroForm"), acroForm);

  return await pdfDoc.save();
}

async function buildSyntheticXfaPdfWithoutDatasets() {
  const pdfDoc = await PDFDocument.create();
  pdfDoc.addPage();

  const templateRef = pdfDoc.context.register(pdfDoc.context.stream("<template/>"));
  const xfaArray = pdfDoc.context.obj([
    PDFString.of("template"),
    templateRef,
    PDFString.of("postamble"),
    pdfDoc.context.register(pdfDoc.context.stream("<postamble/>")),
  ]);
  const acroForm = pdfDoc.context.register(pdfDoc.context.obj({ XFA: xfaArray }));
  pdfDoc.catalog.set(PDFName.of("AcroForm"), acroForm);

  return await pdfDoc.save();
}

async function readDatasetsPacket(bytes: Uint8Array) {
  const pdfDoc = await PDFDocument.load(bytes, {
    ignoreEncryption: true,
    updateMetadata: false,
  });
  const xfa = pdfDoc.catalog
    .lookup(PDFName.of("AcroForm"), PDFDict)
    .lookup(PDFName.of("XFA"), PDFArray);
  const packetObject = xfa.get(3);
  const packet = (packetObject instanceof PDFRef
    ? pdfDoc.context.lookup(packetObject)
    : packetObject) as PDFRawStream;
  return Buffer.from(packet.getContents()).toString("utf8");
}

describe("Smart Intake XFA adapter", () => {
  it("fills XFA datasets and emits a binary PDF artifact from generation writes", async () => {
    const sourcePdf = await buildSyntheticXfaPdf();
    const formVersion: SmartIntakeFormTemplateVersion = {
      id: "version-5669",
      formTemplateId: "form-5669",
      slug: "imm5669",
      title: "IMM 5669",
      officialFormCode: "IMM 5669",
      jurisdiction: "IRCC",
      description: null,
      scopeLabel: null,
      metadata: {},
      versionLabel: "2026-01",
      locale: "en",
      activationStatus: "active",
      assetStoragePath: "forms/imm5669.pdf",
      assetFileName: "IMM5669.pdf",
      assetChecksum: null,
      fieldMappingJson: {},
      formatterBindingsJson: {},
      ruleJson: {
        assetStorageBucket: "immigration-form-assets",
      },
      samplePayloadJson: {},
      bankRequirements: [],
      bankFieldMappings: [],
      xfaPaths: [],
    };

    const previewArtifact: SmartIntakeRenderArtifact = {
      formTemplateVersionId: "version-5669",
      formCode: "IMM 5669",
      title: "IMM 5669",
      outputType: "xfa_dataset_preview",
      label: "IMM 5669 XFA dataset preview",
      outputJson: {
        versionLabel: "2026-01",
        assetFileName: "IMM5669.pdf",
        assetStoragePath: "forms/imm5669.pdf",
        writeCount: 3,
        fieldWrites: [
          {
            canonicalPath: "client.full_name",
            xfaPathTemplate: "form1[0].Page1[0].FullName[0]",
            datasetPath: "$record/Applicant/FullName",
            formatter: null,
            repeatIndexStrategy: null,
            value: "Priya Sharma",
          },
          {
            canonicalPath: "client.address_history_10y",
            xfaPathTemplate: "form1[0].Page2[0].AddressHistory[0].Street[0]",
            datasetPath: "$record/Applicant/AddressHistory[0]/Street",
            formatter: null,
            repeatIndexStrategy: "canonical_index",
            value: "12 Queen St",
          },
          {
            canonicalPath: "client.address_history_10y",
            xfaPathTemplate: "form1[0].Page2[0].AddressHistory[1].Street[0]",
            datasetPath: "$record/Applicant/AddressHistory[1]/Street",
            formatter: null,
            repeatIndexStrategy: "canonical_index",
            value: "44 King St",
          },
        ],
      },
    };

    const db = {
      storage: {
        from(bucket: string) {
          expect(bucket).toBe("immigration-form-assets");
          return {
            async download(path: string) {
              expect(path).toBe("forms/imm5669.pdf");
              return {
                data: new Blob([Buffer.from(sourcePdf)], { type: "application/pdf" }),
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
    expect(artifacts[0]?.outputType).toBe("pdf");
    expect(artifacts[0]?.outputJson).toMatchObject({
      adapterProvider: "pdf-lib-xfa",
      assetBucket: "immigration-form-assets",
      assetStoragePath: "forms/imm5669.pdf",
      writeCount: 3,
      contentSha256: artifacts[0]?.contentSha256,
    });

    const datasetsPacket = await readDatasetsPacket(artifacts[0]!.bytes);
    expect(datasetsPacket).toContain("<FullName>Priya Sharma</FullName>");
    expect(datasetsPacket).toContain("<AddressHistory><Street>12 Queen St</Street></AddressHistory>");
    expect(datasetsPacket).toContain("<AddressHistory><Street>44 King St</Street></AddressHistory>");

    expect(artifacts[1]).toMatchObject({
      outputType: "preview_page_image",
      fileName: "imm5669-preview-page-1.png",
    });
  });

  it("creates a datasets packet when the source XFA package does not include one yet", async () => {
    const sourcePdf = await buildSyntheticXfaPdfWithoutDatasets();
    const formVersion: SmartIntakeFormTemplateVersion = {
      id: "version-5406",
      formTemplateId: "form-5406",
      slug: "imm5406",
      title: "IMM 5406",
      officialFormCode: "IMM 5406",
      jurisdiction: "IRCC",
      description: null,
      scopeLabel: null,
      metadata: {},
      versionLabel: "2026-05",
      locale: "en",
      activationStatus: "active",
      assetStoragePath: "forms/imm5406.pdf",
      assetFileName: "IMM5406.pdf",
      assetChecksum: null,
      fieldMappingJson: {},
      formatterBindingsJson: {},
      ruleJson: {
        assetStorageBucket: "immigration-form-assets",
      },
      samplePayloadJson: {},
      bankRequirements: [],
      bankFieldMappings: [],
      xfaPaths: [],
    };

    const previewArtifact: SmartIntakeRenderArtifact = {
      formTemplateVersionId: "version-5406",
      formCode: "IMM 5406",
      title: "IMM 5406",
      outputType: "xfa_dataset_preview",
      label: "IMM 5406 XFA dataset preview",
      outputJson: {
        fieldWrites: [
          {
            canonicalPath: "client.family_name",
            xfaPathTemplate: "IMM_5406.page1.SectionA.SectionAinfo.Applicant.PaddedEntry.PersonalData[0].Row.FamilyName",
            datasetPath: "$record/IMM_5406/page1/SectionA/SectionAinfo/Applicant/PaddedEntry/PersonalData[0]/Row/FamilyName",
            formatter: null,
            repeatIndexStrategy: null,
            value: "Sharma",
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
                data: new Blob([Buffer.from(sourcePdf)], { type: "application/pdf" }),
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

    const datasetsPacket = await readDatasetsPacket(artifacts[0]!.bytes);
    expect(datasetsPacket).toContain("<FamilyName>Sharma</FamilyName>");
  });
});
