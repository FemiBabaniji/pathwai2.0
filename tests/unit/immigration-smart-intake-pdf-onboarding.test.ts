import { describe, expect, it } from "vitest";
import { PDFDocument, PDFName, PDFString } from "pdf-lib";
import {
  buildOfficialImmigrationFormPackageScaffold,
  inspectPdfFormAssetBytes,
  renderOfficialImmigrationFormPackageScaffold,
} from "@/lib/immigration/smart-intakes/pdf-onboarding";

async function buildSyntheticTemplatePdf() {
  const pdfDoc = await PDFDocument.create();
  pdfDoc.addPage();

  const templateXml = [
    "<?xml version=\"1.0\" encoding=\"UTF-8\"?>",
    "<template xmlns=\"http://www.xfa.org/schema/xfa-template/3.3/\">",
    "  <subform name=\"IMM_5562\">",
    "    <subform name=\"Page1\">",
    "      <field name=\"FamilyName\">",
    "        <ui><textEdit/></ui>",
    "        <bind ref=\"$record/Applicant/FamilyName\"/>",
    "      </field>",
    "      <subform name=\"TravelHistory\">",
    "        <occur min=\"0\" max=\"-1\"/>",
    "        <field name=\"Destination\">",
    "          <ui><textEdit/></ui>",
    "          <bind ref=\"$record/Applicant/TravelHistory[*]/Destination\"/>",
    "        </field>",
    "      </subform>",
    "      <field name=\"SignedDate\">",
    "        <ui><dateTimeEdit/></ui>",
    "        <bind ref=\"$record/Applicant/SignedDate\"/>",
    "        <validate nullTest=\"error\"/>",
    "      </field>",
    "      <field name=\"Consent\">",
    "        <ui><checkButton/></ui>",
    "        <bind ref=\"$record/Applicant/Consent\"/>",
    "      </field>",
    "    </subform>",
    "  </subform>",
    "</template>",
  ].join("");
  const datasetsXml = [
    "<?xml version=\"1.0\" encoding=\"UTF-8\"?>",
    "<xfa:datasets xmlns:xfa=\"http://www.xfa.org/schema/xfa-data/1.0/\">",
    "  <xfa:data>",
    "    <Applicant>",
    "      <FamilyName/>",
    "    </Applicant>",
    "  </xfa:data>",
    "</xfa:datasets>",
  ].join("");

  const templateRef = pdfDoc.context.register(pdfDoc.context.stream(templateXml));
  const datasetsRef = pdfDoc.context.register(pdfDoc.context.stream(datasetsXml));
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

describe("smart-intake PDF onboarding", () => {
  it("extracts XFA field catalog data and scaffolds a package from a PDF asset", async () => {
    const sourcePdf = await buildSyntheticTemplatePdf();
    const inspection = await inspectPdfFormAssetBytes(sourcePdf);

    expect(inspection.formTechnology).toBe("xfa");
    expect(inspection.templatePacketFound).toBe(true);
    expect(inspection.datasetsPacketFound).toBe(true);
    expect(inspection.hasBarcodeSignal).toBe(false);
    expect(inspection.xfaPaths).toEqual(expect.arrayContaining([
      expect.objectContaining({
        xfaPathTemplate: "IMM_5562.Page1.FamilyName",
        xfaDatasetPath: "$record/Applicant/FamilyName",
        fieldType: "text",
        repeatMode: "single",
      }),
      expect.objectContaining({
        xfaPathTemplate: "IMM_5562.Page1.TravelHistory[*].Destination",
        xfaDatasetPath: "$record/Applicant/TravelHistory[*]/Destination",
        fieldType: "text",
        repeatMode: "repeat_group",
      }),
      expect.objectContaining({
        xfaPathTemplate: "IMM_5562.Page1.SignedDate",
        xfaDatasetPath: "$record/Applicant/SignedDate",
        fieldType: "date",
        isRequired: true,
      }),
      expect.objectContaining({
        xfaPathTemplate: "IMM_5562.Page1.Consent",
        xfaDatasetPath: "$record/Applicant/Consent",
        fieldType: "checkbox",
      }),
    ]));

    const scaffold = await buildOfficialImmigrationFormPackageScaffold({
      officialFormCode: "IMM 5562",
      versionLabel: "ircc-2026-05-08-xfa",
      effectiveDate: "2026-05-08",
      sourceUrl: "https://example.com/imm5562e.pdf",
      assetFileName: "imm5562e.pdf",
      assetStoragePath: "storage://immigration-form-assets/ircc/imm5562/2026-05-08/imm5562e.pdf",
      answerScopeStrategy: "matter_family",
      inspection,
    });

    expect(scaffold.slug).toBe("imm5562");
    expect(scaffold.generationCapabilities.workflowKind).toBe("xfa_dataset_pdf");
    expect(scaffold.requirements.length).toBeGreaterThan(0);
    expect(scaffold.requirements[0]?.metadata).toMatchObject({
      source: "official_package_scaffold",
      mappingStatus: "placeholder",
    });
    expect(scaffold.xfaPaths).toEqual(inspection.xfaPaths);

    const rendered = renderOfficialImmigrationFormPackageScaffold(scaffold);
    expect(rendered).toContain("IMM5562_OFFICIAL_PACKAGE");
    expect(rendered).toContain("\"workflowKind\": \"xfa_dataset_pdf\"");
  });
});
