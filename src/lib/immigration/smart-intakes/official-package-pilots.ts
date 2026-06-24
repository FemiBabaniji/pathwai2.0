import type { OfficialImmigrationFormPackage } from "./official-form-packages";
import {
  buildBinding,
  buildBindingGroup,
  buildMappedRequirement,
  buildPilotXfaPath,
  LANGUAGE_OPTIONS,
  MARITAL_STATUS_OPTIONS,
  YES_NO_OPTIONS,
} from "./official-package-helpers";

const IMM_1344_PACKAGE_KEY = "ircc_imm1344_2024_09_01";
const IMM_5406_PACKAGE_KEY = "ircc_imm5406_2025_04_01";
const IMM_5707_PACKAGE_KEY = "ircc_imm5707_2023_01_01";

function buildVerifiedXfaPath(args: Parameters<typeof buildPilotXfaPath>[0]) {
  return buildPilotXfaPath({
    ...args,
    verificationStatus: "verified",
  });
}
const IMM_1344_SPONSORSHIP_RELATIONSHIP_OPTIONS = [
  { id: "spouse_outside_canada", label: "Spouse living outside Canada" },
  { id: "spouse_in_canada", label: "Spouse living in Canada" },
  { id: "spouse_in_canada_family_class", label: "Spouse living in Canada - Applying under Family Class" },
  { id: "common_law_outside_canada", label: "Common-law partner living outside Canada" },
  { id: "common_law_in_canada", label: "Common-law partner living in Canada" },
  { id: "conjugal_partner_outside_canada", label: "Conjugal partner outside Canada" },
] as const;

const IMM_1344_STATUS_DETAIL_OPTIONS = [
  { id: "citizen_by_birth", label: "Canadian citizen by birth" },
  { id: "citizen_by_descent", label: "Canadian citizen by descent" },
  { id: "naturalized_citizen", label: "Naturalized Canadian citizen" },
  { id: "permanent_resident", label: "Permanent resident" },
  { id: "registered_indian", label: "Status Indian" },
] as const;

const IMM_1344_SEX_OPTIONS = [
  { id: "male", label: "Male" },
  { id: "female", label: "Female" },
  { id: "unknown", label: "Unknown" },
  { id: "unspecified", label: "Unspecified" },
] as const;

const IMM_1344_COSIGNER_RELATIONSHIP_OPTIONS = [
  { id: "spouse", label: "Spouse" },
  { id: "common_law_partner", label: "Common-law partner" },
  { id: "other", label: "Other" },
] as const;

