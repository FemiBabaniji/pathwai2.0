import { describe, expect, it } from "vitest";
import { buildSmartIntakeRenderPreview } from "@/lib/immigration/smart-intakes/render";

describe("buildSmartIntakeRenderPreview", () => {
  it("builds XFA dataset previews and structured warnings from bank field mappings", () => {
    const result = buildSmartIntakeRenderPreview({
      profile: {
        client: {
          full_name: "Priya Sharma",
          dob: "1991-06-14T00:00:00.000Z",
        },
      },
      formVersions: [
        {
          id: "version-1",
          formTemplateId: "form-1",
          slug: "imm0008",
          title: "IMM 0008",
          officialFormCode: "IMM 0008",
          versionLabel: "2026-01",
          locale: "en",
          activationStatus: "active",
          assetStoragePath: "forms/imm0008.pdf",
          assetFileName: "IMM0008.pdf",
          assetChecksum: null,
          fieldMappingJson: {},
          formatterBindingsJson: {
            "client.dob": "formatIsoDate",
          },
          ruleJson: {},
          samplePayloadJson: {},
          bankRequirements: [
            {
              id: "req-1",
              formTemplateVersionId: "version-1",
              questionId: "question-1",
              questionVersionId: "question-version-1",
              canonicalIdentifier: "client.full_name",
              prompt: "What is your full name?",
              helpText: null,
              inputType: "text",
              validationJson: { required: true },
              options: [],
              visibilityRuleJson: {},
              requirementRuleJson: {},
              sortOrder: 1,
              metadata: {},
            },
            {
              id: "req-2",
              formTemplateVersionId: "version-1",
              questionId: "question-2",
              questionVersionId: "question-version-2",
              canonicalIdentifier: "client.dob",
              prompt: "What is your date of birth?",
              helpText: null,
              inputType: "date",
              validationJson: { required: true },
              options: [],
              visibilityRuleJson: {},
              requirementRuleJson: {},
              sortOrder: 2,
              metadata: {},
            },
            {
              id: "req-3",
              formTemplateVersionId: "version-1",
              questionId: "question-3",
              questionVersionId: "question-version-3",
              canonicalIdentifier: "client.address",
              prompt: "What is your current address?",
              helpText: null,
              inputType: "text",
              validationJson: { required: true },
              options: [],
              visibilityRuleJson: {},
              requirementRuleJson: {},
              sortOrder: 3,
              metadata: {},
            },
          ],
          bankFieldMappings: [
            {
              id: "mapping-1",
              formTemplateVersionId: "version-1",
              questionId: "question-1",
              canonicalIdentifier: "client.full_name",
              formatterKey: null,
              mappingJson: {
                xfaPathTemplate: "form1[0].Page1[0].FullName[0]",
                xfaDatasetPath: "$record/Applicant/FullName",
              },
              metadata: {},
            },
            {
              id: "mapping-2",
              formTemplateVersionId: "version-1",
              questionId: "question-2",
              canonicalIdentifier: "client.dob",
              formatterKey: "formatIsoDate",
              mappingJson: {
                xfaPathTemplate: "form1[0].Page1[0].DateOfBirth[0]",
                xfaDatasetPath: "$record/Applicant/DateOfBirth",
              },
              metadata: {},
            },
            {
              id: "mapping-3",
              formTemplateVersionId: "version-1",
              questionId: "question-3",
              canonicalIdentifier: "client.address",
              formatterKey: null,
              mappingJson: {
                xfaPathTemplate: "form1[0].Page1[0].Address[0]",
                xfaDatasetPath: "$record/Applicant/Address",
              },
              metadata: {},
            },
          ],
          xfaPaths: [
            {
              id: "xfa-1",
              formTemplateVersionId: "version-1",
              xfaPathTemplate: "form1[0].Page1[0].FullName[0]",
              xfaDatasetPath: "$record/Applicant/FullName",
              fieldType: "text",
              repeatMode: "single",
              isRequired: true,
              irccValidationJson: {},
              verificationStatus: "verified",
            },
            {
              id: "xfa-2",
              formTemplateVersionId: "version-1",
              xfaPathTemplate: "form1[0].Page1[0].DateOfBirth[0]",
              xfaDatasetPath: "$record/Applicant/DateOfBirth",
              fieldType: "date",
              repeatMode: "single",
              isRequired: true,
              irccValidationJson: {
                pattern: "^\\d{4}-\\d{2}-\\d{2}$",
              },
              verificationStatus: "verified",
            },
          ],
        },
      ],
    });

    const previewArtifact = result.artifacts.find((artifact) => artifact.outputType === "xfa_dataset_preview");
    expect(previewArtifact?.outputJson).toMatchObject({
      writeCount: 3,
    });
    expect(result.warnings).toContainEqual(expect.objectContaining({
      code: "missing_required_answer",
      canonicalPath: "client.address",
    }));
    expect(result.validationResults).toEqual(expect.arrayContaining([
      expect.objectContaining({
        canonicalPath: "client.dob",
        status: "passed",
      }),
    ]));
  });

  it("expands repeating XFA path templates for repeating canonical answers", () => {
    const result = buildSmartIntakeRenderPreview({
      profile: {
        client: {
          address_history_10y: [
            { street: "12 Queen St" },
            { street: "44 King St" },
          ],
        },
      },
      formVersions: [
        {
          id: "version-5669",
          formTemplateId: "form-5669",
          slug: "imm5669",
          title: "IMM 5669",
          officialFormCode: "IMM 5669",
          versionLabel: "2026-01",
          locale: "en",
          activationStatus: "active",
          assetStoragePath: "forms/imm5669.pdf",
          assetFileName: "IMM5669.pdf",
          assetChecksum: null,
          fieldMappingJson: {},
          formatterBindingsJson: {},
          ruleJson: {},
          samplePayloadJson: {},
          bankRequirements: [
            {
              id: "req-address-history",
              formTemplateVersionId: "version-5669",
              questionId: "question-address-history",
              questionVersionId: "question-version-address-history",
              canonicalIdentifier: "client.address_history_10y",
              prompt: "List every address you have lived at in the past 10 years.",
              helpText: "No gaps are allowed.",
              inputType: "repeating",
              validationJson: { required: true },
              options: [],
              visibilityRuleJson: {},
              requirementRuleJson: {},
              sortOrder: 1,
              metadata: {},
            },
          ],
          bankFieldMappings: [
            {
              id: "mapping-address-history",
              formTemplateVersionId: "version-5669",
              questionId: "question-address-history",
              canonicalIdentifier: "client.address_history_10y",
              formatterKey: null,
              mappingJson: {
                xfaPathTemplate: "form1[0].Page2[0].AddressHistory[*].Street[0]",
                xfaDatasetPath: "$record/Applicant/AddressHistory[*]/Street",
                repeatIndexStrategy: "canonical_index",
                valuePath: "street",
              },
              metadata: {},
            },
          ],
          xfaPaths: [
            {
              id: "xfa-address-history",
              formTemplateVersionId: "version-5669",
              xfaPathTemplate: "form1[0].Page2[0].AddressHistory[*].Street[0]",
              xfaDatasetPath: "$record/Applicant/AddressHistory[*]/Street",
              fieldType: "text",
              repeatMode: "repeat_group",
              isRequired: true,
              irccValidationJson: {},
              verificationStatus: "verified",
            },
          ],
        },
      ],
    });

    const previewArtifact = result.artifacts.find((artifact) => artifact.outputType === "xfa_dataset_preview");
    expect(previewArtifact?.outputJson).toMatchObject({
      writeCount: 2,
      fieldWrites: [
        expect.objectContaining({
          xfaPathTemplate: "form1[0].Page2[0].AddressHistory[0].Street[0]",
          datasetPath: "$record/Applicant/AddressHistory[0]/Street",
          value: "12 Queen St",
        }),
        expect.objectContaining({
          xfaPathTemplate: "form1[0].Page2[0].AddressHistory[1].Street[0]",
          datasetPath: "$record/Applicant/AddressHistory[1]/Street",
          value: "44 King St",
        }),
      ],
    });
  });

  it("collapses placeholder legacy mapping warnings when a form only has canonical-bank scaffolding", () => {
    const result = buildSmartIntakeRenderPreview({
      profile: {
        client: {
          family_name: "Singh",
          given_names: "Priya",
          current_address: {
            city: "Bengaluru",
            country: "India",
          },
          application_fee_paid: {
            amount: 1540,
            receipt_number: "IRCC-DEMO-5562",
          },
        },
      },
      formVersions: [
        {
          id: "version-5562",
          formTemplateId: "form-5562",
          slug: "imm5562",
          title: "IMM 5562",
          officialFormCode: "IMM 5562",
          versionLabel: "canonical-bank-79dfbdcf",
          locale: "en",
          activationStatus: "active",
          assetStoragePath: null,
          assetFileName: null,
          assetChecksum: null,
          fieldMappingJson: {},
          formatterBindingsJson: {},
          ruleJson: {},
          samplePayloadJson: {},
          bankRequirements: [
            {
              id: "req-family-name",
              formTemplateVersionId: "version-5562",
              questionId: "question-family-name",
              questionVersionId: "question-version-family-name",
              canonicalIdentifier: "client.family_name",
              prompt: "What is your family name?",
              helpText: null,
              inputType: "text",
              validationJson: { required: true },
              options: [],
              visibilityRuleJson: {},
              requirementRuleJson: {},
              sortOrder: 1,
              metadata: {},
            },
            {
              id: "req-current-address",
              formTemplateVersionId: "version-5562",
              questionId: "question-current-address",
              questionVersionId: "question-version-current-address",
              canonicalIdentifier: "client.current_address",
              prompt: "What is your current address?",
              helpText: null,
              inputType: "structured",
              validationJson: { required: true },
              options: [],
              visibilityRuleJson: {},
              requirementRuleJson: {},
              sortOrder: 2,
              metadata: {},
            },
            {
              id: "req-application-fee-paid",
              formTemplateVersionId: "version-5562",
              questionId: "question-application-fee-paid",
              questionVersionId: "question-version-application-fee-paid",
              canonicalIdentifier: "client.application_fee_paid",
              prompt: "What application fee did you pay?",
              helpText: null,
              inputType: "structured",
              validationJson: { required: true },
              options: [],
              visibilityRuleJson: {},
              requirementRuleJson: {},
              sortOrder: 3,
              metadata: {},
            },
          ],
          bankFieldMappings: [
            {
              id: "mapping-family-name",
              formTemplateVersionId: "version-5562",
              questionId: "question-family-name",
              canonicalIdentifier: "client.family_name",
              formatterKey: "verbatim_text",
              mappingJson: {
                targets: ["imm5562__client_family_name"],
              },
              metadata: {
                mappingStatus: "placeholder",
                source: "canonical_bank_import",
              },
            },
            {
              id: "mapping-current-address",
              formTemplateVersionId: "version-5562",
              questionId: "question-current-address",
              canonicalIdentifier: "client.current_address",
              formatterKey: "verbatim_json",
              mappingJson: {
                targets: ["imm5562__client_current_address"],
              },
              metadata: {
                mappingStatus: "placeholder",
                source: "canonical_bank_import",
              },
            },
            {
              id: "mapping-application-fee-paid",
              formTemplateVersionId: "version-5562",
              questionId: "question-application-fee-paid",
              canonicalIdentifier: "client.application_fee_paid",
              formatterKey: "verbatim_json",
              mappingJson: {
                targets: ["imm5562__client_application_fee_paid"],
              },
              metadata: {
                mappingStatus: "placeholder",
                source: "canonical_bank_import",
              },
            },
          ],
          xfaPaths: [],
        },
      ],
    });

    expect(result.warnings).toEqual(expect.arrayContaining([
      expect.objectContaining({
        code: "missing_xfa_asset",
        formCode: "IMM 5562",
      }),
      expect.objectContaining({
        code: "missing_xfa_catalog",
        formCode: "IMM 5562",
      }),
    ]));
    expect(result.warnings).not.toEqual(expect.arrayContaining([
      expect.objectContaining({
        code: "unmapped_field",
        canonicalPath: "client.family_name",
      }),
      expect.objectContaining({
        code: "legacy_pdf_target",
        canonicalPath: "client.family_name",
      }),
    ]));
    expect(result.warnings).not.toEqual(expect.arrayContaining([
      expect.objectContaining({
        code: "missing_required_answer",
        canonicalPath: "client.current_address",
      }),
      expect.objectContaining({
        code: "missing_required_answer",
        canonicalPath: "client.application_fee_paid",
      }),
    ]));
  });

  it("supports family-scope travel-history bindings that fan out into multiple XFA writes", () => {
    const result = buildSmartIntakeRenderPreview({
      profile: {
        client: {
          family_name: "Singh",
          given_names: "Priya",
          travel_history_10y: [
            {
              from_date: "2023-06-01",
              to_date: "2023-06-10",
              country: "Spain",
              purpose: "Tourism",
              details: "Guided tour",
            },
          ],
        },
        spouse: {
          full_name: "Amit Singh",
          travel_history_10y: [],
        },
      },
      formVersions: [
        {
          id: "version-5562-official",
          formTemplateId: "form-5562",
          slug: "imm5562",
          title: "Supplementary Information: Travels",
          officialFormCode: "IMM 5562",
          versionLabel: "ircc-2024-07-01-xfa",
          locale: "en",
          activationStatus: "active",
          assetStoragePath: "storage://immigration-form-assets/ircc/imm5562/2024-07-01/imm5562e.pdf",
          assetFileName: "imm5562e.pdf",
          assetChecksum: "sha256-demo",
          fieldMappingJson: {},
          formatterBindingsJson: {},
          ruleJson: {
            answerScopeStrategy: "matter_family",
          },
          samplePayloadJson: {},
          bankRequirements: [
            {
              id: "req-client-family-name",
              formTemplateVersionId: "version-5562-official",
              questionId: "question-client-family-name",
              questionVersionId: "question-version-client-family-name",
              canonicalIdentifier: "client.family_name",
              prompt: "Client family name",
              helpText: null,
              inputType: "text",
              validationJson: { required: true },
              options: [],
              visibilityRuleJson: {},
              requirementRuleJson: {},
              sortOrder: 1,
              metadata: {},
            },
            {
              id: "req-client-given-names",
              formTemplateVersionId: "version-5562-official",
              questionId: "question-client-given-names",
              questionVersionId: "question-version-client-given-names",
              canonicalIdentifier: "client.given_names",
              prompt: "Client given names",
              helpText: null,
              inputType: "text",
              validationJson: { required: true },
              options: [],
              visibilityRuleJson: {},
              requirementRuleJson: {},
              sortOrder: 2,
              metadata: {},
            },
            {
              id: "req-client-travel-history",
              formTemplateVersionId: "version-5562-official",
              questionId: "question-client-travel-history",
              questionVersionId: "question-version-client-travel-history",
              canonicalIdentifier: "client.travel_history_10y",
              prompt: "Client travel history",
              helpText: null,
              inputType: "repeating",
              validationJson: { required: true },
              options: [],
              visibilityRuleJson: {},
              requirementRuleJson: {},
              sortOrder: 3,
              metadata: {},
            },
            {
              id: "req-spouse-full-name",
              formTemplateVersionId: "version-5562-official",
              questionId: "question-spouse-full-name",
              questionVersionId: "question-version-spouse-full-name",
              canonicalIdentifier: "spouse.full_name",
              prompt: "Spouse full name",
              helpText: null,
              inputType: "text",
              validationJson: { required: false },
              options: [],
              visibilityRuleJson: {},
              requirementRuleJson: {},
              sortOrder: 4,
              metadata: {},
            },
            {
              id: "req-spouse-travel-history",
              formTemplateVersionId: "version-5562-official",
              questionId: "question-spouse-travel-history",
              questionVersionId: "question-version-spouse-travel-history",
              canonicalIdentifier: "spouse.travel_history_10y",
              prompt: "Spouse travel history",
              helpText: null,
              inputType: "repeating",
              validationJson: { required: false },
              options: [],
              visibilityRuleJson: {},
              requirementRuleJson: {},
              sortOrder: 5,
              metadata: {},
            },
          ],
          bankFieldMappings: [
            {
              id: "mapping-client-family-name",
              formTemplateVersionId: "version-5562-official",
              questionId: "question-client-family-name",
              canonicalIdentifier: "client.family_name",
              formatterKey: "verbatim_text",
              mappingJson: {
                xfaPathTemplate: "IMM_5562.Page1.Name.Item1.FamilyName",
                xfaDatasetPath: "$record/IMM_5562/Page1/Name/Item1/FamilyName",
              },
              metadata: {},
            },
            {
              id: "mapping-client-given-names",
              formTemplateVersionId: "version-5562-official",
              questionId: "question-client-given-names",
              canonicalIdentifier: "client.given_names",
              formatterKey: "verbatim_text",
              mappingJson: {
                xfaPathTemplate: "IMM_5562.Page1.Name.Item1.GivenNames",
                xfaDatasetPath: "$record/IMM_5562/Page1/Name/Item1/GivenNames",
              },
              metadata: {},
            },
            {
              id: "mapping-client-travel-history",
              formTemplateVersionId: "version-5562-official",
              questionId: "question-client-travel-history",
              canonicalIdentifier: "client.travel_history_10y",
              formatterKey: null,
              mappingJson: {
                bindings: [
                  {
                    xfaPathTemplate: "IMM_5562.Page1.Item2A.Header.CheckBox1",
                    xfaDatasetPath: "$record/IMM_5562/Page1/Item2A/Header/CheckBox1",
                    transformKey: "travel_history_did_not_travel",
                  },
                  {
                    xfaPathTemplate: "IMM_5562.Page1.Item2A.PaddedList2A.List2A[*].fromDate",
                    xfaDatasetPath: "$record/IMM_5562/Page1/Item2A/PaddedList2A/List2A[*]/fromDate",
                    repeatIndexStrategy: "canonical_index",
                    valuePath: "from_date",
                    transformKey: "ircc_date",
                  },
                  {
                    xfaPathTemplate: "IMM_5562.Page1.Item2A.PaddedList2A.List2A[*].Destination",
                    xfaDatasetPath: "$record/IMM_5562/Page1/Item2A/PaddedList2A/List2A[*]/Destination",
                    repeatIndexStrategy: "canonical_index",
                    transformKey: "travel_history_destination",
                  },
                ],
              },
              metadata: {},
            },
            {
              id: "mapping-spouse-full-name",
              formTemplateVersionId: "version-5562-official",
              questionId: "question-spouse-full-name",
              canonicalIdentifier: "spouse.full_name",
              formatterKey: "verbatim_text",
              mappingJson: {
                xfaPathTemplate: "IMM_5562.Page1.Item2B.Header.TextField2",
                xfaDatasetPath: "$record/IMM_5562/Page1/Item2B/Header/TextField2",
              },
              metadata: {},
            },
            {
              id: "mapping-spouse-travel-history",
              formTemplateVersionId: "version-5562-official",
              questionId: "question-spouse-travel-history",
              canonicalIdentifier: "spouse.travel_history_10y",
              formatterKey: null,
              mappingJson: {
                bindings: [
                  {
                    xfaPathTemplate: "IMM_5562.Page1.Item2B.Header.CheckBox1",
                    xfaDatasetPath: "$record/IMM_5562/Page1/Item2B/Header/CheckBox1",
                    transformKey: "travel_history_did_not_travel",
                  },
                ],
              },
              metadata: {},
            },
          ],
          xfaPaths: [
            {
              id: "xfa-client-family-name",
              formTemplateVersionId: "version-5562-official",
              xfaPathTemplate: "IMM_5562.Page1.Name.Item1.FamilyName",
              xfaDatasetPath: "$record/IMM_5562/Page1/Name/Item1/FamilyName",
              fieldType: "text",
              repeatMode: "single",
              isRequired: true,
              irccValidationJson: {},
              verificationStatus: "verified",
            },
            {
              id: "xfa-client-given-names",
              formTemplateVersionId: "version-5562-official",
              xfaPathTemplate: "IMM_5562.Page1.Name.Item1.GivenNames",
              xfaDatasetPath: "$record/IMM_5562/Page1/Name/Item1/GivenNames",
              fieldType: "text",
              repeatMode: "single",
              isRequired: true,
              irccValidationJson: {},
              verificationStatus: "verified",
            },
            {
              id: "xfa-client-travel-history-checkbox",
              formTemplateVersionId: "version-5562-official",
              xfaPathTemplate: "IMM_5562.Page1.Item2A.Header.CheckBox1",
              xfaDatasetPath: "$record/IMM_5562/Page1/Item2A/Header/CheckBox1",
              fieldType: "checkbox",
              repeatMode: "single",
              isRequired: true,
              irccValidationJson: {
                allowedValues: ["0", "1", "2"],
              },
              verificationStatus: "verified",
            },
            {
              id: "xfa-client-travel-history-from-date",
              formTemplateVersionId: "version-5562-official",
              xfaPathTemplate: "IMM_5562.Page1.Item2A.PaddedList2A.List2A[*].fromDate",
              xfaDatasetPath: "$record/IMM_5562/Page1/Item2A/PaddedList2A/List2A[*]/fromDate",
              fieldType: "date",
              repeatMode: "repeat_group",
              isRequired: true,
              irccValidationJson: {
                pattern: "^\\d{4}-\\d{2}-\\d{2}$",
              },
              verificationStatus: "verified",
            },
            {
              id: "xfa-client-travel-history-destination",
              formTemplateVersionId: "version-5562-official",
              xfaPathTemplate: "IMM_5562.Page1.Item2A.PaddedList2A.List2A[*].Destination",
              xfaDatasetPath: "$record/IMM_5562/Page1/Item2A/PaddedList2A/List2A[*]/Destination",
              fieldType: "text",
              repeatMode: "repeat_group",
              isRequired: true,
              irccValidationJson: {},
              verificationStatus: "verified",
            },
            {
              id: "xfa-spouse-full-name",
              formTemplateVersionId: "version-5562-official",
              xfaPathTemplate: "IMM_5562.Page1.Item2B.Header.TextField2",
              xfaDatasetPath: "$record/IMM_5562/Page1/Item2B/Header/TextField2",
              fieldType: "text",
              repeatMode: "single",
              isRequired: false,
              irccValidationJson: {},
              verificationStatus: "verified",
            },
            {
              id: "xfa-spouse-travel-history-checkbox",
              formTemplateVersionId: "version-5562-official",
              xfaPathTemplate: "IMM_5562.Page1.Item2B.Header.CheckBox1",
              xfaDatasetPath: "$record/IMM_5562/Page1/Item2B/Header/CheckBox1",
              fieldType: "checkbox",
              repeatMode: "single",
              isRequired: false,
              irccValidationJson: {
                allowedValues: ["0", "1", "2"],
              },
              verificationStatus: "verified",
            },
          ],
        },
      ],
    });

    const previewArtifact = result.artifacts.find((artifact) => artifact.outputType === "xfa_dataset_preview");
    expect(previewArtifact?.outputJson).toMatchObject({
      writeCount: 7,
      fieldWrites: expect.arrayContaining([
        expect.objectContaining({
          canonicalPath: "client.family_name",
          xfaPathTemplate: "IMM_5562.Page1.Name.Item1.FamilyName",
          value: "Singh",
        }),
        expect.objectContaining({
          canonicalPath: "client.travel_history_10y",
          xfaPathTemplate: "IMM_5562.Page1.Item2A.Header.CheckBox1",
          value: "0",
        }),
        expect.objectContaining({
          canonicalPath: "client.travel_history_10y",
          xfaPathTemplate: "IMM_5562.Page1.Item2A.PaddedList2A.List2A[0].fromDate",
          datasetPath: "$record/IMM_5562/Page1/Item2A/PaddedList2A/List2A[0]/fromDate",
          value: "2023-06-01",
        }),
        expect.objectContaining({
          canonicalPath: "spouse.travel_history_10y",
          xfaPathTemplate: "IMM_5562.Page1.Item2B.Header.CheckBox1",
          value: "1",
        }),
        expect.objectContaining({
          canonicalPath: "spouse.full_name",
          xfaPathTemplate: "IMM_5562.Page1.Item2B.Header.TextField2",
          value: "Amit Singh",
        }),
      ]),
    });
    expect(result.warnings).not.toEqual(expect.arrayContaining([
      expect.objectContaining({
        code: "missing_required_answer",
        canonicalPath: "spouse.travel_history_10y",
      }),
    ]));
  });

  it("blocks unsupported generation targets before emitting XFA-specific warnings", () => {
    const result = buildSmartIntakeRenderPreview({
      profile: {
        client: {
          family_name: "Singh",
        },
      },
      formVersions: [
        {
          id: "version-5476",
          formTemplateId: "form-5476",
          slug: "imm5476",
          title: "IMM 5476",
          officialFormCode: "IMM 5476",
          versionLabel: "2026-05-08",
          locale: "en",
          activationStatus: "active",
          assetStoragePath: null,
          assetFileName: null,
          assetChecksum: null,
          fieldMappingJson: {},
          formatterBindingsJson: {},
          ruleJson: {
            pdfWorkflowKind: "acroform_pdf",
            supportsAutomatedPdfGeneration: false,
          },
          samplePayloadJson: {},
          bankRequirements: [
            {
              id: "req-representative-family-name",
              formTemplateVersionId: "version-5476",
              questionId: "question-representative-family-name",
              questionVersionId: "question-version-representative-family-name",
              canonicalIdentifier: "client.family_name",
              prompt: "Family name",
              helpText: null,
              inputType: "text",
              validationJson: { required: true },
              options: [],
              visibilityRuleJson: {},
              requirementRuleJson: {},
              sortOrder: 1,
              metadata: {},
            },
          ],
          bankFieldMappings: [],
          xfaPaths: [],
        },
      ],
    });

    expect(result.warnings).toEqual(expect.arrayContaining([
      expect.objectContaining({
        code: "unsupported_generation_target",
        formCode: "IMM 5476",
      }),
    ]));
    expect(result.warnings).not.toEqual(expect.arrayContaining([
      expect.objectContaining({
        code: "missing_xfa_asset",
        formCode: "IMM 5476",
      }),
      expect.objectContaining({
        code: "missing_xfa_catalog",
        formCode: "IMM 5476",
      }),
    ]));
  });

  it("supports pilot-package bindings that split names, date parts, and structured addresses", () => {
    const result = buildSmartIntakeRenderPreview({
      profile: {
        client: {
          current_address: {
            street_number: "18",
            street_name: "Bloor St E",
            city: "Toronto",
            province_state: "ON",
            postal_code: "M4W 3G9",
            country: "Canada",
          },
          marriage_date: "2021-08-14",
        },
        sponsor: {
          full_name: "Isabelle Tremblay",
          dob: "1986-11-02",
        },
      },
      formVersions: [
        {
          id: "version-1344-pilot",
          formTemplateId: "form-1344",
          slug: "imm1344",
          title: "IMM 1344",
          officialFormCode: "IMM 1344",
          versionLabel: "2026-05-08",
          locale: "en",
          activationStatus: "active",
          assetStoragePath: "storage://immigration-form-assets/ircc/imm_1344/2024-09/imm1344e.pdf",
          assetFileName: "imm1344e.pdf",
          assetChecksum: null,
          fieldMappingJson: {},
          formatterBindingsJson: {},
          ruleJson: {},
          samplePayloadJson: {},
          bankRequirements: [
            {
              id: "req-sponsor-full-name",
              formTemplateVersionId: "version-1344-pilot",
              questionId: "question-sponsor-full-name",
              questionVersionId: "question-version-sponsor-full-name",
              canonicalIdentifier: "sponsor.full_name",
              prompt: "Sponsor full name",
              helpText: null,
              inputType: "text",
              validationJson: { required: true },
              options: [],
              visibilityRuleJson: {},
              requirementRuleJson: {},
              sortOrder: 1,
              metadata: {},
            },
            {
              id: "req-sponsor-dob",
              formTemplateVersionId: "version-1344-pilot",
              questionId: "question-sponsor-dob",
              questionVersionId: "question-version-sponsor-dob",
              canonicalIdentifier: "sponsor.dob",
              prompt: "Sponsor DOB",
              helpText: null,
              inputType: "date",
              validationJson: { required: true },
              options: [],
              visibilityRuleJson: {},
              requirementRuleJson: {},
              sortOrder: 2,
              metadata: {},
            },
            {
              id: "req-client-address",
              formTemplateVersionId: "version-1344-pilot",
              questionId: "question-client-address",
              questionVersionId: "question-version-client-address",
              canonicalIdentifier: "client.current_address",
              prompt: "Client address",
              helpText: null,
              inputType: "structured",
              validationJson: { required: true },
              options: [],
              visibilityRuleJson: {},
              requirementRuleJson: {},
              sortOrder: 3,
              metadata: {},
            },
            {
              id: "req-marriage-date",
              formTemplateVersionId: "version-1344-pilot",
              questionId: "question-marriage-date",
              questionVersionId: "question-version-marriage-date",
              canonicalIdentifier: "client.marriage_date",
              prompt: "Marriage date",
              helpText: null,
              inputType: "date",
              validationJson: { required: true },
              options: [],
              visibilityRuleJson: {},
              requirementRuleJson: {},
              sortOrder: 4,
              metadata: {},
            },
          ],
          bankFieldMappings: [
            {
              id: "mapping-sponsor-full-name",
              formTemplateVersionId: "version-1344-pilot",
              questionId: "question-sponsor-full-name",
              canonicalIdentifier: "sponsor.full_name",
              formatterKey: null,
              mappingJson: {
                bindings: [
                  {
                    xfaPathTemplate: "form1.Part1.SponsorDetails.q1.FamilyName",
                    xfaDatasetPath: "$record/form1/Part1/SponsorDetails/q1/FamilyName",
                    transformKey: "split_full_name_family",
                  },
                  {
                    xfaPathTemplate: "form1.Part1.SponsorDetails.q1.GivenName",
                    xfaDatasetPath: "$record/form1/Part1/SponsorDetails/q1/GivenName",
                    transformKey: "split_full_name_given",
                  },
                ],
              },
              metadata: {},
            },
            {
              id: "mapping-sponsor-dob",
              formTemplateVersionId: "version-1344-pilot",
              questionId: "question-sponsor-dob",
              canonicalIdentifier: "sponsor.dob",
              formatterKey: null,
              mappingJson: {
                bindings: [
                  {
                    xfaPathTemplate: "form1.Part1.SponsorDetails.q3-4-5.dob.DOBYear",
                    xfaDatasetPath: "$record/form1/Part1/SponsorDetails/q3-4-5/dob/DOBYear",
                    transformKey: "ircc_date_year",
                  },
                  {
                    xfaPathTemplate: "form1.Part1.SponsorDetails.q3-4-5.dob.DOBMonth",
                    xfaDatasetPath: "$record/form1/Part1/SponsorDetails/q3-4-5/dob/DOBMonth",
                    transformKey: "ircc_date_month",
                  },
                  {
                    xfaPathTemplate: "form1.Part1.SponsorDetails.q3-4-5.dob.DOBDay",
                    xfaDatasetPath: "$record/form1/Part1/SponsorDetails/q3-4-5/dob/DOBDay",
                    transformKey: "ircc_date_day",
                  },
                ],
              },
              metadata: {},
            },
            {
              id: "mapping-client-address",
              formTemplateVersionId: "version-1344-pilot",
              questionId: "question-client-address",
              canonicalIdentifier: "client.current_address",
              formatterKey: null,
              mappingJson: {
                xfaPathTemplate: "form1.Page1.Address",
                xfaDatasetPath: "$record/form1/Page1/Address",
                transformKey: "ircc_single_line_address",
              },
              metadata: {},
            },
            {
              id: "mapping-marriage-date",
              formTemplateVersionId: "version-1344-pilot",
              questionId: "question-marriage-date",
              canonicalIdentifier: "client.marriage_date",
              formatterKey: null,
              mappingJson: {
                bindings: [
                  {
                    xfaPathTemplate: "form1.Part1.SponsorDetails.q8New.a-b.MarriageDate.FromYr",
                    xfaDatasetPath: "$record/form1/Part1/SponsorDetails/q8New/a-b/MarriageDate/FromYr",
                    transformKey: "ircc_date_year",
                  },
                  {
                    xfaPathTemplate: "form1.Part1.SponsorDetails.q8New.a-b.MarriageDate.FromMM",
                    xfaDatasetPath: "$record/form1/Part1/SponsorDetails/q8New/a-b/MarriageDate/FromMM",
                    transformKey: "ircc_date_month",
                  },
                  {
                    xfaPathTemplate: "form1.Part1.SponsorDetails.q8New.a-b.MarriageDate.FromDD",
                    xfaDatasetPath: "$record/form1/Part1/SponsorDetails/q8New/a-b/MarriageDate/FromDD",
                    transformKey: "ircc_date_day",
                  },
                ],
              },
              metadata: {},
            },
          ],
          xfaPaths: [
            {
              id: "xfa-sponsor-family-name",
              formTemplateVersionId: "version-1344-pilot",
              xfaPathTemplate: "form1.Part1.SponsorDetails.q1.FamilyName",
              xfaDatasetPath: "$record/form1/Part1/SponsorDetails/q1/FamilyName",
              fieldType: "text",
              repeatMode: "single",
              isRequired: true,
              irccValidationJson: {},
              verificationStatus: "pilot",
            },
          ],
        },
      ],
    });

    const previewArtifact = result.artifacts.find((artifact) => artifact.outputType === "xfa_dataset_preview");
    expect(previewArtifact?.outputJson).toMatchObject({
      writeCount: 9,
      fieldWrites: expect.arrayContaining([
        expect.objectContaining({
          canonicalPath: "sponsor.full_name",
          xfaPathTemplate: "form1.Part1.SponsorDetails.q1.FamilyName",
          value: "Tremblay",
        }),
        expect.objectContaining({
          canonicalPath: "sponsor.full_name",
          xfaPathTemplate: "form1.Part1.SponsorDetails.q1.GivenName",
          value: "Isabelle",
        }),
        expect.objectContaining({
          canonicalPath: "sponsor.dob",
          xfaPathTemplate: "form1.Part1.SponsorDetails.q3-4-5.dob.DOBYear",
          value: "1986",
        }),
        expect.objectContaining({
          canonicalPath: "client.current_address",
          xfaPathTemplate: "form1.Page1.Address",
          value: "18 Bloor St E, Toronto, ON, M4W 3G9, Canada",
        }),
        expect.objectContaining({
          canonicalPath: "client.marriage_date",
          xfaPathTemplate: "form1.Part1.SponsorDetails.q8New.a-b.MarriageDate.FromDD",
          value: "14",
        }),
      ]),
    });
  });

  it("flags validated barcode forms even when mappings are otherwise ready", () => {
    const result = buildSmartIntakeRenderPreview({
      profile: {
        client: {
          family_name: "Singh",
        },
      },
      formVersions: [
        {
          id: "version-0008",
          formTemplateId: "form-0008",
          slug: "imm0008",
          title: "IMM 0008",
          officialFormCode: "IMM 0008",
          versionLabel: "2026-05-08",
          locale: "en",
          activationStatus: "active",
          assetStoragePath: "storage://immigration-form-assets/ircc/imm0008/2026-05-08/imm0008.pdf",
          assetFileName: "imm0008.pdf",
          assetChecksum: "sha256-demo",
          fieldMappingJson: {},
          formatterBindingsJson: {},
          ruleJson: {
            pdfWorkflowKind: "validated_barcode_pdf",
            supportsAutomatedPdfGeneration: true,
            requiresValidationWorkflow: true,
            requires2dBarcode: true,
          },
          samplePayloadJson: {},
          bankRequirements: [
            {
              id: "req-client-family-name",
              formTemplateVersionId: "version-0008",
              questionId: "question-client-family-name",
              questionVersionId: "question-version-client-family-name",
              canonicalIdentifier: "client.family_name",
              prompt: "Family name",
              helpText: null,
              inputType: "text",
              validationJson: { required: true },
              options: [],
              visibilityRuleJson: {},
              requirementRuleJson: {},
              sortOrder: 1,
              metadata: {},
            },
          ],
          bankFieldMappings: [
            {
              id: "mapping-client-family-name",
              formTemplateVersionId: "version-0008",
              questionId: "question-client-family-name",
              canonicalIdentifier: "client.family_name",
              formatterKey: null,
              mappingJson: {
                xfaPathTemplate: "form1.Page1.FamilyName",
                xfaDatasetPath: "$record/Applicant/FamilyName",
              },
              metadata: {},
            },
          ],
          xfaPaths: [
            {
              id: "xfa-client-family-name",
              formTemplateVersionId: "version-0008",
              xfaPathTemplate: "form1.Page1.FamilyName",
              xfaDatasetPath: "$record/Applicant/FamilyName",
              fieldType: "text",
              repeatMode: "single",
              isRequired: true,
              irccValidationJson: {},
              verificationStatus: "verified",
            },
          ],
        },
      ],
    });

    expect(result.warnings).toEqual(expect.arrayContaining([
      expect.objectContaining({
        code: "missing_barcode_support",
        formCode: "IMM 0008",
      }),
    ]));

    const previewArtifact = result.artifacts.find((artifact) => artifact.outputType === "xfa_dataset_preview");
    expect(previewArtifact?.outputJson).toMatchObject({
      writeCount: 1,
    });
  });

  it("maps fixed repeating slots and IRCC-coded family-grid values", () => {
    const result = buildSmartIntakeRenderPreview({
      profile: {
        client: {
          parents: [
            {
              family_name: "Sharma",
              given_names: "Anita",
              dob: "1964-01-12",
              country_of_birth: "India",
              current_address: "Mumbai, India",
              marital_status: "married",
            },
            {
              family_name: "Sharma",
              given_names: "Rajesh",
              dob: "1961-09-03",
              country_of_birth: "India",
              current_address: "Mumbai, India",
              marital_status: "married",
            },
          ],
          marriage_ceremony_in_person: "yes",
        },
      },
      formVersions: [
        {
          id: "version-5406",
          formTemplateId: "form-5406",
          slug: "imm5406",
          title: "IMM 5406",
          officialFormCode: "IMM 5406",
          versionLabel: "2026-05-08",
          locale: "en",
          activationStatus: "active",
          assetStoragePath: "storage://immigration-form-assets/ircc/imm5406/2026-05-08/imm5406.pdf",
          assetFileName: "imm5406.pdf",
          assetChecksum: "sha256-demo",
          fieldMappingJson: {},
          formatterBindingsJson: {},
          ruleJson: {},
          samplePayloadJson: {},
          bankRequirements: [
            {
              id: "req-client-parents",
              formTemplateVersionId: "version-5406",
              questionId: "question-client-parents",
              questionVersionId: "question-version-client-parents",
              canonicalIdentifier: "client.parents",
              prompt: "Parents",
              helpText: null,
              inputType: "repeating",
              validationJson: { required: true },
              options: [],
              visibilityRuleJson: {},
              requirementRuleJson: {},
              sortOrder: 1,
              metadata: {},
            },
            {
              id: "req-client-marriage-in-person",
              formTemplateVersionId: "version-5406",
              questionId: "question-client-marriage-in-person",
              questionVersionId: "question-version-client-marriage-in-person",
              canonicalIdentifier: "client.marriage_ceremony_in_person",
              prompt: "Marriage in person",
              helpText: null,
              inputType: "select",
              validationJson: { required: false },
              options: [],
              visibilityRuleJson: {},
              requirementRuleJson: {},
              sortOrder: 2,
              metadata: {},
            },
          ],
          bankFieldMappings: [
            {
              id: "mapping-client-parents",
              formTemplateVersionId: "version-5406",
              questionId: "question-client-parents",
              canonicalIdentifier: "client.parents",
              formatterKey: null,
              mappingJson: {
                bindings: [
                  {
                    xfaPathTemplate: "IMM_5406.page1.SectionA.SectionAinfo.Parent1.PaddedEntry.PersonalData[0].Row.FamilyName",
                    xfaDatasetPath: "$record/IMM_5406/page1/SectionA/SectionAinfo/Parent1/PaddedEntry/PersonalData[0]/Row/FamilyName",
                    sourceIndex: 0,
                    valuePath: "family_name",
                  },
                  {
                    xfaPathTemplate: "IMM_5406.page1.SectionA.SectionAinfo.Parent2.PaddedEntry.PersonalData[0].Row.FamilyName",
                    xfaDatasetPath: "$record/IMM_5406/page1/SectionA/SectionAinfo/Parent2/PaddedEntry/PersonalData[0]/Row/FamilyName",
                    sourceIndex: 1,
                    valuePath: "family_name",
                  },
                  {
                    xfaPathTemplate: "IMM_5406.page1.SectionA.SectionAinfo.Parent1.PaddedEntry.PersonalData[1].Row.MaritalStatus",
                    xfaDatasetPath: "$record/IMM_5406/page1/SectionA/SectionAinfo/Parent1/PaddedEntry/PersonalData[1]/Row/MaritalStatus",
                    sourceIndex: 0,
                    valuePath: "marital_status",
                    transformKey: "ircc_marital_status_5406",
                  },
                ],
              },
              metadata: {},
            },
            {
              id: "mapping-client-marriage-in-person",
              formTemplateVersionId: "version-5406",
              questionId: "question-client-marriage-in-person",
              canonicalIdentifier: "client.marriage_ceremony_in_person",
              formatterKey: null,
              mappingJson: {
                xfaPathTemplate: "IMM_5406.page1.SectionA.SectionAinfo.Applicant.PaddedEntry.MarriageInPerson.MarriageInPerson.yesno",
                xfaDatasetPath: "$record/IMM_5406/page1/SectionA/SectionAinfo/Applicant/PaddedEntry/MarriageInPerson/MarriageInPerson/yesno",
                transformKey: "ircc_yes_no_numeric",
              },
              metadata: {},
            },
          ],
          xfaPaths: [],
        },
      ],
    });

    const previewArtifact = result.artifacts.find((artifact) => artifact.outputType === "xfa_dataset_preview");
    expect(previewArtifact?.outputJson).toMatchObject({
      writeCount: 4,
      fieldWrites: expect.arrayContaining([
        expect.objectContaining({
          xfaPathTemplate: "IMM_5406.page1.SectionA.SectionAinfo.Parent1.PaddedEntry.PersonalData[0].Row.FamilyName",
          value: "Sharma",
        }),
        expect.objectContaining({
          xfaPathTemplate: "IMM_5406.page1.SectionA.SectionAinfo.Parent2.PaddedEntry.PersonalData[0].Row.FamilyName",
          value: "Sharma",
        }),
        expect.objectContaining({
          xfaPathTemplate: "IMM_5406.page1.SectionA.SectionAinfo.Parent1.PaddedEntry.PersonalData[1].Row.MaritalStatus",
          value: "5",
        }),
        expect.objectContaining({
          xfaPathTemplate: "IMM_5406.page1.SectionA.SectionAinfo.Applicant.PaddedEntry.MarriageInPerson.MarriageInPerson.yesno",
          value: "1",
        }),
      ]),
    });
  });

  it("supports IMM 1344 coded sponsor and co-signer transforms", () => {
    const result = buildSmartIntakeRenderPreview({
      profile: {
        client: {
          preferred_correspondence_language: "english",
        },
        relationship: {
          sponsorship_relationship_classification: "spouse_outside_canada",
        },
        sponsor: {
          mailing_address_same: true,
          identity_context_1344: {
            sex: "female",
            status_in_canada_detail: "permanent_resident",
            current_name_matches_status_name: true,
          },
          co_signer_details: {
            relationship_to_sponsor: "common_law_partner",
            eligibility_declarations: {
              incarceration: false,
            },
          },
        },
      },
      formVersions: [
        {
          id: "version-1344-verified",
          formTemplateId: "form-1344",
          slug: "imm1344",
          title: "IMM 1344",
          officialFormCode: "IMM 1344",
          versionLabel: "2026-05-08",
          locale: "en",
          activationStatus: "active",
          assetStoragePath: "storage://immigration-form-assets/ircc/imm_1344/2024-09/imm1344e.pdf",
          assetFileName: "imm1344e.pdf",
          assetChecksum: "sha256-demo",
          fieldMappingJson: {},
          formatterBindingsJson: {},
          ruleJson: {},
          samplePayloadJson: {},
          bankRequirements: [
            {
              id: "req-language",
              formTemplateVersionId: "version-1344-verified",
              questionId: "question-language",
              questionVersionId: "question-version-language",
              canonicalIdentifier: "client.preferred_correspondence_language",
              prompt: "Language",
              helpText: null,
              inputType: "select",
              validationJson: { required: true },
              options: [],
              visibilityRuleJson: {},
              requirementRuleJson: {},
              sortOrder: 1,
              metadata: {},
            },
            {
              id: "req-relationship",
              formTemplateVersionId: "version-1344-verified",
              questionId: "question-relationship",
              questionVersionId: "question-version-relationship",
              canonicalIdentifier: "relationship.sponsorship_relationship_classification",
              prompt: "Relationship",
              helpText: null,
              inputType: "select",
              validationJson: { required: true },
              options: [],
              visibilityRuleJson: {},
              requirementRuleJson: {},
              sortOrder: 2,
              metadata: {},
            },
            {
              id: "req-sponsor-context",
              formTemplateVersionId: "version-1344-verified",
              questionId: "question-sponsor-context",
              questionVersionId: "question-version-sponsor-context",
              canonicalIdentifier: "sponsor.identity_context_1344",
              prompt: "Sponsor context",
              helpText: null,
              inputType: "structured",
              validationJson: { required: true },
              options: [],
              visibilityRuleJson: {},
              requirementRuleJson: {},
              sortOrder: 3,
              metadata: {},
            },
            {
              id: "req-mailing-same",
              formTemplateVersionId: "version-1344-verified",
              questionId: "question-mailing-same",
              questionVersionId: "question-version-mailing-same",
              canonicalIdentifier: "sponsor.mailing_address_same",
              prompt: "Mailing same",
              helpText: null,
              inputType: "boolean",
              validationJson: { required: true },
              options: [],
              visibilityRuleJson: {},
              requirementRuleJson: {},
              sortOrder: 4,
              metadata: {},
            },
            {
              id: "req-cosigner",
              formTemplateVersionId: "version-1344-verified",
              questionId: "question-cosigner",
              questionVersionId: "question-version-cosigner",
              canonicalIdentifier: "sponsor.co_signer_details",
              prompt: "Co-signer details",
              helpText: null,
              inputType: "structured",
              validationJson: { required: false },
              options: [],
              visibilityRuleJson: {},
              requirementRuleJson: {},
              sortOrder: 5,
              metadata: {},
            },
          ],
          bankFieldMappings: [
            {
              id: "mapping-language",
              formTemplateVersionId: "version-1344-verified",
              questionId: "question-language",
              canonicalIdentifier: "client.preferred_correspondence_language",
              formatterKey: null,
              mappingJson: {
                xfaPathTemplate: "form1.Part1.SponsorDetails.genDetails.q2.LangPref",
                xfaDatasetPath: "$record/form1/Part1/SponsorDetails/genDetails/q2/LangPref",
                transformKey: "ircc_language_preference_code",
              },
              metadata: {},
            },
            {
              id: "mapping-relationship",
              formTemplateVersionId: "version-1344-verified",
              questionId: "question-relationship",
              canonicalIdentifier: "relationship.sponsorship_relationship_classification",
              formatterKey: null,
              mappingJson: {
                xfaPathTemplate: "form1.Part1.SponsorDetails.genDetails.q5New.Relationship",
                xfaDatasetPath: "$record/form1/Part1/SponsorDetails/genDetails/q5New/Relationship",
                transformKey: "ircc_sponsor_relationship_1344",
              },
              metadata: {},
            },
            {
              id: "mapping-sponsor-context",
              formTemplateVersionId: "version-1344-verified",
              questionId: "question-sponsor-context",
              canonicalIdentifier: "sponsor.identity_context_1344",
              formatterKey: null,
              mappingJson: {
                bindings: [
                  {
                    xfaPathTemplate: "form1.Part1.SponsorDetails.q3-4-5.sex.Sex",
                    xfaDatasetPath: "$record/form1/Part1/SponsorDetails/q3-4-5/sex/Sex",
                    valuePath: "sex",
                    transformKey: "ircc_sex_marker_1344",
                  },
                  {
                    xfaPathTemplate: "form1.Part1.SponsorDetails.q6New.StatusInCan",
                    xfaDatasetPath: "$record/form1/Part1/SponsorDetails/q6New/StatusInCan",
                    valuePath: "status_in_canada_detail",
                    transformKey: "ircc_status_in_canada_1344",
                  },
                  {
                    xfaPathTemplate: "form1.Part1.SponsorDetails.q7cNew.SameNameInd",
                    xfaDatasetPath: "$record/form1/Part1/SponsorDetails/q7cNew/SameNameInd",
                    valuePath: "current_name_matches_status_name",
                    transformKey: "ircc_yes_no_yn",
                  },
                ],
              },
              metadata: {},
            },
            {
              id: "mapping-mailing-same",
              formTemplateVersionId: "version-1344-verified",
              questionId: "question-mailing-same",
              canonicalIdentifier: "sponsor.mailing_address_same",
              formatterKey: null,
              mappingJson: {
                xfaPathTemplate: "form1.Part1.SponsorContactInfo.q2.SameAsMailingIndicator",
                xfaDatasetPath: "$record/form1/Part1/SponsorContactInfo/q2/SameAsMailingIndicator",
                transformKey: "ircc_yes_no_yn",
              },
              metadata: {},
            },
            {
              id: "mapping-cosigner",
              formTemplateVersionId: "version-1344-verified",
              questionId: "question-cosigner",
              canonicalIdentifier: "sponsor.co_signer_details",
              formatterKey: null,
              mappingJson: {
                bindings: [
                  {
                    xfaPathTemplate: "form1.Part1.CoSigner.CosignDetails.q8New.a-b-c.Rel2Sponsor",
                    xfaDatasetPath: "$record/form1/Part1/CoSigner/CosignDetails/q8New/a-b-c/Rel2Sponsor",
                    valuePath: "relationship_to_sponsor",
                    transformKey: "ircc_cosigner_relationship_1344",
                  },
                  {
                    xfaPathTemplate: "form1.Part1.CoSigner.CosignEA.q13.JailInd",
                    xfaDatasetPath: "$record/form1/Part1/CoSigner/CosignEA/q13/JailInd",
                    valuePath: "eligibility_declarations.incarceration",
                    transformKey: "ircc_yes_no_yn",
                  },
                ],
              },
              metadata: {},
            },
          ],
          xfaPaths: [],
        },
      ],
    });

    const previewArtifact = result.artifacts.find((artifact) => artifact.outputType === "xfa_dataset_preview");
    expect(previewArtifact?.outputJson).toMatchObject({
      writeCount: 8,
      fieldWrites: expect.arrayContaining([
        expect.objectContaining({
          xfaPathTemplate: "form1.Part1.SponsorDetails.genDetails.q2.LangPref",
          value: "01",
        }),
        expect.objectContaining({
          xfaPathTemplate: "form1.Part1.SponsorDetails.genDetails.q5New.Relationship",
          value: "11",
        }),
        expect.objectContaining({
          xfaPathTemplate: "form1.Part1.SponsorDetails.q3-4-5.sex.Sex",
          value: "Female",
        }),
        expect.objectContaining({
          xfaPathTemplate: "form1.Part1.SponsorDetails.q6New.StatusInCan",
          value: "4",
        }),
        expect.objectContaining({
          xfaPathTemplate: "form1.Part1.SponsorDetails.q7cNew.SameNameInd",
          value: "Y",
        }),
        expect.objectContaining({
          xfaPathTemplate: "form1.Part1.SponsorContactInfo.q2.SameAsMailingIndicator",
          value: "Y",
        }),
        expect.objectContaining({
          xfaPathTemplate: "form1.Part1.CoSigner.CosignDetails.q8New.a-b-c.Rel2Sponsor",
          value: "01",
        }),
        expect.objectContaining({
          xfaPathTemplate: "form1.Part1.CoSigner.CosignEA.q13.JailInd",
          value: "N",
        }),
      ]),
    });
  });
});