export const IMM_1344_OFFICIAL_PACKAGE: OfficialImmigrationFormPackage = {
  key: IMM_1344_PACKAGE_KEY,
  slug: "imm1344",
  officialFormCode: "IMM 1344",
  title: "Application to Sponsor, Sponsorship Agreement and Undertaking",
  versionLabel: "ircc-2024-09-xfa",
  effectiveDate: "2024-09-01",
  sourceUrl: "https://www.canada.ca/content/dam/ircc/documents/pdf/english/kits/forms/imm1344/01-09-2024/imm1344e.pdf",
  answerScopeStrategy: "matter_family",
  preferredPdfAdapter: "python-pikepdf-xfa",
  verificationStage: "verified",
  generationCapabilities: {
    workflowKind: "xfa_dataset_pdf",
    supportsAutomatedPdfGeneration: true,
    requiresValidationWorkflow: false,
    requires2dBarcode: false,
    requiresManualSignature: true,
    requiresPortalSubmission: false,
    notes: [
      "Verified for the current spouse or common-law sponsorship workflow modeled in the bank.",
      "Rare co-signer prior-union edge fields still need operator review if a co-signer is present and has a prior marriage history.",
    ],
  },
  assetFileName: "imm1344e.pdf",
  assetStoragePath: "storage://immigration-form-assets/ircc/imm_1344/2024-09/imm1344e.pdf",
  requirements: [
    buildMappedRequirement({
      packageKey: IMM_1344_PACKAGE_KEY,
      canonicalPath: "client.preferred_correspondence_language",
      prompt: "Which language should IRCC use when corresponding with the principal applicant?",
      helpText: "Use English or French exactly as the applicant wants official correspondence to arrive.",
      inputType: "select",
      validationJson: { required: true },
      options: LANGUAGE_OPTIONS,
      sortOrder: 11,
      mappingJson: buildBindingGroup([
        buildBinding({
          xfaPathTemplate: "form1.Part1.SponsorDetails.genDetails.q2.LangPref",
          transformKey: "ircc_language_preference_code",
        }),
      ]),
    }),
    buildMappedRequirement({
      packageKey: IMM_1344_PACKAGE_KEY,
      canonicalPath: "client.family_name",
      prompt: "What is the principal applicant's family name?",
      helpText: "Match the principal applicant's passport spelling exactly.",
      inputType: "text",
      validationJson: { required: true, maxLength: 50 },
      sortOrder: 12,
      mappingJson: buildBindingGroup([
        buildBinding({
          xfaPathTemplate: "form1.Part1.SponsorDetails.genDetails.q4.PAFamilyName",
        }),
        buildBinding({
          xfaPathTemplate: "form1.Part1.SponsorDetails.q8New.c.FamilyName",
        }),
      ]),
    }),
    buildMappedRequirement({
      packageKey: IMM_1344_PACKAGE_KEY,
      canonicalPath: "client.given_names",
      prompt: "What are the principal applicant's given names?",
      helpText: "Include first and middle names exactly as shown on the principal applicant's passport.",
      inputType: "text",
      validationJson: { required: false, maxLength: 50 },
      sortOrder: 13,
      mappingJson: buildBindingGroup([
        buildBinding({
          xfaPathTemplate: "form1.Part1.SponsorDetails.genDetails.q4.PAGivenName",
        }),
        buildBinding({
          xfaPathTemplate: "form1.Part1.SponsorDetails.q8New.c.GivenName",
        }),
      ]),
    }),
    buildMappedRequirement({
      packageKey: IMM_1344_PACKAGE_KEY,
      canonicalPath: "client.dob",
      prompt: "What is the principal applicant's date of birth?",
      helpText: "Enter the principal applicant's date of birth exactly as shown on the passport.",
      inputType: "date",
      validationJson: { required: true },
      sortOrder: 14,
      mappingJson: buildBindingGroup([
        buildBinding({
          xfaPathTemplate: "form1.Part1.SponsorDetails.genDetails.PADOB.DOBYear",
          transformKey: "ircc_date_year",
        }),
        buildBinding({
          xfaPathTemplate: "form1.Part1.SponsorDetails.genDetails.PADOB.DOBMonth",
          transformKey: "ircc_date_month",
        }),
        buildBinding({
          xfaPathTemplate: "form1.Part1.SponsorDetails.genDetails.PADOB.DOBDay",
          transformKey: "ircc_date_day",
        }),
      ]),
    }),
    buildMappedRequirement({
      packageKey: IMM_1344_PACKAGE_KEY,
      canonicalPath: "relationship.sponsorship_relationship_classification",
      prompt: "How is the sponsor related to the principal applicant on IMM 1344?",
      helpText: "Use the exact spouse or common-law sponsorship class that matches how the package will be filed.",
      inputType: "select",
      validationJson: { required: true },
      options: IMM_1344_SPONSORSHIP_RELATIONSHIP_OPTIONS,
      sortOrder: 20,
      mappingJson: buildBindingGroup([
        buildBinding({
          xfaPathTemplate: "form1.Part1.SponsorDetails.genDetails.q5New.Relationship",
          transformKey: "ircc_sponsor_relationship_1344",
        }),
      ]),
    }),
    buildMappedRequirement({
      packageKey: IMM_1344_PACKAGE_KEY,
      canonicalPath: "client.marital_status",
      prompt: "What is the current marital status of the sponsor and principal applicant?",
      helpText: "For the spouse or common-law workflow, this should match the relationship being sponsored.",
      inputType: "select",
      validationJson: { required: true },
      options: MARITAL_STATUS_OPTIONS,
      sortOrder: 21,
      mappingJson: buildBindingGroup([
        buildBinding({
          xfaPathTemplate: "form1.Part1.SponsorDetails.q8New.a-b.MaritalStatus",
          transformKey: "ircc_marital_status",
        }),
      ]),
    }),
    buildMappedRequirement({
      packageKey: IMM_1344_PACKAGE_KEY,
      canonicalPath: "client.marriage_date",
      prompt: "What is the date of the marriage or the start of continuous common-law cohabitation?",
      helpText: "Use the legal marriage date or the date continuous common-law cohabitation began, depending on the case.",
      inputType: "date",
      validationJson: { required: false },
      sortOrder: 22,
      mappingJson: buildBindingGroup([
        buildBinding({
          xfaPathTemplate: "form1.Part1.SponsorDetails.genDetails.q5New.RelationFrom",
          transformKey: "ircc_date",
        }),
        buildBinding({
          xfaPathTemplate: "form1.Part1.SponsorDetails.q8New.a-b.DateOfMarriage",
          transformKey: "ircc_date",
        }),
        buildBinding({
          xfaPathTemplate: "form1.Part1.SponsorDetails.q8New.a-b.MarriageDate.FromYr",
          transformKey: "ircc_date_year",
        }),
        buildBinding({
          xfaPathTemplate: "form1.Part1.SponsorDetails.q8New.a-b.MarriageDate.FromMM",
          transformKey: "ircc_date_month",
        }),
        buildBinding({
          xfaPathTemplate: "form1.Part1.SponsorDetails.q8New.a-b.MarriageDate.FromDD",
          transformKey: "ircc_date_day",
        }),
      ]),
    }),
    buildMappedRequirement({
      packageKey: IMM_1344_PACKAGE_KEY,
      canonicalPath: "sponsor.full_name",
      prompt: "What is the sponsor's full legal name?",
      helpText: "Use the sponsor's Canadian identity documents or passport spelling.",
      inputType: "text",
      validationJson: { required: true },
      sortOrder: 101,
      mappingJson: buildBindingGroup([
        buildBinding({
          xfaPathTemplate: "form1.Part1.SponsorDetails.q1.FamilyName",
          transformKey: "split_full_name_family",
        }),
        buildBinding({
          xfaPathTemplate: "form1.Part1.SponsorDetails.q1.GivenName",
          transformKey: "split_full_name_given",
        }),
      ]),
    }),
    buildMappedRequirement({
      packageKey: IMM_1344_PACKAGE_KEY,
      canonicalPath: "sponsor.dob",
      prompt: "What is the sponsor's date of birth?",
      helpText: "Enter the sponsor's date of birth exactly as shown on their Canadian identity documents.",
      inputType: "date",
      validationJson: { required: true },
      sortOrder: 102,
      mappingJson: buildBindingGroup([
        buildBinding({
          xfaPathTemplate: "form1.Part1.SponsorDetails.q3-4-5.dob.DOBYear",
          transformKey: "ircc_date_year",
        }),
        buildBinding({
          xfaPathTemplate: "form1.Part1.SponsorDetails.q3-4-5.dob.DOBMonth",
          transformKey: "ircc_date_month",
        }),
        buildBinding({
          xfaPathTemplate: "form1.Part1.SponsorDetails.q3-4-5.dob.DOBDay",
          transformKey: "ircc_date_day",
        }),
      ]),
    }),
    buildMappedRequirement({
      packageKey: IMM_1344_PACKAGE_KEY,
      canonicalPath: "sponsor.identity_context_1344",
      prompt: "What sponsor-only identity and status facts does IMM 1344 need?",
      helpText: "Capture the sponsor's sex marker, place of birth, detailed Canadian status, whether their current name matches the name they held when they got that status, and any prior-marriage disclosure needed for the form.",
      inputType: "structured",
      validationJson: {
        required: true,
        structuredKeys: [
          "proceed_if_ineligible",
          "sex",
          "city_of_birth",
          "country_of_birth",
          "status_in_canada_detail",
          "status_obtained_date",
          "current_name_matches_status_name",
          "full_name_at_status_obtained",
          "previously_married",
          "previous_spouse_full_name",
        ],
      },
      sortOrder: 103,
      mappingJson: buildBindingGroup([
        buildBinding({
          xfaPathTemplate: "form1.Part1.SponsorDetails.genDetails.q1.Proceed",
          valuePath: "proceed_if_ineligible",
          transformKey: "ircc_yes_no_yn",
        }),
        buildBinding({
          xfaPathTemplate: "form1.Part1.SponsorDetails.q3-4-5.sex.Sex",
          valuePath: "sex",
          transformKey: "ircc_sex_marker_1344",
        }),
        buildBinding({
          xfaPathTemplate: "form1.Part1.SponsorDetails.q3-4-5.pob.PlaceBirthCity",
          valuePath: "city_of_birth",
        }),
        buildBinding({
          xfaPathTemplate: "form1.Part1.SponsorDetails.q3-4-5.pob.PlaceBirthCountry",
          valuePath: "country_of_birth",
        }),
        buildBinding({
          xfaPathTemplate: "form1.Part1.SponsorDetails.q6New.StatusInCan",
          valuePath: "status_in_canada_detail",
          transformKey: "ircc_status_in_canada_1344",
        }),
        buildBinding({
          xfaPathTemplate: "form1.Part1.SponsorDetails.q7New.DateStatInCan",
          valuePath: "status_obtained_date",
          transformKey: "ircc_date",
        }),
        buildBinding({
          xfaPathTemplate: "form1.Part1.SponsorDetails.q7New.StatusDates.FromYr",
          valuePath: "status_obtained_date",
          transformKey: "ircc_date_year",
        }),
        buildBinding({
          xfaPathTemplate: "form1.Part1.SponsorDetails.q7New.StatusDates.FromMM",
          valuePath: "status_obtained_date",
          transformKey: "ircc_date_month",
        }),
        buildBinding({
          xfaPathTemplate: "form1.Part1.SponsorDetails.q7New.StatusDates.FromDD",
          valuePath: "status_obtained_date",
          transformKey: "ircc_date_day",
        }),
        buildBinding({
          xfaPathTemplate: "form1.Part1.SponsorDetails.q7cNew.SameNameInd",
          valuePath: "current_name_matches_status_name",
          transformKey: "ircc_yes_no_yn",
        }),
        buildBinding({
          xfaPathTemplate: "form1.Part1.SponsorDetails.q7cNew.FamilyName",
          valuePath: "full_name_at_status_obtained",
          transformKey: "split_full_name_family",
        }),
        buildBinding({
          xfaPathTemplate: "form1.Part1.SponsorDetails.q7cNew.GivenName",
          valuePath: "full_name_at_status_obtained",
          transformKey: "split_full_name_given",
        }),
        buildBinding({
          xfaPathTemplate: "form1.Part1.SponsorDetails.q9New.fullname.PrevMarriedIndicator",
          valuePath: "previously_married",
          transformKey: "ircc_yes_no_yn",
        }),
        buildBinding({
          xfaPathTemplate: "form1.Part1.SponsorDetails.q9New.fullname.PMFamilyName",
          valuePath: "previous_spouse_full_name",
          transformKey: "split_full_name_family",
        }),
        buildBinding({
          xfaPathTemplate: "form1.Part1.SponsorDetails.q9New.fullname.PMGivenName",
          valuePath: "previous_spouse_full_name",
          transformKey: "split_full_name_given",
        }),
      ]),
    }),
    buildMappedRequirement({
      packageKey: IMM_1344_PACKAGE_KEY,
      canonicalPath: "sponsor.uci",
      prompt: "What is the sponsor's IRCC UCI, if they have one?",
      helpText: "Use the sponsor's prior IRCC correspondence if a UCI already exists.",
      inputType: "text",
      validationJson: { required: false, pattern: "^\\d{4}-?\\d{4,6}$" },
      sortOrder: 104,
      mappingJson: buildBindingGroup([
        buildBinding({
          xfaPathTemplate: "form1.Part1.SponsorDetails.q7New.UCI",
        }),
      ]),
    }),
    buildMappedRequirement({
      packageKey: IMM_1344_PACKAGE_KEY,
      canonicalPath: "sponsor.mailing_address_same",
      prompt: "Is the sponsor's mailing address the same as their residential address?",
      helpText: "If yes, repeat the same address in the mailing-address fields so the printed PDF stays complete.",
      inputType: "boolean",
      validationJson: { required: true },
      options: YES_NO_OPTIONS,
      sortOrder: 105,
      mappingJson: buildBindingGroup([
        buildBinding({
          xfaPathTemplate: "form1.Part1.SponsorContactInfo.q2.SameAsMailingIndicator",
          transformKey: "ircc_yes_no_yn",
        }),
      ]),
    }),
    buildMappedRequirement({
      packageKey: IMM_1344_PACKAGE_KEY,
      canonicalPath: "sponsor.mailing_address",
      prompt: "What mailing address should IRCC use for the sponsor?",
      helpText: "If it matches the residential address, repeat the same address here.",
      inputType: "structured",
      validationJson: {
        required: true,
        structuredKeys: ["po_box", "unit", "street_number", "street_name", "city", "province_state", "postal_code", "district", "country"],
      },
      sortOrder: 106,
      mappingJson: buildBindingGroup([
        buildBinding({
          xfaPathTemplate: "form1.Part1.SponsorContactInfo.q1.AddressRow1.POBox",
          valuePath: "po_box",
        }),
        buildBinding({
          xfaPathTemplate: "form1.Part1.SponsorContactInfo.q1.AddressRow1.AptUnit",
          valuePath: "unit",
        }),
        buildBinding({
          xfaPathTemplate: "form1.Part1.SponsorContactInfo.q1.AddressRow1.StreetNum",
          valuePath: "street_number",
        }),
        buildBinding({
          xfaPathTemplate: "form1.Part1.SponsorContactInfo.q1.AddressRow1.Streetname",
          valuePath: "street_name",
        }),
        buildBinding({
          xfaPathTemplate: "form1.Part1.SponsorContactInfo.q1.AddressRow2.CityTown",
          valuePath: "city",
        }),
        buildBinding({
          xfaPathTemplate: "form1.Part1.SponsorContactInfo.q1.AddressRow2.Country",
          valuePath: "country",
        }),
        buildBinding({
          xfaPathTemplate: "form1.Part1.SponsorContactInfo.q1.AddressRow2.ProvinceState",
          valuePath: "province_state",
        }),
        buildBinding({
          xfaPathTemplate: "form1.Part1.SponsorContactInfo.q1.AddressRow2.PostalCode",
          valuePath: "postal_code",
        }),
        buildBinding({
          xfaPathTemplate: "form1.Part1.SponsorContactInfo.q1.AddressRow2.District",
          valuePath: "district",
        }),
      ]),
    }),
    buildMappedRequirement({
      packageKey: IMM_1344_PACKAGE_KEY,
      canonicalPath: "sponsor.address",
      prompt: "What is the sponsor's current residential address?",
      helpText: "Use the sponsor's current residential address in Canada.",
      inputType: "structured",
      validationJson: {
        required: true,
        structuredKeys: ["unit", "street_number", "street_name", "city", "province_state", "postal_code", "district", "country"],
      },
      sortOrder: 107,
      mappingJson: buildBindingGroup([
        buildBinding({
          xfaPathTemplate: "form1.Part1.SponsorContactInfo.q2.ResidentialAddressRow1.AptUnit",
          valuePath: "unit",
        }),
        buildBinding({
          xfaPathTemplate: "form1.Part1.SponsorContactInfo.q2.ResidentialAddressRow1.StreetNum",
          valuePath: "street_number",
        }),
        buildBinding({
          xfaPathTemplate: "form1.Part1.SponsorContactInfo.q2.ResidentialAddressRow1.Streetname",
          valuePath: "street_name",
        }),
        buildBinding({
          xfaPathTemplate: "form1.Part1.SponsorContactInfo.q2.ResidentialAddressRow1.CityTown",
          valuePath: "city",
        }),
        buildBinding({
          xfaPathTemplate: "form1.Part1.SponsorContactInfo.q2.ResidentialAddressRow2.Country",
          valuePath: "country",
        }),
        buildBinding({
          xfaPathTemplate: "form1.Part1.SponsorContactInfo.q2.ResidentialAddressRow2.ProvinceState",
          valuePath: "province_state",
        }),
        buildBinding({
          xfaPathTemplate: "form1.Part1.SponsorContactInfo.q2.ResidentialAddressRow2.PostalCode",
          valuePath: "postal_code",
        }),
        buildBinding({
          xfaPathTemplate: "form1.Part1.SponsorContactInfo.q2.ResidentialAddressRow2.District",
          valuePath: "district",
        }),
      ]),
    }),
    buildMappedRequirement({
      packageKey: IMM_1344_PACKAGE_KEY,
      canonicalPath: "sponsor.email",
      prompt: "What is the sponsor's email address?",
      helpText: "Use an address the sponsor checks regularly for IRCC correspondence.",
      inputType: "text",
      validationJson: { required: true },
      sortOrder: 108,
      mappingJson: buildBindingGroup([
        buildBinding({
          xfaPathTemplate: "form1.Part1.SponsorContactInfo.q5-6.Email.Email",
        }),
      ]),
    }),
    buildMappedRequirement({
      packageKey: IMM_1344_PACKAGE_KEY,
      canonicalPath: "sponsor.phone",
      prompt: "What is the sponsor's primary phone number?",
      helpText: "Use the number the sponsor can answer if IRCC needs to reach them directly.",
      inputType: "text",
      validationJson: { required: false },
      sortOrder: 109,
      mappingJson: buildBindingGroup([
        buildBinding({
          xfaPathTemplate: "form1.Part1.SponsorContactInfo.q3-4.Phone.ActualNumber",
        }),
      ]),
    }),
    buildMappedRequirement({
      packageKey: IMM_1344_PACKAGE_KEY,
      canonicalPath: "sponsor.eligibility_declarations",
      prompt: "What sponsor eligibility declarations do we need for IMM 1344?",
      helpText: "Answer each sponsor-eligibility declaration exactly as it will appear on IMM 1344, including any detail IRCC needs if an answer is yes.",
      inputType: "structured",
      validationJson: {
        required: true,
        structuredKeys: [
          "age_confirmed",
          "eligible_status_confirmed",
          "relationship_is_spouse_or_partner",
          "residing_in_canada",
          "previously_sponsored_spouse_or_partner",
          "pending_previous_undertaking",
          "social_assistance",
          "bankruptcy",
          "previous_social_assistance_default",
          "undertaking_default",
          "intends_to_live_in_canada",
          "late_support_payments",
          "incarceration",
          "sexual_offence",
          "support_payment_default",
          "citizenship_revocation",
          "inadmissible",
          "subject_to_act_of_parliament",
          "details_if_yes",
        ],
      },
      sortOrder: 110,
      mappingJson: buildBindingGroup([
        buildBinding({
          xfaPathTemplate: "form1.Part1.SponsorEA.q1.Over18Ind",
          valuePath: "age_confirmed",
          transformKey: "ircc_yes_no_yn",
        }),
        buildBinding({
          xfaPathTemplate: "form1.Part1.SponsorEA.q2.CanCitzInd",
          valuePath: "eligible_status_confirmed",
          transformKey: "ircc_yes_no_yn",
        }),
        buildBinding({
          xfaPathTemplate: "form1.Part1.SponsorEA.q3.SpouseCLInd",
          valuePath: "relationship_is_spouse_or_partner",
          transformKey: "ircc_yes_no_yn",
        }),
        buildBinding({
          xfaPathTemplate: "form1.Part1.SponsorEA.q4.ResideCanInd",
          valuePath: "residing_in_canada",
          transformKey: "ircc_yes_no_yn",
        }),
        buildBinding({
          xfaPathTemplate: "form1.Part1.SponsorEA.q5.PrevSponsored",
          valuePath: "previously_sponsored_spouse_or_partner",
          transformKey: "ircc_yes_no_yn",
        }),
        buildBinding({
          xfaPathTemplate: "form1.Part1.SponsorEA.q6.PrevAppInd",
          valuePath: "pending_previous_undertaking",
          transformKey: "ircc_yes_no_yn",
        }),
        buildBinding({
          xfaPathTemplate: "form1.Part1.SponsorEA.q7.SocialAssistInd",
          valuePath: "social_assistance",
          transformKey: "ircc_yes_no_yn",
        }),
        buildBinding({
          xfaPathTemplate: "form1.Part1.SponsorEA.q8.BankruptInd",
          valuePath: "bankruptcy",
          transformKey: "ircc_yes_no_yn",
        }),
        buildBinding({
          xfaPathTemplate: "form1.Part1.SponsorEA.q9.PrevSocialInd",
          valuePath: "previous_social_assistance_default",
          transformKey: "ircc_yes_no_yn",
        }),
        buildBinding({
          xfaPathTemplate: "form1.Part1.SponsorEA.q10.UndertakeInd",
          valuePath: "undertaking_default",
          transformKey: "ircc_yes_no_yn",
        }),
        buildBinding({
          xfaPathTemplate: "form1.Part1.SponsorEA.q11.LeaveCanInd",
          valuePath: "intends_to_live_in_canada",
          transformKey: "ircc_yes_no_yn",
        }),
        buildBinding({
          xfaPathTemplate: "form1.Part1.SponsorEA.q12.LatePayInd",
          valuePath: "late_support_payments",
          transformKey: "ircc_yes_no_yn",
        }),
        buildBinding({
          xfaPathTemplate: "form1.Part1.SponsorEA.q13.JailInd",
          valuePath: "incarceration",
          transformKey: "ircc_yes_no_yn",
        }),
        buildBinding({
          xfaPathTemplate: "form1.Part1.SponsorEA.q14.SexOffInd",
          valuePath: "sexual_offence",
          transformKey: "ircc_yes_no_yn",
        }),
        buildBinding({
          xfaPathTemplate: "form1.Part1.SponsorEA.q15.SupportPayInd",
          valuePath: "support_payment_default",
          transformKey: "ircc_yes_no_yn",
        }),
        buildBinding({
          xfaPathTemplate: "form1.Part1.SponsorEA.q16.RevokeCitzInd",
          valuePath: "citizenship_revocation",
          transformKey: "ircc_yes_no_yn",
        }),
        buildBinding({
          xfaPathTemplate: "form1.Part1.SponsorEA.q17.InadmissibleInd",
          valuePath: "inadmissible",
          transformKey: "ircc_yes_no_yn",
        }),
        buildBinding({
          xfaPathTemplate: "form1.Part1.SponsorEA.q18.ActParlimentInd",
          valuePath: "subject_to_act_of_parliament",
          transformKey: "ircc_yes_no_yn",
        }),
        buildBinding({
          xfaPathTemplate: "form1.Part1.SponsorEA.IfYesDetails.Details",
          valuePath: "details_if_yes",
        }),
      ]),
    }),
    buildMappedRequirement({
      packageKey: IMM_1344_PACKAGE_KEY,
      canonicalPath: "sponsor.co_signer_details",
      prompt: "If there is a co-signer, what co-signer details do we need for IMM 1344?",
      helpText: "Capture the co-signer flag first. If a co-signer is included, fill in their identity, status, phone, email, residency declarations, and the co-signer eligibility declarations used on IMM 1344.",
      inputType: "structured",
      validationJson: {
        required: false,
        structuredKeys: [
          "has_co_signer",
          "full_name",
          "sex",
          "dob",
          "city_of_birth",
          "country_of_birth",
          "status_in_canada_detail",
          "uci",
          "status_obtained_date",
          "current_name_matches_status_name",
          "full_name_at_status_obtained",
          "relationship_to_sponsor",
          "other_relationship_detail",
          "marital_status",
          "marital_status_date",
          "current_spouse_full_name",
          "previously_married",
          "previous_spouse_full_name",
          "phone",
          "email",
          "lives_in_quebec",
          "lives_outside_canada",
          "eligibility_declarations",
        ],
      },
      sortOrder: 111,
      mappingJson: buildBindingGroup([
        buildBinding({
          xfaPathTemplate: "form1.Part1.SponsorDetails.genDetails.q3.CoSignerInd",
          valuePath: "has_co_signer",
          transformKey: "ircc_yes_no_yn",
        }),
        buildBinding({
          xfaPathTemplate: "form1.Part1.CoSigner.CosignDetails.q1.FamilyName",
          valuePath: "full_name",
          transformKey: "split_full_name_family",
        }),
        buildBinding({
          xfaPathTemplate: "form1.Part1.CoSigner.CosignDetails.q1.GivenName",
          valuePath: "full_name",
          transformKey: "split_full_name_given",
        }),
        buildBinding({
          xfaPathTemplate: "form1.Part1.CoSigner.CosignDetails.q3-4-5.sex.Sex",
          valuePath: "sex",
          transformKey: "ircc_sex_marker_1344",
        }),
        buildBinding({
          xfaPathTemplate: "form1.Part1.CoSigner.CosignDetails.q3-4-5.dob.DOBYear",
          valuePath: "dob",
          transformKey: "ircc_date_year",
        }),
        buildBinding({
          xfaPathTemplate: "form1.Part1.CoSigner.CosignDetails.q3-4-5.dob.DOBMonth",
          valuePath: "dob",
          transformKey: "ircc_date_month",
        }),
        buildBinding({
          xfaPathTemplate: "form1.Part1.CoSigner.CosignDetails.q3-4-5.dob.DOBDay",
          valuePath: "dob",
          transformKey: "ircc_date_day",
        }),
        buildBinding({
          xfaPathTemplate: "form1.Part1.CoSigner.CosignDetails.q3-4-5.pob.PlaceBirthCity",
          valuePath: "city_of_birth",
        }),
        buildBinding({
          xfaPathTemplate: "form1.Part1.CoSigner.CosignDetails.q3-4-5.pob.PlaceBirthCountry",
          valuePath: "country_of_birth",
        }),
        buildBinding({
          xfaPathTemplate: "form1.Part1.CoSigner.CosignDetails.q6New.StatusInCan",
          valuePath: "status_in_canada_detail",
          transformKey: "ircc_status_in_canada_1344",
        }),
        buildBinding({
          xfaPathTemplate: "form1.Part1.CoSigner.CosignDetails.q7New.UCI",
          valuePath: "uci",
        }),
        buildBinding({
          xfaPathTemplate: "form1.Part1.CoSigner.CosignDetails.q7New.DateStatInCan",
          valuePath: "status_obtained_date",
          transformKey: "ircc_date",
        }),
        buildBinding({
          xfaPathTemplate: "form1.Part1.CoSigner.CosignDetails.q7New.StatusDates.FromYr",
          valuePath: "status_obtained_date",
          transformKey: "ircc_date_year",
        }),
        buildBinding({
          xfaPathTemplate: "form1.Part1.CoSigner.CosignDetails.q7New.StatusDates.FromMM",
          valuePath: "status_obtained_date",
          transformKey: "ircc_date_month",
        }),
        buildBinding({
          xfaPathTemplate: "form1.Part1.CoSigner.CosignDetails.q7New.StatusDates.FromDD",
          valuePath: "status_obtained_date",
          transformKey: "ircc_date_day",
        }),
        buildBinding({
          xfaPathTemplate: "form1.Part1.CoSigner.CosignDetails.q7cNew.SameNameInd",
          valuePath: "current_name_matches_status_name",
          transformKey: "ircc_yes_no_yn",
        }),
        buildBinding({
          xfaPathTemplate: "form1.Part1.CoSigner.CosignDetails.q7cNew.FamilyName",
          valuePath: "full_name_at_status_obtained",
          transformKey: "split_full_name_family",
        }),
        buildBinding({
          xfaPathTemplate: "form1.Part1.CoSigner.CosignDetails.q7cNew.GivenName",
          valuePath: "full_name_at_status_obtained",
          transformKey: "split_full_name_given",
        }),
        buildBinding({
          xfaPathTemplate: "form1.Part1.CoSigner.CosignDetails.q8New.a-b-c.Rel2Sponsor",
          valuePath: "relationship_to_sponsor",
          transformKey: "ircc_cosigner_relationship_1344",
        }),
        buildBinding({
          xfaPathTemplate: "form1.Part1.CoSigner.CosignDetails.q8New.a-b-c.Other",
          valuePath: "other_relationship_detail",
        }),
        buildBinding({
          xfaPathTemplate: "form1.Part1.CoSigner.CosignDetails.q8New.a-b-c.MaritalStatusNew",
          valuePath: "marital_status",
          transformKey: "ircc_marital_status",
        }),
        buildBinding({
          xfaPathTemplate: "form1.Part1.CoSigner.CosignDetails.q8New.d.DateOfMarriage",
          valuePath: "marital_status_date",
          transformKey: "ircc_date",
        }),
        buildBinding({
          xfaPathTemplate: "form1.Part1.CoSigner.CosignDetails.q8New.d.MarriageDate.FromYr",
          valuePath: "marital_status_date",
          transformKey: "ircc_date_year",
        }),
        buildBinding({
          xfaPathTemplate: "form1.Part1.CoSigner.CosignDetails.q8New.d.MarriageDate.FromMM",
          valuePath: "marital_status_date",
          transformKey: "ircc_date_month",
        }),
        buildBinding({
          xfaPathTemplate: "form1.Part1.CoSigner.CosignDetails.q8New.d.MarriageDate.FromDD",
          valuePath: "marital_status_date",
          transformKey: "ircc_date_day",
        }),
        buildBinding({
          xfaPathTemplate: "form1.Part1.CoSigner.CosignDetails.q8New.e.FamilyName",
          valuePath: "current_spouse_full_name",
          transformKey: "split_full_name_family",
        }),
        buildBinding({
          xfaPathTemplate: "form1.Part1.CoSigner.CosignDetails.q8New.e.GivenName",
          valuePath: "current_spouse_full_name",
          transformKey: "split_full_name_given",
        }),
        buildBinding({
          xfaPathTemplate: "form1.Part1.CoSigner.CosignDetails.q9New.PrevMarriedIndicator",
          valuePath: "previously_married",
          transformKey: "ircc_yes_no_yn",
        }),
        buildBinding({
          xfaPathTemplate: "form1.Part1.CoSigner.CosignDetails.q9New.PMFamilyName",
          valuePath: "previous_spouse_full_name",
          transformKey: "split_full_name_family",
        }),
        buildBinding({
          xfaPathTemplate: "form1.Part1.CoSigner.CosignDetails.q9New.PMGivenName",
          valuePath: "previous_spouse_full_name",
          transformKey: "split_full_name_given",
        }),
        buildBinding({
          xfaPathTemplate: "form1.Part1.CoSigner.CosignContactInfo.q1-2.Phone.ActualNumber",
          valuePath: "phone",
        }),
        buildBinding({
          xfaPathTemplate: "form1.Part1.CoSigner.CosignContactInfo.q3-4.Email.Email",
          valuePath: "email",
        }),
        buildBinding({
          xfaPathTemplate: "form1.Part1.CoSigner.CosignResidency.question.LiveQC",
          valuePath: "lives_in_quebec",
          transformKey: "ircc_yes_no_yn",
        }),
        buildBinding({
          xfaPathTemplate: "form1.Part1.CoSigner.CosignResidency.question.LiveOutsideCan",
          valuePath: "lives_outside_canada",
          transformKey: "ircc_yes_no_yn",
        }),
        buildBinding({
          xfaPathTemplate: "form1.Part1.CoSigner.CosignEA.q1.Over18Ind",
          valuePath: "eligibility_declarations.age_confirmed",
          transformKey: "ircc_yes_no_yn",
        }),
        buildBinding({
          xfaPathTemplate: "form1.Part1.CoSigner.CosignEA.q2.CanCitzInd",
          valuePath: "eligibility_declarations.eligible_status_confirmed",
          transformKey: "ircc_yes_no_yn",
        }),
        buildBinding({
          xfaPathTemplate: "form1.Part1.CoSigner.CosignEA.q4.ResideCanInd",
          valuePath: "eligibility_declarations.residing_in_canada",
          transformKey: "ircc_yes_no_yn",
        }),
        buildBinding({
          xfaPathTemplate: "form1.Part1.CoSigner.CosignEA.q7.SocialAssistInd",
          valuePath: "eligibility_declarations.social_assistance",
          transformKey: "ircc_yes_no_yn",
        }),
        buildBinding({
          xfaPathTemplate: "form1.Part1.CoSigner.CosignEA.q8.BankruptInd",
          valuePath: "eligibility_declarations.bankruptcy",
          transformKey: "ircc_yes_no_yn",
        }),
        buildBinding({
          xfaPathTemplate: "form1.Part1.CoSigner.CosignEA.q9.PrevSocialInd",
          valuePath: "eligibility_declarations.previous_social_assistance_default",
          transformKey: "ircc_yes_no_yn",
        }),
        buildBinding({
          xfaPathTemplate: "form1.Part1.CoSigner.CosignEA.q10.UndertakeInd",
          valuePath: "eligibility_declarations.undertaking_default",
          transformKey: "ircc_yes_no_yn",
        }),
        buildBinding({
          xfaPathTemplate: "form1.Part1.CoSigner.CosignEA.q11.LeaveCanInd",
          valuePath: "eligibility_declarations.intends_to_live_in_canada",
          transformKey: "ircc_yes_no_yn",
        }),
        buildBinding({
          xfaPathTemplate: "form1.Part1.CoSigner.CosignEA.q12.LatePayInd",
          valuePath: "eligibility_declarations.late_support_payments",
          transformKey: "ircc_yes_no_yn",
        }),
        buildBinding({
          xfaPathTemplate: "form1.Part1.CoSigner.CosignEA.q13.JailInd",
          valuePath: "eligibility_declarations.incarceration",
          transformKey: "ircc_yes_no_yn",
        }),
        buildBinding({
          xfaPathTemplate: "form1.Part1.CoSigner.CosignEA.q14.SexOffInd",
          valuePath: "eligibility_declarations.sexual_offence",
          transformKey: "ircc_yes_no_yn",
        }),
        buildBinding({
          xfaPathTemplate: "form1.Part1.CoSigner.CosignEA.q15.SupportPayInd",
          valuePath: "eligibility_declarations.support_payment_default",
          transformKey: "ircc_yes_no_yn",
        }),
        buildBinding({
          xfaPathTemplate: "form1.Part1.CoSigner.CosignEA.q16.RevokeCitzInd",
          valuePath: "eligibility_declarations.citizenship_revocation",
          transformKey: "ircc_yes_no_yn",
        }),
        buildBinding({
          xfaPathTemplate: "form1.Part1.CoSigner.CosignEA.q17.InadmissibleInd",
          valuePath: "eligibility_declarations.inadmissible",
          transformKey: "ircc_yes_no_yn",
        }),
        buildBinding({
          xfaPathTemplate: "form1.Part1.CoSigner.CosignEA.q18.ActParlimentInd",
          valuePath: "eligibility_declarations.subject_to_act_of_parliament",
          transformKey: "ircc_yes_no_yn",
        }),
        buildBinding({
          xfaPathTemplate: "form1.Part1.CoSigner.CosignEA.IfYesDetails.Details",
          valuePath: "eligibility_declarations.details_if_yes",
        }),
      ]),
    }),
  ],
  xfaPaths: [
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.SponsorDetails.genDetails.q1.Proceed",
      fieldType: "checkbox",
      isRequired: true,
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.SponsorDetails.genDetails.q2.LangPref",
      fieldType: "select",
      isRequired: true,
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.SponsorDetails.genDetails.q3.CoSignerInd",
      fieldType: "checkbox",
      isRequired: true,
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.SponsorDetails.genDetails.q4.PAFamilyName",
      fieldType: "text",
      isRequired: true,
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.SponsorDetails.genDetails.q4.PAGivenName",
      fieldType: "text",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.SponsorDetails.genDetails.q5New.Relationship",
      fieldType: "select",
      isRequired: true,
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.SponsorDetails.genDetails.q5New.RelationFrom",
      fieldType: "date",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.SponsorDetails.genDetails.PADOB.DOBYear",
      fieldType: "text",
      isRequired: true,
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.SponsorDetails.genDetails.PADOB.DOBMonth",
      fieldType: "text",
      isRequired: true,
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.SponsorDetails.genDetails.PADOB.DOBDay",
      fieldType: "text",
      isRequired: true,
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.SponsorDetails.q1.FamilyName",
      fieldType: "text",
      isRequired: true,
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.SponsorDetails.q1.GivenName",
      fieldType: "text",
      isRequired: true,
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.SponsorDetails.q3-4-5.sex.Sex",
      fieldType: "select",
      isRequired: true,
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.SponsorDetails.q3-4-5.dob.DOBYear",
      fieldType: "text",
      isRequired: true,
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.SponsorDetails.q3-4-5.dob.DOBMonth",
      fieldType: "text",
      isRequired: true,
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.SponsorDetails.q3-4-5.dob.DOBDay",
      fieldType: "text",
      isRequired: true,
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.SponsorDetails.q3-4-5.pob.PlaceBirthCity",
      fieldType: "text",
      isRequired: true,
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.SponsorDetails.q3-4-5.pob.PlaceBirthCountry",
      fieldType: "select",
      isRequired: true,
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.SponsorDetails.q6New.StatusInCan",
      fieldType: "select",
      isRequired: true,
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.SponsorDetails.q7New.UCI",
      fieldType: "text",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.SponsorDetails.q7New.DateStatInCan",
      fieldType: "date",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.SponsorDetails.q7New.StatusDates.FromYr",
      fieldType: "text",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.SponsorDetails.q7New.StatusDates.FromMM",
      fieldType: "text",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.SponsorDetails.q7New.StatusDates.FromDD",
      fieldType: "text",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.SponsorDetails.q7cNew.SameNameInd",
      fieldType: "checkbox",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.SponsorDetails.q7cNew.FamilyName",
      fieldType: "text",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.SponsorDetails.q7cNew.GivenName",
      fieldType: "text",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.SponsorDetails.q8New.a-b.MaritalStatus",
      fieldType: "select",
      isRequired: true,
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.SponsorDetails.q8New.a-b.DateOfMarriage",
      fieldType: "date",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.SponsorDetails.q8New.a-b.MarriageDate.FromYr",
      fieldType: "text",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.SponsorDetails.q8New.a-b.MarriageDate.FromMM",
      fieldType: "text",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.SponsorDetails.q8New.a-b.MarriageDate.FromDD",
      fieldType: "text",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.SponsorDetails.q8New.c.FamilyName",
      fieldType: "text",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.SponsorDetails.q8New.c.GivenName",
      fieldType: "text",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.SponsorDetails.q9New.fullname.PrevMarriedIndicator",
      fieldType: "checkbox",
      isRequired: true,
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.SponsorDetails.q9New.fullname.PMFamilyName",
      fieldType: "text",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.SponsorDetails.q9New.fullname.PMGivenName",
      fieldType: "text",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.SponsorContactInfo.q1.AddressRow1.POBox",
      fieldType: "text",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.SponsorContactInfo.q1.AddressRow1.AptUnit",
      fieldType: "text",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.SponsorContactInfo.q1.AddressRow1.StreetNum",
      fieldType: "text",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.SponsorContactInfo.q1.AddressRow1.Streetname",
      fieldType: "text",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.SponsorContactInfo.q1.AddressRow2.CityTown",
      fieldType: "text",
      isRequired: true,
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.SponsorContactInfo.q1.AddressRow2.Country",
      fieldType: "select",
      isRequired: true,
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.SponsorContactInfo.q1.AddressRow2.ProvinceState",
      fieldType: "select",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.SponsorContactInfo.q1.AddressRow2.PostalCode",
      fieldType: "text",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.SponsorContactInfo.q1.AddressRow2.District",
      fieldType: "text",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.SponsorContactInfo.q2.SameAsMailingIndicator",
      fieldType: "checkbox",
      isRequired: true,
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.SponsorContactInfo.q2.ResidentialAddressRow1.AptUnit",
      fieldType: "text",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.SponsorContactInfo.q2.ResidentialAddressRow1.StreetNum",
      fieldType: "text",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.SponsorContactInfo.q2.ResidentialAddressRow1.Streetname",
      fieldType: "text",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.SponsorContactInfo.q2.ResidentialAddressRow1.CityTown",
      fieldType: "text",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.SponsorContactInfo.q2.ResidentialAddressRow2.Country",
      fieldType: "select",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.SponsorContactInfo.q2.ResidentialAddressRow2.ProvinceState",
      fieldType: "select",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.SponsorContactInfo.q2.ResidentialAddressRow2.PostalCode",
      fieldType: "text",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.SponsorContactInfo.q2.ResidentialAddressRow2.District",
      fieldType: "text",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.SponsorContactInfo.q3-4.Phone.ActualNumber",
      fieldType: "text",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.SponsorContactInfo.q5-6.Email.Email",
      fieldType: "text",
      isRequired: true,
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.SponsorEA.q1.Over18Ind",
      fieldType: "checkbox",
      isRequired: true,
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.SponsorEA.q2.CanCitzInd",
      fieldType: "checkbox",
      isRequired: true,
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.SponsorEA.q3.SpouseCLInd",
      fieldType: "checkbox",
      isRequired: true,
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.SponsorEA.q4.ResideCanInd",
      fieldType: "checkbox",
      isRequired: true,
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.SponsorEA.q5.PrevSponsored",
      fieldType: "checkbox",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.SponsorEA.q6.PrevAppInd",
      fieldType: "checkbox",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.SponsorEA.q7.SocialAssistInd",
      fieldType: "checkbox",
      isRequired: true,
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.SponsorEA.q8.BankruptInd",
      fieldType: "checkbox",
      isRequired: true,
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.SponsorEA.q9.PrevSocialInd",
      fieldType: "checkbox",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.SponsorEA.q10.UndertakeInd",
      fieldType: "checkbox",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.SponsorEA.q11.LeaveCanInd",
      fieldType: "checkbox",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.SponsorEA.q12.LatePayInd",
      fieldType: "checkbox",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.SponsorEA.q13.JailInd",
      fieldType: "checkbox",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.SponsorEA.q14.SexOffInd",
      fieldType: "checkbox",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.SponsorEA.q15.SupportPayInd",
      fieldType: "checkbox",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.SponsorEA.q16.RevokeCitzInd",
      fieldType: "checkbox",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.SponsorEA.q17.InadmissibleInd",
      fieldType: "checkbox",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.SponsorEA.q18.ActParlimentInd",
      fieldType: "checkbox",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.SponsorEA.IfYesDetails.Details",
      fieldType: "text",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.CoSigner.CosignDetails.q1.FamilyName",
      fieldType: "text",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.CoSigner.CosignDetails.q1.GivenName",
      fieldType: "text",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.CoSigner.CosignDetails.q3-4-5.sex.Sex",
      fieldType: "select",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.CoSigner.CosignDetails.q3-4-5.dob.DOBYear",
      fieldType: "text",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.CoSigner.CosignDetails.q3-4-5.dob.DOBMonth",
      fieldType: "text",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.CoSigner.CosignDetails.q3-4-5.dob.DOBDay",
      fieldType: "text",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.CoSigner.CosignDetails.q3-4-5.pob.PlaceBirthCity",
      fieldType: "text",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.CoSigner.CosignDetails.q3-4-5.pob.PlaceBirthCountry",
      fieldType: "select",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.CoSigner.CosignDetails.q6New.StatusInCan",
      fieldType: "select",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.CoSigner.CosignDetails.q7New.UCI",
      fieldType: "text",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.CoSigner.CosignDetails.q7New.DateStatInCan",
      fieldType: "date",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.CoSigner.CosignDetails.q7New.StatusDates.FromYr",
      fieldType: "text",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.CoSigner.CosignDetails.q7New.StatusDates.FromMM",
      fieldType: "text",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.CoSigner.CosignDetails.q7New.StatusDates.FromDD",
      fieldType: "text",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.CoSigner.CosignDetails.q7cNew.SameNameInd",
      fieldType: "checkbox",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.CoSigner.CosignDetails.q7cNew.FamilyName",
      fieldType: "text",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.CoSigner.CosignDetails.q7cNew.GivenName",
      fieldType: "text",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.CoSigner.CosignDetails.q8New.a-b-c.Rel2Sponsor",
      fieldType: "select",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.CoSigner.CosignDetails.q8New.a-b-c.Other",
      fieldType: "text",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.CoSigner.CosignDetails.q8New.a-b-c.MaritalStatusNew",
      fieldType: "select",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.CoSigner.CosignDetails.q8New.d.DateOfMarriage",
      fieldType: "date",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.CoSigner.CosignDetails.q8New.d.MarriageDate.FromYr",
      fieldType: "text",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.CoSigner.CosignDetails.q8New.d.MarriageDate.FromMM",
      fieldType: "text",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.CoSigner.CosignDetails.q8New.d.MarriageDate.FromDD",
      fieldType: "text",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.CoSigner.CosignDetails.q8New.e.FamilyName",
      fieldType: "text",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.CoSigner.CosignDetails.q8New.e.GivenName",
      fieldType: "text",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.CoSigner.CosignDetails.q9New.PrevMarriedIndicator",
      fieldType: "checkbox",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.CoSigner.CosignDetails.q9New.PMFamilyName",
      fieldType: "text",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.CoSigner.CosignDetails.q9New.PMGivenName",
      fieldType: "text",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.CoSigner.CosignContactInfo.q1-2.Phone.ActualNumber",
      fieldType: "text",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.CoSigner.CosignContactInfo.q3-4.Email.Email",
      fieldType: "text",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.CoSigner.CosignResidency.question.LiveQC",
      fieldType: "checkbox",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.CoSigner.CosignResidency.question.LiveOutsideCan",
      fieldType: "checkbox",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.CoSigner.CosignEA.q1.Over18Ind",
      fieldType: "checkbox",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.CoSigner.CosignEA.q2.CanCitzInd",
      fieldType: "checkbox",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.CoSigner.CosignEA.q4.ResideCanInd",
      fieldType: "checkbox",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.CoSigner.CosignEA.q7.SocialAssistInd",
      fieldType: "checkbox",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.CoSigner.CosignEA.q8.BankruptInd",
      fieldType: "checkbox",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.CoSigner.CosignEA.q9.PrevSocialInd",
      fieldType: "checkbox",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.CoSigner.CosignEA.q10.UndertakeInd",
      fieldType: "checkbox",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.CoSigner.CosignEA.q11.LeaveCanInd",
      fieldType: "checkbox",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.CoSigner.CosignEA.q12.LatePayInd",
      fieldType: "checkbox",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.CoSigner.CosignEA.q13.JailInd",
      fieldType: "checkbox",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.CoSigner.CosignEA.q14.SexOffInd",
      fieldType: "checkbox",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.CoSigner.CosignEA.q15.SupportPayInd",
      fieldType: "checkbox",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.CoSigner.CosignEA.q16.RevokeCitzInd",
      fieldType: "checkbox",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.CoSigner.CosignEA.q17.InadmissibleInd",
      fieldType: "checkbox",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.CoSigner.CosignEA.q18.ActParlimentInd",
      fieldType: "checkbox",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "form1.Part1.CoSigner.CosignEA.IfYesDetails.Details",
      fieldType: "text",
    }),
  ],
  samplePayloadJson: {
    client: {
      family_name: "Fernandes",
      given_names: "Leila",
      dob: "1992-04-16",
      preferred_correspondence_language: "english",
      marital_status: "married",
      marriage_date: "2021-08-14",
    },
    relationship: {
      sponsorship_relationship_classification: "spouse_outside_canada",
    },
    sponsor: {
      full_name: "Isabelle Tremblay",
      dob: "1986-11-02",
      uci: "1234-5678",
      mailing_address_same: true,
      mailing_address: {
        unit: "12B",
        street_number: "155",
        street_name: "Rue Saint-Paul O",
        city: "Montreal",
        province_state: "QC",
        postal_code: "H2Y 1Z5",
        country: "Canada",
      },
      address: {
        unit: "12B",
        street_number: "155",
        street_name: "Rue Saint-Paul O",
        city: "Montreal",
        province_state: "QC",
        postal_code: "H2Y 1Z5",
        country: "Canada",
      },
      email: "isabelle@example.com",
      phone: "+1 514 555 0123",
      identity_context_1344: {
        proceed_if_ineligible: false,
        sex: "female",
        city_of_birth: "Montreal",
        country_of_birth: "Canada",
        status_in_canada_detail: "permanent_resident",
        status_obtained_date: "2018-06-11",
        current_name_matches_status_name: true,
        full_name_at_status_obtained: "Isabelle Tremblay",
        previously_married: false,
        previous_spouse_full_name: "",
      },
      eligibility_declarations: {
        age_confirmed: true,
        eligible_status_confirmed: true,
        relationship_is_spouse_or_partner: true,
        residing_in_canada: true,
        previously_sponsored_spouse_or_partner: false,
        pending_previous_undertaking: false,
        social_assistance: false,
        bankruptcy: false,
        previous_social_assistance_default: false,
        undertaking_default: false,
        intends_to_live_in_canada: true,
        late_support_payments: false,
        incarceration: false,
        sexual_offence: false,
        support_payment_default: false,
        citizenship_revocation: false,
        inadmissible: false,
        subject_to_act_of_parliament: false,
        details_if_yes: "",
      },
      co_signer_details: {
        has_co_signer: false,
        full_name: "",
        sex: "male",
        dob: "",
        city_of_birth: "",
        country_of_birth: "",
        status_in_canada_detail: "permanent_resident",
        uci: "",
        status_obtained_date: "",
        current_name_matches_status_name: true,
        full_name_at_status_obtained: "",
        relationship_to_sponsor: "spouse",
        other_relationship_detail: "",
        marital_status: "married",
        marital_status_date: "",
        current_spouse_full_name: "",
        previously_married: false,
        previous_spouse_full_name: "",
        phone: "",
        email: "",
        lives_in_quebec: false,
        lives_outside_canada: false,
        eligibility_declarations: {
          age_confirmed: true,
          eligible_status_confirmed: true,
          residing_in_canada: true,
          social_assistance: false,
          bankruptcy: false,
          previous_social_assistance_default: false,
          undertaking_default: false,
          intends_to_live_in_canada: true,
          late_support_payments: false,
          incarceration: false,
          sexual_offence: false,
          support_payment_default: false,
          citizenship_revocation: false,
          inadmissible: false,
          subject_to_act_of_parliament: false,
          details_if_yes: "",
        },
      },
    },
  },
};

export const IMM_5406_OFFICIAL_PACKAGE: OfficialImmigrationFormPackage = {
  key: IMM_5406_PACKAGE_KEY,
  slug: "imm5406",
  officialFormCode: "IMM 5406",
  title: "Additional Family Information Form – Permanent Residence",
  versionLabel: "ircc-2025-04-xfa",
  effectiveDate: "2025-04-01",
  sourceUrl: "https://www.canada.ca/content/dam/ircc/documents/pdf/english/kits/forms/imm5406/01-04-2025/imm5406e.pdf",
  answerScopeStrategy: "matter_family",
  preferredPdfAdapter: "python-pikepdf-xfa",
  verificationStage: "verified",
  generationCapabilities: {
    workflowKind: "xfa_dataset_pdf",
    supportsAutomatedPdfGeneration: true,
    requiresValidationWorkflow: false,
    requires2dBarcode: false,
    requiresManualSignature: false,
    requiresPortalSubmission: false,
    notes: [],
  },
  assetFileName: "imm5406e.pdf",
  assetStoragePath: "storage://immigration-form-assets/ircc/imm_5406/2025-04/imm5406e.pdf",
  requirements: [
    buildMappedRequirement({
      packageKey: IMM_5406_PACKAGE_KEY,
      canonicalPath: "client.family_name",
      prompt: "What is the applicant's family name?",
      helpText: "Match the passport spelling exactly.",
      inputType: "text",
      validationJson: { required: true, maxLength: 50 },
      sortOrder: 1,
      mappingJson: buildBindingGroup([
        buildBinding({
          xfaPathTemplate: "IMM_5406.page1.SectionA.SectionAinfo.Applicant.PaddedEntry.PersonalData[0].Row.FamilyName",
        }),
      ]),
    }),
    buildMappedRequirement({
      packageKey: IMM_5406_PACKAGE_KEY,
      canonicalPath: "client.given_names",
      prompt: "What are the applicant's given names?",
      helpText: "Include first and middle names exactly as shown on the passport.",
      inputType: "text",
      validationJson: { required: false, maxLength: 50 },
      sortOrder: 2,
      mappingJson: buildBindingGroup([
        buildBinding({
          xfaPathTemplate: "IMM_5406.page1.SectionA.SectionAinfo.Applicant.PaddedEntry.PersonalData[0].Row.GivenNames",
        }),
      ]),
    }),
    buildMappedRequirement({
      packageKey: IMM_5406_PACKAGE_KEY,
      canonicalPath: "client.dob",
      prompt: "What is the applicant's date of birth?",
      helpText: "Use the date shown on the applicant's passport.",
      inputType: "date",
      validationJson: { required: true },
      sortOrder: 4,
      mappingJson: buildBindingGroup([
        buildBinding({
          xfaPathTemplate: "IMM_5406.page1.SectionA.SectionAinfo.Applicant.PaddedEntry.PersonalData[0].Row.DOB",
          transformKey: "ircc_date",
        }),
      ]),
    }),
    buildMappedRequirement({
      packageKey: IMM_5406_PACKAGE_KEY,
      canonicalPath: "client.country_of_birth",
      prompt: "In which country was the applicant born?",
      helpText: "Use the current country name in English.",
      inputType: "select",
      validationJson: { required: true },
      sortOrder: 6,
      mappingJson: buildBindingGroup([
        buildBinding({
          xfaPathTemplate: "IMM_5406.page1.SectionA.SectionAinfo.Applicant.PaddedEntry.PersonalData[1].Row.COB",
        }),
      ]),
    }),
    buildMappedRequirement({
      packageKey: IMM_5406_PACKAGE_KEY,
      canonicalPath: "client.current_address",
      prompt: "What is the applicant's current address?",
      helpText: "Use the residential address exactly as it should appear on the form.",
      inputType: "structured",
      validationJson: { required: true },
      sortOrder: 24,
      mappingJson: buildBindingGroup([
        buildBinding({
          xfaPathTemplate: "IMM_5406.page1.SectionA.SectionAinfo.Applicant.PaddedEntry.PersonalData[1].Row.Address",
          transformKey: "ircc_single_line_address",
        }),
      ]),
    }),
    buildMappedRequirement({
      packageKey: IMM_5406_PACKAGE_KEY,
      canonicalPath: "client.marital_status",
      prompt: "What is the current marital status for the applicant?",
      helpText: "Use the IRCC marital-status wording.",
      inputType: "select",
      validationJson: { required: true },
      options: MARITAL_STATUS_OPTIONS,
      sortOrder: 34,
      mappingJson: buildBindingGroup([
        buildBinding({
          xfaPathTemplate: "IMM_5406.page1.SectionA.SectionAinfo.Applicant.PaddedEntry.PersonalData[1].Row.MaritalStatus",
          transformKey: "ircc_marital_status_5406",
        }),
      ]),
    }),
    buildMappedRequirement({
      packageKey: IMM_5406_PACKAGE_KEY,
      canonicalPath: "client.email",
      prompt: "What is the applicant's email address?",
      helpText: "Use the applicant's primary email address.",
      inputType: "text",
      validationJson: { required: false },
      sortOrder: 27,
      mappingJson: buildBindingGroup([
        buildBinding({
          xfaPathTemplate: "IMM_5406.page1.SectionA.SectionAinfo.Applicant.PaddedEntry.PersonalData[1].Row.Email",
        }),
      ]),
    }),
    buildMappedRequirement({
      packageKey: IMM_5406_PACKAGE_KEY,
      canonicalPath: "client.marriage_ceremony_in_person",
      prompt: "If the applicant is married, was the applicant physically present at the marriage ceremony?",
      helpText: "Answer this the same way it must appear on IMM 5406 when the applicant is currently married.",
      inputType: "select",
      validationJson: { required: false },
      options: YES_NO_OPTIONS,
      sortOrder: 35,
      mappingJson: buildBindingGroup([
        buildBinding({
          xfaPathTemplate: "IMM_5406.page1.SectionA.SectionAinfo.Applicant.PaddedEntry.MarriageInPerson.MarriageInPerson.yesno",
          transformKey: "ircc_yes_no_numeric",
        }),
      ]),
    }),
    buildMappedRequirement({
      packageKey: IMM_5406_PACKAGE_KEY,
      canonicalPath: "spouse.family_name",
      prompt: "What is the spouse or partner's family name?",
      helpText: "Match the spouse or partner's passport spelling.",
      inputType: "text",
      validationJson: { required: false, maxLength: 50 },
      sortOrder: 46,
      mappingJson: buildBindingGroup([
        buildBinding({
          xfaPathTemplate: "IMM_5406.page1.SectionA.SectionAinfo.Spouse.PaddedEntry.PersonalData[0].Row.FamilyName",
        }),
      ]),
    }),
    buildMappedRequirement({
      packageKey: IMM_5406_PACKAGE_KEY,
      canonicalPath: "spouse.given_names",
      prompt: "What are the spouse or partner's given names?",
      helpText: "Include first and middle names exactly as shown on the passport.",
      inputType: "text",
      validationJson: { required: false, maxLength: 50 },
      sortOrder: 47,
      mappingJson: buildBindingGroup([
        buildBinding({
          xfaPathTemplate: "IMM_5406.page1.SectionA.SectionAinfo.Spouse.PaddedEntry.PersonalData[0].Row.GivenNames",
        }),
      ]),
    }),
    buildMappedRequirement({
      packageKey: IMM_5406_PACKAGE_KEY,
      canonicalPath: "spouse.dob",
      prompt: "What is the spouse or partner's date of birth?",
      helpText: "Use the date shown on the spouse or partner's passport.",
      inputType: "date",
      validationJson: { required: false },
      sortOrder: 48,
      mappingJson: buildBindingGroup([
        buildBinding({
          xfaPathTemplate: "IMM_5406.page1.SectionA.SectionAinfo.Spouse.PaddedEntry.PersonalData[0].Row.DOB",
          transformKey: "ircc_date",
        }),
      ]),
    }),
    buildMappedRequirement({
      packageKey: IMM_5406_PACKAGE_KEY,
      canonicalPath: "spouse.country_of_birth",
      prompt: "In which country was the spouse or partner born?",
      helpText: "Use the current country name in English.",
      inputType: "select",
      validationJson: { required: false },
      sortOrder: 49,
      mappingJson: buildBindingGroup([
        buildBinding({
          xfaPathTemplate: "IMM_5406.page1.SectionA.SectionAinfo.Spouse.PaddedEntry.PersonalData[1].Row.COB",
        }),
      ]),
    }),
    buildMappedRequirement({
      packageKey: IMM_5406_PACKAGE_KEY,
      canonicalPath: "spouse.current_address",
      prompt: "What is the spouse or partner's current address?",
      helpText: "Use the spouse or partner's residential address exactly as it should appear on the form.",
      inputType: "structured",
      validationJson: { required: false },
      sortOrder: 54,
      mappingJson: buildBindingGroup([
        buildBinding({
          xfaPathTemplate: "IMM_5406.page1.SectionA.SectionAinfo.Spouse.PaddedEntry.PersonalData[1].Row.Address",
          transformKey: "ircc_single_line_address",
        }),
      ]),
    }),
    buildMappedRequirement({
      packageKey: IMM_5406_PACKAGE_KEY,
      canonicalPath: "spouse.marital_status",
      prompt: "What is the spouse or partner's current marital status?",
      helpText: "Use the IRCC marital-status wording required by IMM 5406.",
      inputType: "select",
      validationJson: { required: false },
      options: MARITAL_STATUS_OPTIONS,
      sortOrder: 55,
      mappingJson: buildBindingGroup([
        buildBinding({
          xfaPathTemplate: "IMM_5406.page1.SectionA.SectionAinfo.Spouse.PaddedEntry.PersonalData[1].Row.MaritalStatus",
          transformKey: "ircc_marital_status_5406",
        }),
      ]),
    }),
    buildMappedRequirement({
      packageKey: IMM_5406_PACKAGE_KEY,
      canonicalPath: "spouse.email",
      prompt: "What is the spouse or partner's email address?",
      helpText: "Use the spouse or partner's primary email address.",
      inputType: "text",
      validationJson: { required: false },
      sortOrder: 56,
      mappingJson: buildBindingGroup([
        buildBinding({
          xfaPathTemplate: "IMM_5406.page1.SectionA.SectionAinfo.Spouse.PaddedEntry.PersonalData[1].Row.Email",
        }),
      ]),
    }),
    buildMappedRequirement({
      packageKey: IMM_5406_PACKAGE_KEY,
      canonicalPath: "spouse.marriage_ceremony_in_person",
      prompt: "If the spouse or partner is married, were they physically present at the marriage ceremony?",
      helpText: "Answer this the same way it must appear on IMM 5406 when the spouse is currently married.",
      inputType: "select",
      validationJson: { required: false },
      options: YES_NO_OPTIONS,
      sortOrder: 57,
      mappingJson: buildBindingGroup([
        buildBinding({
          xfaPathTemplate: "IMM_5406.page1.SectionA.SectionAinfo.Spouse.PaddedEntry.MarriageInPerson.MarriageInPerson.yesno",
          transformKey: "ircc_yes_no_numeric",
        }),
      ]),
    }),
    buildMappedRequirement({
      packageKey: IMM_5406_PACKAGE_KEY,
      canonicalPath: "client.parents",
      prompt: "List the applicant's parents exactly as IMM 5406 requires them.",
      helpText: "Provide exactly two parent entries with relationship, names, birth details, present address, marital status, and email where available.",
      inputType: "repeating",
      validationJson: {
        required: true,
        structuredKeys: ["relationship", "family_name", "given_names", "dob", "country_of_birth", "current_address", "marital_status", "email"],
      },
      sortOrder: 58,
      mappingJson: buildBindingGroup([
        buildBinding({
          xfaPathTemplate: "IMM_5406.page1.SectionA.SectionAinfo.Parent1.PaddedEntry.PersonalData[0].Row.FamilyName",
          sourceIndex: 0,
          valuePath: "family_name",
        }),
        buildBinding({
          xfaPathTemplate: "IMM_5406.page1.SectionA.SectionAinfo.Parent1.PaddedEntry.PersonalData[0].Row.GivenNames",
          sourceIndex: 0,
          valuePath: "given_names",
        }),
        buildBinding({
          xfaPathTemplate: "IMM_5406.page1.SectionA.SectionAinfo.Parent1.PaddedEntry.PersonalData[0].Row.DOB",
          sourceIndex: 0,
          valuePath: "dob",
          transformKey: "ircc_date",
        }),
        buildBinding({
          xfaPathTemplate: "IMM_5406.page1.SectionA.SectionAinfo.Parent1.PaddedEntry.PersonalData[1].Row.COB",
          sourceIndex: 0,
          valuePath: "country_of_birth",
        }),
        buildBinding({
          xfaPathTemplate: "IMM_5406.page1.SectionA.SectionAinfo.Parent1.PaddedEntry.PersonalData[1].Row.Address",
          sourceIndex: 0,
          transformKey: "ircc_address_or_country",
        }),
        buildBinding({
          xfaPathTemplate: "IMM_5406.page1.SectionA.SectionAinfo.Parent1.PaddedEntry.PersonalData[1].Row.MaritalStatus",
          sourceIndex: 0,
          valuePath: "marital_status",
          transformKey: "ircc_marital_status_5406",
        }),
        buildBinding({
          xfaPathTemplate: "IMM_5406.page1.SectionA.SectionAinfo.Parent1.PaddedEntry.PersonalData[1].Row.Email",
          sourceIndex: 0,
          valuePath: "email",
        }),
        buildBinding({
          xfaPathTemplate: "IMM_5406.page1.SectionA.SectionAinfo.Parent2.PaddedEntry.PersonalData[0].Row.FamilyName",
          sourceIndex: 1,
          valuePath: "family_name",
        }),
        buildBinding({
          xfaPathTemplate: "IMM_5406.page1.SectionA.SectionAinfo.Parent2.PaddedEntry.PersonalData[0].Row.GivenNames",
          sourceIndex: 1,
          valuePath: "given_names",
        }),
        buildBinding({
          xfaPathTemplate: "IMM_5406.page1.SectionA.SectionAinfo.Parent2.PaddedEntry.PersonalData[0].Row.DOB",
          sourceIndex: 1,
          valuePath: "dob",
          transformKey: "ircc_date",
        }),
        buildBinding({
          xfaPathTemplate: "IMM_5406.page1.SectionA.SectionAinfo.Parent2.PaddedEntry.PersonalData[1].Row.COB",
          sourceIndex: 1,
          valuePath: "country_of_birth",
        }),
        buildBinding({
          xfaPathTemplate: "IMM_5406.page1.SectionA.SectionAinfo.Parent2.PaddedEntry.PersonalData[1].Row.Address",
          sourceIndex: 1,
          transformKey: "ircc_address_or_country",
        }),
        buildBinding({
          xfaPathTemplate: "IMM_5406.page1.SectionA.SectionAinfo.Parent2.PaddedEntry.PersonalData[1].Row.MaritalStatus",
          sourceIndex: 1,
          valuePath: "marital_status",
          transformKey: "ircc_marital_status_5406",
        }),
        buildBinding({
          xfaPathTemplate: "IMM_5406.page1.SectionA.SectionAinfo.Parent2.PaddedEntry.PersonalData[1].Row.Email",
          sourceIndex: 1,
          valuePath: "email",
        }),
      ]),
    }),
    buildMappedRequirement({
      packageKey: IMM_5406_PACKAGE_KEY,
      canonicalPath: "client.children",
      prompt: "List all of the applicant's children exactly as IMM 5406 requires them.",
      helpText: "Include biological, adopted, and stepchildren with relationship, names, birth details, present address, marital status, and email where available.",
      inputType: "repeating",
      validationJson: {
        required: false,
        structuredKeys: ["relationship", "family_name", "given_names", "dob", "country_of_birth", "current_address", "marital_status", "email"],
      },
      sortOrder: 59,
      mappingJson: buildBindingGroup([
        buildBinding({
          xfaPathTemplate: "IMM_5406.page1.SectionB.SectionBinfo.Child[*].PaddedEntry.PersonalData[0].Row.Relationship",
          valuePath: "relationship",
          repeatIndexStrategy: "canonical_index",
        }),
        buildBinding({
          xfaPathTemplate: "IMM_5406.page1.SectionB.SectionBinfo.Child[*].PaddedEntry.PersonalData[0].Row.FamilyName",
          valuePath: "family_name",
          repeatIndexStrategy: "canonical_index",
        }),
        buildBinding({
          xfaPathTemplate: "IMM_5406.page1.SectionB.SectionBinfo.Child[*].PaddedEntry.PersonalData[0].Row.GivenNames",
          valuePath: "given_names",
          repeatIndexStrategy: "canonical_index",
        }),
        buildBinding({
          xfaPathTemplate: "IMM_5406.page1.SectionB.SectionBinfo.Child[*].PaddedEntry.PersonalData[0].Row.DOB",
          valuePath: "dob",
          repeatIndexStrategy: "canonical_index",
          transformKey: "ircc_date",
        }),
        buildBinding({
          xfaPathTemplate: "IMM_5406.page1.SectionB.SectionBinfo.Child[*].PaddedEntry.PersonalData[1].Row.COB",
          valuePath: "country_of_birth",
          repeatIndexStrategy: "canonical_index",
        }),
        buildBinding({
          xfaPathTemplate: "IMM_5406.page1.SectionB.SectionBinfo.Child[*].PaddedEntry.PersonalData[1].Row.Address",
          repeatIndexStrategy: "canonical_index",
          transformKey: "ircc_address_or_country",
        }),
        buildBinding({
          xfaPathTemplate: "IMM_5406.page1.SectionB.SectionBinfo.Child[*].PaddedEntry.PersonalData[1].Row.MaritalStatus",
          valuePath: "marital_status",
          repeatIndexStrategy: "canonical_index",
          transformKey: "ircc_marital_status_5406",
        }),
        buildBinding({
          xfaPathTemplate: "IMM_5406.page1.SectionB.SectionBinfo.Child[*].PaddedEntry.PersonalData[1].Row.Email",
          valuePath: "email",
          repeatIndexStrategy: "canonical_index",
        }),
      ]),
    }),
    buildMappedRequirement({
      packageKey: IMM_5406_PACKAGE_KEY,
      canonicalPath: "client.siblings",
      prompt: "List all of the applicant's siblings exactly as IMM 5406 requires them.",
      helpText: "Include full, half, step, and adoptive siblings with relationship, names, birth details, present address, marital status, and email where available.",
      inputType: "repeating",
      validationJson: {
        required: false,
        structuredKeys: ["relationship", "family_name", "given_names", "dob", "country_of_birth", "current_address", "marital_status", "email"],
      },
      sortOrder: 60,
      mappingJson: buildBindingGroup([
        buildBinding({
          xfaPathTemplate: "IMM_5406.page1.SectionC.SectionCinfo.Sibling[*].PaddedEntry.PersonalData[0].Row.Relationship",
          valuePath: "relationship",
          repeatIndexStrategy: "canonical_index",
        }),
        buildBinding({
          xfaPathTemplate: "IMM_5406.page1.SectionC.SectionCinfo.Sibling[*].PaddedEntry.PersonalData[0].Row.FamilyName",
          valuePath: "family_name",
          repeatIndexStrategy: "canonical_index",
        }),
        buildBinding({
          xfaPathTemplate: "IMM_5406.page1.SectionC.SectionCinfo.Sibling[*].PaddedEntry.PersonalData[0].Row.GivenNames",
          valuePath: "given_names",
          repeatIndexStrategy: "canonical_index",
        }),
        buildBinding({
          xfaPathTemplate: "IMM_5406.page1.SectionC.SectionCinfo.Sibling[*].PaddedEntry.PersonalData[0].Row.DOB",
          valuePath: "dob",
          repeatIndexStrategy: "canonical_index",
          transformKey: "ircc_date",
        }),
        buildBinding({
          xfaPathTemplate: "IMM_5406.page1.SectionC.SectionCinfo.Sibling[*].PaddedEntry.PersonalData[1].Row.COB",
          valuePath: "country_of_birth",
          repeatIndexStrategy: "canonical_index",
        }),
        buildBinding({
          xfaPathTemplate: "IMM_5406.page1.SectionC.SectionCinfo.Sibling[*].PaddedEntry.PersonalData[1].Row.Address",
          repeatIndexStrategy: "canonical_index",
          transformKey: "ircc_address_or_country",
        }),
        buildBinding({
          xfaPathTemplate: "IMM_5406.page1.SectionC.SectionCinfo.Sibling[*].PaddedEntry.PersonalData[1].Row.MaritalStatus",
          valuePath: "marital_status",
          repeatIndexStrategy: "canonical_index",
          transformKey: "ircc_marital_status_5406",
        }),
        buildBinding({
          xfaPathTemplate: "IMM_5406.page1.SectionC.SectionCinfo.Sibling[*].PaddedEntry.PersonalData[1].Row.Email",
          valuePath: "email",
          repeatIndexStrategy: "canonical_index",
        }),
      ]),
    }),
  ],
  xfaPaths: [
    buildVerifiedXfaPath({
      xfaPathTemplate: "IMM_5406.page1.SectionA.SectionAinfo.Applicant.PaddedEntry.PersonalData[0].Row.FamilyName",
      fieldType: "text",
      isRequired: true,
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "IMM_5406.page1.SectionA.SectionAinfo.Applicant.PaddedEntry.PersonalData[0].Row.GivenNames",
      fieldType: "text",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "IMM_5406.page1.SectionA.SectionAinfo.Applicant.PaddedEntry.PersonalData[0].Row.DOB",
      fieldType: "date",
      isRequired: true,
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "IMM_5406.page1.SectionA.SectionAinfo.Applicant.PaddedEntry.PersonalData[1].Row.COB",
      fieldType: "text",
      isRequired: true,
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "IMM_5406.page1.SectionA.SectionAinfo.Applicant.PaddedEntry.PersonalData[1].Row.Address",
      fieldType: "text",
      isRequired: true,
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "IMM_5406.page1.SectionA.SectionAinfo.Applicant.PaddedEntry.PersonalData[1].Row.MaritalStatus",
      fieldType: "select",
      isRequired: true,
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "IMM_5406.page1.SectionA.SectionAinfo.Applicant.PaddedEntry.PersonalData[1].Row.Email",
      fieldType: "text",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "IMM_5406.page1.SectionA.SectionAinfo.Applicant.PaddedEntry.MarriageInPerson.MarriageInPerson.yesno",
      fieldType: "checkbox",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "IMM_5406.page1.SectionA.SectionAinfo.Spouse.PaddedEntry.PersonalData[0].Row.FamilyName",
      fieldType: "text",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "IMM_5406.page1.SectionA.SectionAinfo.Spouse.PaddedEntry.PersonalData[0].Row.GivenNames",
      fieldType: "text",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "IMM_5406.page1.SectionA.SectionAinfo.Spouse.PaddedEntry.PersonalData[0].Row.DOB",
      fieldType: "date",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "IMM_5406.page1.SectionA.SectionAinfo.Spouse.PaddedEntry.PersonalData[1].Row.COB",
      fieldType: "text",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "IMM_5406.page1.SectionA.SectionAinfo.Spouse.PaddedEntry.PersonalData[1].Row.Address",
      fieldType: "text",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "IMM_5406.page1.SectionA.SectionAinfo.Spouse.PaddedEntry.PersonalData[1].Row.MaritalStatus",
      fieldType: "select",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "IMM_5406.page1.SectionA.SectionAinfo.Spouse.PaddedEntry.PersonalData[1].Row.Email",
      fieldType: "text",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "IMM_5406.page1.SectionA.SectionAinfo.Spouse.PaddedEntry.MarriageInPerson.MarriageInPerson.yesno",
      fieldType: "checkbox",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "IMM_5406.page1.SectionA.SectionAinfo.Parent1.PaddedEntry.PersonalData[0].Row.FamilyName",
      fieldType: "text",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "IMM_5406.page1.SectionA.SectionAinfo.Parent1.PaddedEntry.PersonalData[0].Row.GivenNames",
      fieldType: "text",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "IMM_5406.page1.SectionA.SectionAinfo.Parent1.PaddedEntry.PersonalData[0].Row.DOB",
      fieldType: "date",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "IMM_5406.page1.SectionA.SectionAinfo.Parent1.PaddedEntry.PersonalData[1].Row.COB",
      fieldType: "text",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "IMM_5406.page1.SectionA.SectionAinfo.Parent1.PaddedEntry.PersonalData[1].Row.Address",
      fieldType: "text",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "IMM_5406.page1.SectionA.SectionAinfo.Parent1.PaddedEntry.PersonalData[1].Row.MaritalStatus",
      fieldType: "select",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "IMM_5406.page1.SectionA.SectionAinfo.Parent1.PaddedEntry.PersonalData[1].Row.Email",
      fieldType: "text",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "IMM_5406.page1.SectionA.SectionAinfo.Parent2.PaddedEntry.PersonalData[0].Row.FamilyName",
      fieldType: "text",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "IMM_5406.page1.SectionA.SectionAinfo.Parent2.PaddedEntry.PersonalData[0].Row.GivenNames",
      fieldType: "text",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "IMM_5406.page1.SectionA.SectionAinfo.Parent2.PaddedEntry.PersonalData[0].Row.DOB",
      fieldType: "date",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "IMM_5406.page1.SectionA.SectionAinfo.Parent2.PaddedEntry.PersonalData[1].Row.COB",
      fieldType: "text",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "IMM_5406.page1.SectionA.SectionAinfo.Parent2.PaddedEntry.PersonalData[1].Row.Address",
      fieldType: "text",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "IMM_5406.page1.SectionA.SectionAinfo.Parent2.PaddedEntry.PersonalData[1].Row.MaritalStatus",
      fieldType: "select",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "IMM_5406.page1.SectionA.SectionAinfo.Parent2.PaddedEntry.PersonalData[1].Row.Email",
      fieldType: "text",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "IMM_5406.page1.SectionB.SectionBinfo.Child[*].PaddedEntry.PersonalData[0].Row.Relationship",
      fieldType: "text",
      repeatMode: "repeat_group",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "IMM_5406.page1.SectionB.SectionBinfo.Child[*].PaddedEntry.PersonalData[0].Row.FamilyName",
      fieldType: "text",
      repeatMode: "repeat_group",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "IMM_5406.page1.SectionB.SectionBinfo.Child[*].PaddedEntry.PersonalData[0].Row.GivenNames",
      fieldType: "text",
      repeatMode: "repeat_group",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "IMM_5406.page1.SectionB.SectionBinfo.Child[*].PaddedEntry.PersonalData[0].Row.DOB",
      fieldType: "date",
      repeatMode: "repeat_group",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "IMM_5406.page1.SectionB.SectionBinfo.Child[*].PaddedEntry.PersonalData[1].Row.COB",
      fieldType: "text",
      repeatMode: "repeat_group",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "IMM_5406.page1.SectionB.SectionBinfo.Child[*].PaddedEntry.PersonalData[1].Row.Address",
      fieldType: "text",
      repeatMode: "repeat_group",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "IMM_5406.page1.SectionB.SectionBinfo.Child[*].PaddedEntry.PersonalData[1].Row.MaritalStatus",
      fieldType: "select",
      repeatMode: "repeat_group",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "IMM_5406.page1.SectionB.SectionBinfo.Child[*].PaddedEntry.PersonalData[1].Row.Email",
      fieldType: "text",
      repeatMode: "repeat_group",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "IMM_5406.page1.SectionC.SectionCinfo.Sibling[*].PaddedEntry.PersonalData[0].Row.Relationship",
      fieldType: "text",
      repeatMode: "repeat_group",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "IMM_5406.page1.SectionC.SectionCinfo.Sibling[*].PaddedEntry.PersonalData[0].Row.FamilyName",
      fieldType: "text",
      repeatMode: "repeat_group",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "IMM_5406.page1.SectionC.SectionCinfo.Sibling[*].PaddedEntry.PersonalData[0].Row.GivenNames",
      fieldType: "text",
      repeatMode: "repeat_group",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "IMM_5406.page1.SectionC.SectionCinfo.Sibling[*].PaddedEntry.PersonalData[0].Row.DOB",
      fieldType: "date",
      repeatMode: "repeat_group",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "IMM_5406.page1.SectionC.SectionCinfo.Sibling[*].PaddedEntry.PersonalData[1].Row.COB",
      fieldType: "text",
      repeatMode: "repeat_group",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "IMM_5406.page1.SectionC.SectionCinfo.Sibling[*].PaddedEntry.PersonalData[1].Row.Address",
      fieldType: "text",
      repeatMode: "repeat_group",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "IMM_5406.page1.SectionC.SectionCinfo.Sibling[*].PaddedEntry.PersonalData[1].Row.MaritalStatus",
      fieldType: "select",
      repeatMode: "repeat_group",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "IMM_5406.page1.SectionC.SectionCinfo.Sibling[*].PaddedEntry.PersonalData[1].Row.Email",
      fieldType: "text",
      repeatMode: "repeat_group",
    }),
  ],
  samplePayloadJson: {
    client: {
      family_name: "Sharma",
      given_names: "Priya",
      dob: "1991-06-14",
      country_of_birth: "India",
      current_address: {
        unit: "12",
        street_number: "18",
        street_name: "Bloor St E",
        city: "Toronto",
        province_state: "ON",
        postal_code: "M4W 3G9",
        country: "Canada",
      },
      marital_status: "married",
      email: "priya@example.com",
      marriage_ceremony_in_person: "yes",
      parents: [
        {
          relationship: "mother",
          family_name: "Sharma",
          given_names: "Anita",
          dob: "1964-01-12",
          country_of_birth: "India",
          current_address: "Mumbai, India",
          marital_status: "married",
          email: "anita@example.com",
        },
        {
          relationship: "father",
          family_name: "Sharma",
          given_names: "Rajesh",
          dob: "1961-09-03",
          country_of_birth: "India",
          current_address: "Mumbai, India",
          marital_status: "married",
          email: "rajesh@example.com",
        },
      ],
      children: [
        {
          relationship: "biological",
          family_name: "Sharma",
          given_names: "Maya",
          dob: "2018-03-09",
          country_of_birth: "Canada",
          current_address: "18 Bloor St E, Toronto, ON, Canada",
          marital_status: "single",
          email: "",
        },
      ],
      siblings: [
        {
          relationship: "sister",
          family_name: "Patel",
          given_names: "Nina",
          dob: "1989-11-21",
          country_of_birth: "India",
          current_address: "Brampton, ON, Canada",
          marital_status: "married",
          email: "nina@example.com",
        },
      ],
    },
    spouse: {
      family_name: "Sharma",
      given_names: "Rohan",
      dob: "1990-09-02",
      country_of_birth: "India",
      current_address: {
        street_number: "18",
        street_name: "Bloor St E",
        city: "Toronto",
        province_state: "ON",
        postal_code: "M4W 3G9",
        country: "Canada",
      },
      marital_status: "married",
      email: "rohan@example.com",
      marriage_ceremony_in_person: "yes",
    },
  },
};

export const IMM_5707_OFFICIAL_PACKAGE: OfficialImmigrationFormPackage = {
  key: IMM_5707_PACKAGE_KEY,
  slug: "imm5707",
  officialFormCode: "IMM 5707",
  title: "Family Information Form – Visitors, Students and Workers",
  versionLabel: "ircc-2023-01-xfa",
  effectiveDate: "2023-01-01",
  sourceUrl: "https://www.canada.ca/content/dam/ircc/documents/pdf/english/kits/forms/imm5707/01-01-2023/imm5707e.pdf",
  answerScopeStrategy: "selected_person",
  preferredPdfAdapter: "python-pikepdf-xfa",
  verificationStage: "verified",
  generationCapabilities: {
    workflowKind: "xfa_dataset_pdf",
    supportsAutomatedPdfGeneration: true,
    requiresValidationWorkflow: false,
    requires2dBarcode: false,
    requiresManualSignature: false,
    requiresPortalSubmission: false,
    notes: [],
  },
  assetFileName: "imm5707e.pdf",
  assetStoragePath: "storage://immigration-form-assets/ircc/imm_5707/2023-01/imm5707e.pdf",
  requirements: [
    buildMappedRequirement({
      packageKey: IMM_5707_PACKAGE_KEY,
      canonicalPath: "client.family_name",
      prompt: "What is the applicant's family name?",
      helpText: "Match the passport spelling exactly.",
      inputType: "text",
      validationJson: { required: true, maxLength: 50 },
      sortOrder: 1,
      mappingJson: buildBindingGroup([
        buildBinding({
          xfaPathTemplate: "IMM_5707.page1.SectionA.Applicant.PaddedEntry.PersonalData[0].FamilyName",
        }),
      ]),
    }),
    buildMappedRequirement({
      packageKey: IMM_5707_PACKAGE_KEY,
      canonicalPath: "client.given_names",
      prompt: "What are the applicant's given names?",
      helpText: "Include first and middle names exactly as shown on the passport.",
      inputType: "text",
      validationJson: { required: false, maxLength: 50 },
      sortOrder: 2,
      mappingJson: buildBindingGroup([
        buildBinding({
          xfaPathTemplate: "IMM_5707.page1.SectionA.Applicant.PaddedEntry.PersonalData[0].GivenNames",
        }),
      ]),
    }),
    buildMappedRequirement({
      packageKey: IMM_5707_PACKAGE_KEY,
      canonicalPath: "client.native_name",
      prompt: "What is the applicant's name in their native language, if applicable?",
      helpText: "Only complete this when the applicant has a native-script name that IRCC expects on IMM 5707.",
      inputType: "text",
      validationJson: { required: false, maxLength: 100 },
      sortOrder: 3,
      mappingJson: buildBindingGroup([
        buildBinding({
          xfaPathTemplate: "IMM_5707.page1.SectionA.Applicant.PaddedEntry.PersonalData[0].NativeName",
        }),
      ]),
    }),
    buildMappedRequirement({
      packageKey: IMM_5707_PACKAGE_KEY,
      canonicalPath: "client.dob",
      prompt: "What is the applicant's date of birth?",
      helpText: "Use the date shown on the applicant's passport.",
      inputType: "date",
      validationJson: { required: true },
      sortOrder: 4,
      mappingJson: buildBindingGroup([
        buildBinding({
          xfaPathTemplate: "IMM_5707.page1.SectionA.Applicant.PaddedEntry.PersonalData[1].DOB",
          transformKey: "ircc_date",
        }),
      ]),
    }),
    buildMappedRequirement({
      packageKey: IMM_5707_PACKAGE_KEY,
      canonicalPath: "client.country_of_birth",
      prompt: "In which country was the applicant born?",
      helpText: "Use the current country name in English.",
      inputType: "select",
      validationJson: { required: true },
      sortOrder: 6,
      mappingJson: buildBindingGroup([
        buildBinding({
          xfaPathTemplate: "IMM_5707.page1.SectionA.Applicant.PaddedEntry.PersonalData[1].COB",
        }),
      ]),
    }),
    buildMappedRequirement({
      packageKey: IMM_5707_PACKAGE_KEY,
      canonicalPath: "client.marital_status",
      prompt: "What is the applicant's current marital status?",
      helpText: "Use the IRCC marital-status wording.",
      inputType: "select",
      validationJson: { required: true },
      options: MARITAL_STATUS_OPTIONS,
      sortOrder: 34,
      mappingJson: buildBindingGroup([
        buildBinding({
          xfaPathTemplate: "IMM_5707.page1.SectionA.Applicant.PaddedEntry.PersonalData[1].MaritalStatus",
          transformKey: "ircc_marital_status_5707",
        }),
      ]),
    }),
    buildMappedRequirement({
      packageKey: IMM_5707_PACKAGE_KEY,
      canonicalPath: "client.current_occupation",
      prompt: "What is the applicant's current occupation?",
      helpText: "Use the present occupation exactly as it should appear on the form.",
      inputType: "text",
      validationJson: { required: false },
      sortOrder: 71,
      mappingJson: buildBindingGroup([
        buildBinding({
          xfaPathTemplate: "IMM_5707.page1.SectionA.Applicant.PaddedEntry.PersonalData[1].Occupation",
        }),
      ]),
    }),
    buildMappedRequirement({
      packageKey: IMM_5707_PACKAGE_KEY,
      canonicalPath: "client.marriage_ceremony_in_person",
      prompt: "If the applicant is married, were they physically present at the marriage ceremony?",
      helpText: "Answer this the same way it must appear on IMM 5707 when the applicant is currently married.",
      inputType: "select",
      validationJson: { required: false },
      options: YES_NO_OPTIONS,
      sortOrder: 72,
      mappingJson: buildBindingGroup([
        buildBinding({
          xfaPathTemplate: "IMM_5707.page1.SectionA.Applicant.PaddedEntry.MarriageInPerson.MarriageInPerson.yesno",
          transformKey: "ircc_yes_no_numeric",
        }),
      ]),
    }),
    buildMappedRequirement({
      packageKey: IMM_5707_PACKAGE_KEY,
      canonicalPath: "spouse.accompanying",
      prompt: "Will the spouse or accompanying parent travel to Canada with the applicant?",
      helpText: "Use the exact yes or no that should appear on IMM 5707.",
      inputType: "select",
      validationJson: { required: false },
      options: YES_NO_OPTIONS,
      sortOrder: 73,
      mappingJson: buildBindingGroup([
        buildBinding({
          xfaPathTemplate: "IMM_5707.page1.SectionA.Spouse.PaddedEntry.Accompanying.yesno",
          transformKey: "ircc_yes_no_numeric",
        }),
      ]),
    }),
    buildMappedRequirement({
      packageKey: IMM_5707_PACKAGE_KEY,
      canonicalPath: "spouse.family_name",
      prompt: "What is the spouse or accompanying parent family name?",
      helpText: "Match the passport spelling exactly.",
      inputType: "text",
      validationJson: { required: false, maxLength: 50 },
      sortOrder: 46,
      mappingJson: buildBindingGroup([
        buildBinding({
          xfaPathTemplate: "IMM_5707.page1.SectionA.Spouse.PaddedEntry.PersonalData[0].FamilyName",
        }),
      ]),
    }),
    buildMappedRequirement({
      packageKey: IMM_5707_PACKAGE_KEY,
      canonicalPath: "spouse.given_names",
      prompt: "What are the spouse or accompanying parent given names?",
      helpText: "Include first and middle names exactly as shown on the passport.",
      inputType: "text",
      validationJson: { required: false, maxLength: 50 },
      sortOrder: 47,
      mappingJson: buildBindingGroup([
        buildBinding({
          xfaPathTemplate: "IMM_5707.page1.SectionA.Spouse.PaddedEntry.PersonalData[0].GivenNames",
        }),
      ]),
    }),
    buildMappedRequirement({
      packageKey: IMM_5707_PACKAGE_KEY,
      canonicalPath: "spouse.native_name",
      prompt: "What is the spouse or accompanying parent's name in their native language, if applicable?",
      helpText: "Only complete this when a native-script name is expected on IMM 5707.",
      inputType: "text",
      validationJson: { required: false, maxLength: 100 },
      sortOrder: 48,
      mappingJson: buildBindingGroup([
        buildBinding({
          xfaPathTemplate: "IMM_5707.page1.SectionA.Spouse.PaddedEntry.PersonalData[0].NativeName",
        }),
      ]),
    }),
    buildMappedRequirement({
      packageKey: IMM_5707_PACKAGE_KEY,
      canonicalPath: "spouse.dob",
      prompt: "What is the spouse or accompanying parent's date of birth?",
      helpText: "Use the date shown on the passport.",
      inputType: "date",
      validationJson: { required: false },
      sortOrder: 48,
      mappingJson: buildBindingGroup([
        buildBinding({
          xfaPathTemplate: "IMM_5707.page1.SectionA.Spouse.PaddedEntry.PersonalData[1].DOB",
          transformKey: "ircc_date",
        }),
      ]),
    }),
    buildMappedRequirement({
      packageKey: IMM_5707_PACKAGE_KEY,
      canonicalPath: "spouse.country_of_birth",
      prompt: "In which country was the spouse or accompanying parent born?",
      helpText: "Use the current country name in English.",
      inputType: "select",
      validationJson: { required: false },
      sortOrder: 49,
      mappingJson: buildBindingGroup([
        buildBinding({
          xfaPathTemplate: "IMM_5707.page1.SectionA.Spouse.PaddedEntry.PersonalData[1].COB",
        }),
      ]),
    }),
    buildMappedRequirement({
      packageKey: IMM_5707_PACKAGE_KEY,
      canonicalPath: "spouse.current_address",
      prompt: "What is the spouse or accompanying parent's current address?",
      helpText: "Use the residential address exactly as it should appear on the form.",
      inputType: "structured",
      validationJson: { required: false },
      sortOrder: 54,
      mappingJson: buildBindingGroup([
        buildBinding({
          xfaPathTemplate: "IMM_5707.page1.SectionA.Spouse.PaddedEntry.PersonalData[1].Address",
          transformKey: "ircc_single_line_address",
        }),
      ]),
    }),
    buildMappedRequirement({
      packageKey: IMM_5707_PACKAGE_KEY,
      canonicalPath: "spouse.marital_status",
      prompt: "What is the spouse or accompanying parent's marital status?",
      helpText: "Use the IRCC marital-status wording required by IMM 5707.",
      inputType: "select",
      validationJson: { required: false },
      options: MARITAL_STATUS_OPTIONS,
      sortOrder: 55,
      mappingJson: buildBindingGroup([
        buildBinding({
          xfaPathTemplate: "IMM_5707.page1.SectionA.Spouse.PaddedEntry.PersonalData[1].MaritalStatus",
          transformKey: "ircc_marital_status_5707",
        }),
      ]),
    }),
    buildMappedRequirement({
      packageKey: IMM_5707_PACKAGE_KEY,
      canonicalPath: "spouse.current_occupation",
      prompt: "What is the spouse or accompanying parent's current occupation?",
      helpText: "Use the present occupation exactly as it should appear on IMM 5707.",
      inputType: "text",
      validationJson: { required: false },
      sortOrder: 56,
      mappingJson: buildBindingGroup([
        buildBinding({
          xfaPathTemplate: "IMM_5707.page1.SectionA.Spouse.PaddedEntry.PersonalData[1].Occupation",
        }),
      ]),
    }),
    buildMappedRequirement({
      packageKey: IMM_5707_PACKAGE_KEY,
      canonicalPath: "spouse.marriage_ceremony_in_person",
      prompt: "If the spouse or accompanying parent is married, were they physically present at the marriage ceremony?",
      helpText: "Answer this the same way it must appear on IMM 5707 when that person is currently married.",
      inputType: "select",
      validationJson: { required: false },
      options: YES_NO_OPTIONS,
      sortOrder: 57,
      mappingJson: buildBindingGroup([
        buildBinding({
          xfaPathTemplate: "IMM_5707.page1.SectionA.Spouse.PaddedEntry.MarriageInPerson.MarriageInPerson.yesno",
          transformKey: "ircc_yes_no_numeric",
        }),
      ]),
    }),
    buildMappedRequirement({
      packageKey: IMM_5707_PACKAGE_KEY,
      canonicalPath: "client.parents",
      prompt: "List the applicant's parents exactly as IMM 5707 requires them.",
      helpText: "Provide two parent entries with accompanying status, names, birth details, present address, marital status, and occupation.",
      inputType: "repeating",
      validationJson: {
        required: true,
        structuredKeys: ["accompanying", "family_name", "given_names", "dob", "country_of_birth", "current_address", "marital_status", "current_occupation"],
      },
      sortOrder: 58,
      mappingJson: buildBindingGroup([
        buildBinding({
          xfaPathTemplate: "IMM_5707.page1.SectionA.Parent1.PaddedEntry.Accompanying.yesno",
          sourceIndex: 0,
          valuePath: "accompanying",
          transformKey: "ircc_yes_no_numeric",
        }),
        buildBinding({
          xfaPathTemplate: "IMM_5707.page1.SectionA.Parent1.PaddedEntry.PersonalData[0].FamilyName",
          sourceIndex: 0,
          valuePath: "family_name",
        }),
        buildBinding({
          xfaPathTemplate: "IMM_5707.page1.SectionA.Parent1.PaddedEntry.PersonalData[0].GivenNames",
          sourceIndex: 0,
          valuePath: "given_names",
        }),
        buildBinding({
          xfaPathTemplate: "IMM_5707.page1.SectionA.Parent1.PaddedEntry.PersonalData[0].DOB",
          sourceIndex: 0,
          valuePath: "dob",
          transformKey: "ircc_date",
        }),
        buildBinding({
          xfaPathTemplate: "IMM_5707.page1.SectionA.Parent1.PaddedEntry.PersonalData[1].COB",
          sourceIndex: 0,
          valuePath: "country_of_birth",
        }),
        buildBinding({
          xfaPathTemplate: "IMM_5707.page1.SectionA.Parent1.PaddedEntry.PersonalData[1].Address",
          sourceIndex: 0,
          transformKey: "ircc_address_or_country",
        }),
        buildBinding({
          xfaPathTemplate: "IMM_5707.page1.SectionA.Parent1.PaddedEntry.PersonalData[1].MaritalStatus",
          sourceIndex: 0,
          valuePath: "marital_status",
          transformKey: "ircc_marital_status_5707",
        }),
        buildBinding({
          xfaPathTemplate: "IMM_5707.page1.SectionA.Parent1.PaddedEntry.PersonalData[1].Occupation",
          sourceIndex: 0,
          transformKey: "ircc_occupation_or_deceased",
        }),
        buildBinding({
          xfaPathTemplate: "IMM_5707.page1.SectionA.Parent2.PaddedEntry.Accompanying.yesno",
          sourceIndex: 1,
          valuePath: "accompanying",
          transformKey: "ircc_yes_no_numeric",
        }),
        buildBinding({
          xfaPathTemplate: "IMM_5707.page1.SectionA.Parent2.PaddedEntry.PersonalData[0].FamilyName",
          sourceIndex: 1,
          valuePath: "family_name",
        }),
        buildBinding({
          xfaPathTemplate: "IMM_5707.page1.SectionA.Parent2.PaddedEntry.PersonalData[0].GivenNames",
          sourceIndex: 1,
          valuePath: "given_names",
        }),
        buildBinding({
          xfaPathTemplate: "IMM_5707.page1.SectionA.Parent2.PaddedEntry.PersonalData[0].DOB",
          sourceIndex: 1,
          valuePath: "dob",
          transformKey: "ircc_date",
        }),
        buildBinding({
          xfaPathTemplate: "IMM_5707.page1.SectionA.Parent2.PaddedEntry.PersonalData[1].COB",
          sourceIndex: 1,
          valuePath: "country_of_birth",
        }),
        buildBinding({
          xfaPathTemplate: "IMM_5707.page1.SectionA.Parent2.PaddedEntry.PersonalData[1].Address",
          sourceIndex: 1,
          transformKey: "ircc_address_or_country",
        }),
        buildBinding({
          xfaPathTemplate: "IMM_5707.page1.SectionA.Parent2.PaddedEntry.PersonalData[1].MaritalStatus",
          sourceIndex: 1,
          valuePath: "marital_status",
          transformKey: "ircc_marital_status_5707",
        }),
        buildBinding({
          xfaPathTemplate: "IMM_5707.page1.SectionA.Parent2.PaddedEntry.PersonalData[1].Occupation",
          sourceIndex: 1,
          transformKey: "ircc_occupation_or_deceased",
        }),
      ]),
    }),
    buildMappedRequirement({
      packageKey: IMM_5707_PACKAGE_KEY,
      canonicalPath: "client.children",
      prompt: "List the applicant's children exactly as IMM 5707 requires them.",
      helpText: "Include accompanying status, relationship, names, birth details, present address, marital status, and occupation for each child listed.",
      inputType: "repeating",
      validationJson: {
        required: false,
        structuredKeys: ["accompanying", "relationship", "family_name", "given_names", "dob", "country_of_birth", "current_address", "marital_status", "current_occupation"],
      },
      sortOrder: 59,
      mappingJson: buildBindingGroup([
        buildBinding({
          xfaPathTemplate: "IMM_5707.page1.SectionB.Child[*].PaddedEntry.Accompanying.yesno",
          valuePath: "accompanying",
          repeatIndexStrategy: "canonical_index",
          transformKey: "ircc_yes_no_numeric",
        }),
        buildBinding({
          xfaPathTemplate: "IMM_5707.page1.SectionB.Child[*].PaddedEntry.PersonalData[0].Relationship",
          valuePath: "relationship",
          repeatIndexStrategy: "canonical_index",
        }),
        buildBinding({
          xfaPathTemplate: "IMM_5707.page1.SectionB.Child[*].PaddedEntry.PersonalData[0].FamilyName",
          valuePath: "family_name",
          repeatIndexStrategy: "canonical_index",
        }),
        buildBinding({
          xfaPathTemplate: "IMM_5707.page1.SectionB.Child[*].PaddedEntry.PersonalData[0].GivenNames",
          valuePath: "given_names",
          repeatIndexStrategy: "canonical_index",
        }),
        buildBinding({
          xfaPathTemplate: "IMM_5707.page1.SectionB.Child[*].PaddedEntry.PersonalData[0].DOB",
          valuePath: "dob",
          repeatIndexStrategy: "canonical_index",
          transformKey: "ircc_date",
        }),
        buildBinding({
          xfaPathTemplate: "IMM_5707.page1.SectionB.Child[*].PaddedEntry.PersonalData[1].COB",
          valuePath: "country_of_birth",
          repeatIndexStrategy: "canonical_index",
        }),
        buildBinding({
          xfaPathTemplate: "IMM_5707.page1.SectionB.Child[*].PaddedEntry.PersonalData[1].Address",
          repeatIndexStrategy: "canonical_index",
          transformKey: "ircc_address_or_country",
        }),
        buildBinding({
          xfaPathTemplate: "IMM_5707.page1.SectionB.Child[*].PaddedEntry.PersonalData[1].MaritalStatus",
          valuePath: "marital_status",
          repeatIndexStrategy: "canonical_index",
          transformKey: "ircc_marital_status_5707",
        }),
        buildBinding({
          xfaPathTemplate: "IMM_5707.page1.SectionB.Child[*].PaddedEntry.PersonalData[1].Occupation",
          repeatIndexStrategy: "canonical_index",
          transformKey: "ircc_occupation_or_deceased",
        }),
      ]),
    }),
  ],
  xfaPaths: [
    buildVerifiedXfaPath({
      xfaPathTemplate: "IMM_5707.page1.SectionA.Applicant.PaddedEntry.PersonalData[0].FamilyName",
      fieldType: "text",
      isRequired: true,
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "IMM_5707.page1.SectionA.Applicant.PaddedEntry.PersonalData[0].GivenNames",
      fieldType: "text",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "IMM_5707.page1.SectionA.Applicant.PaddedEntry.PersonalData[0].NativeName",
      fieldType: "text",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "IMM_5707.page1.SectionA.Applicant.PaddedEntry.PersonalData[1].DOB",
      fieldType: "date",
      isRequired: true,
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "IMM_5707.page1.SectionA.Applicant.PaddedEntry.PersonalData[1].COB",
      fieldType: "text",
      isRequired: true,
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "IMM_5707.page1.SectionA.Applicant.PaddedEntry.PersonalData[1].MaritalStatus",
      fieldType: "select",
      isRequired: true,
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "IMM_5707.page1.SectionA.Applicant.PaddedEntry.PersonalData[1].Occupation",
      fieldType: "text",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "IMM_5707.page1.SectionA.Applicant.PaddedEntry.MarriageInPerson.MarriageInPerson.yesno",
      fieldType: "checkbox",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "IMM_5707.page1.SectionA.Spouse.PaddedEntry.Accompanying.yesno",
      fieldType: "checkbox",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "IMM_5707.page1.SectionA.Spouse.PaddedEntry.PersonalData[0].FamilyName",
      fieldType: "text",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "IMM_5707.page1.SectionA.Spouse.PaddedEntry.PersonalData[0].GivenNames",
      fieldType: "text",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "IMM_5707.page1.SectionA.Spouse.PaddedEntry.PersonalData[0].NativeName",
      fieldType: "text",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "IMM_5707.page1.SectionA.Spouse.PaddedEntry.PersonalData[1].DOB",
      fieldType: "date",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "IMM_5707.page1.SectionA.Spouse.PaddedEntry.PersonalData[1].COB",
      fieldType: "text",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "IMM_5707.page1.SectionA.Spouse.PaddedEntry.PersonalData[1].Address",
      fieldType: "text",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "IMM_5707.page1.SectionA.Spouse.PaddedEntry.PersonalData[1].MaritalStatus",
      fieldType: "select",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "IMM_5707.page1.SectionA.Spouse.PaddedEntry.PersonalData[1].Occupation",
      fieldType: "text",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "IMM_5707.page1.SectionA.Spouse.PaddedEntry.MarriageInPerson.MarriageInPerson.yesno",
      fieldType: "checkbox",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "IMM_5707.page1.SectionA.Parent1.PaddedEntry.Accompanying.yesno",
      fieldType: "checkbox",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "IMM_5707.page1.SectionA.Parent1.PaddedEntry.PersonalData[0].FamilyName",
      fieldType: "text",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "IMM_5707.page1.SectionA.Parent1.PaddedEntry.PersonalData[0].GivenNames",
      fieldType: "text",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "IMM_5707.page1.SectionA.Parent1.PaddedEntry.PersonalData[0].DOB",
      fieldType: "date",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "IMM_5707.page1.SectionA.Parent1.PaddedEntry.PersonalData[1].COB",
      fieldType: "text",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "IMM_5707.page1.SectionA.Parent1.PaddedEntry.PersonalData[1].Address",
      fieldType: "text",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "IMM_5707.page1.SectionA.Parent1.PaddedEntry.PersonalData[1].MaritalStatus",
      fieldType: "select",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "IMM_5707.page1.SectionA.Parent1.PaddedEntry.PersonalData[1].Occupation",
      fieldType: "text",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "IMM_5707.page1.SectionA.Parent2.PaddedEntry.Accompanying.yesno",
      fieldType: "checkbox",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "IMM_5707.page1.SectionA.Parent2.PaddedEntry.PersonalData[0].FamilyName",
      fieldType: "text",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "IMM_5707.page1.SectionA.Parent2.PaddedEntry.PersonalData[0].GivenNames",
      fieldType: "text",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "IMM_5707.page1.SectionA.Parent2.PaddedEntry.PersonalData[0].DOB",
      fieldType: "date",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "IMM_5707.page1.SectionA.Parent2.PaddedEntry.PersonalData[1].COB",
      fieldType: "text",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "IMM_5707.page1.SectionA.Parent2.PaddedEntry.PersonalData[1].Address",
      fieldType: "text",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "IMM_5707.page1.SectionA.Parent2.PaddedEntry.PersonalData[1].MaritalStatus",
      fieldType: "select",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "IMM_5707.page1.SectionA.Parent2.PaddedEntry.PersonalData[1].Occupation",
      fieldType: "text",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "IMM_5707.page1.SectionB.Child[*].PaddedEntry.Accompanying.yesno",
      fieldType: "checkbox",
      repeatMode: "repeat_group",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "IMM_5707.page1.SectionB.Child[*].PaddedEntry.PersonalData[0].Relationship",
      fieldType: "text",
      repeatMode: "repeat_group",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "IMM_5707.page1.SectionB.Child[*].PaddedEntry.PersonalData[0].FamilyName",
      fieldType: "text",
      repeatMode: "repeat_group",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "IMM_5707.page1.SectionB.Child[*].PaddedEntry.PersonalData[0].GivenNames",
      fieldType: "text",
      repeatMode: "repeat_group",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "IMM_5707.page1.SectionB.Child[*].PaddedEntry.PersonalData[0].DOB",
      fieldType: "date",
      repeatMode: "repeat_group",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "IMM_5707.page1.SectionB.Child[*].PaddedEntry.PersonalData[1].COB",
      fieldType: "text",
      repeatMode: "repeat_group",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "IMM_5707.page1.SectionB.Child[*].PaddedEntry.PersonalData[1].Address",
      fieldType: "text",
      repeatMode: "repeat_group",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "IMM_5707.page1.SectionB.Child[*].PaddedEntry.PersonalData[1].MaritalStatus",
      fieldType: "select",
      repeatMode: "repeat_group",
    }),
    buildVerifiedXfaPath({
      xfaPathTemplate: "IMM_5707.page1.SectionB.Child[*].PaddedEntry.PersonalData[1].Occupation",
      fieldType: "text",
      repeatMode: "repeat_group",
    }),
  ],
  samplePayloadJson: {
    client: {
      family_name: "Khan",
      given_names: "Aarav",
      native_name: "عارف خان",
      dob: "2013-02-05",
      country_of_birth: "United Arab Emirates",
      marital_status: "single",
      current_occupation: "Student",
      marriage_ceremony_in_person: "no",
      parents: [
        {
          accompanying: "yes",
          family_name: "Khan",
          given_names: "Noor",
          dob: "1988-12-11",
          country_of_birth: "Pakistan",
          current_address: "Dubai, United Arab Emirates",
          marital_status: "married",
          current_occupation: "Teacher",
        },
        {
          accompanying: "yes",
          family_name: "Khan",
          given_names: "Farid",
          dob: "1986-07-20",
          country_of_birth: "Pakistan",
          current_address: "Dubai, United Arab Emirates",
          marital_status: "married",
          current_occupation: "Operations Manager",
        },
      ],
      children: [
        {
          accompanying: "no",
          relationship: "brother",
          family_name: "Khan",
          given_names: "Omar",
          dob: "2016-04-10",
          country_of_birth: "United Arab Emirates",
          current_address: "Dubai, United Arab Emirates",
          marital_status: "single",
          current_occupation: "Student",
        },
      ],
    },
    spouse: {
      family_name: "Khan",
      given_names: "Noor",
      native_name: "نور خان",
      accompanying: "yes",
      dob: "1988-12-11",
      country_of_birth: "Pakistan",
      current_address: {
        street_number: "44",
        street_name: "Al Wasl Road",
        city: "Dubai",
        province_state: "Dubai",
        postal_code: "",
        country: "United Arab Emirates",
      },
      marital_status: "married",
      current_occupation: "Teacher",
      marriage_ceremony_in_person: "yes",
    },
  },
};
