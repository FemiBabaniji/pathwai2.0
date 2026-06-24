import type { SmartIntakeBankFormSufficiencyAudit, SmartIntakeBankFormSufficiencyStatus, SmartIntakeBankFormWorkflowClass, SmartIntakeFormTemplateVersion } from "./types";

type FormSufficiencyBlueprint = {
  pdfFieldCount: number;
  majorSections: readonly { label: string; canonicalPaths: readonly string[] }[];
};

const FORM_SUFFICIENCY_BLUEPRINTS: Record<string, FormSufficiencyBlueprint> = {
  "IMM 0008": {
    pdfFieldCount: 389,
    majorSections: [
      { label: "application selection and family count", canonicalPaths: ["client.pr_application_selection_details"] },
      { label: "interview preferences", canonicalPaths: ["client.interview_preferences"] },
      { label: "identity and citizenship", canonicalPaths: ["client.family_name", "client.given_names", "client.country_of_citizenship"] },
      { label: "residence status history", canonicalPaths: ["client.current_residence_status_history"] },
      { label: "last entry to Canada", canonicalPaths: ["client.last_entry_to_canada_details"] },
      { label: "national identity document", canonicalPaths: ["client.national_identity_document_details"] },
      { label: "marital and family composition", canonicalPaths: ["client.marital_status", "client.children", "spouse.family_name"] },
      { label: "education and language details", canonicalPaths: ["client.highest_education_level", "client.years_of_education", "client.language_test_details"] },
      { label: "Quebec or provincial selection details", canonicalPaths: ["client.intended_destination_province", "client.quebec_selection_certificate_details"] },
    ],
  },
  "IMM 0008 DEP": {
    pdfFieldCount: 89,
    majorSections: [
      { label: "additional dependant rows", canonicalPaths: ["additional_dependants.entries"] },
    ],
  },
  "IMM 5669": {
    pdfFieldCount: 329,
    majorSections: [
      { label: "identity and aliases", canonicalPaths: ["client.family_name", "client.previous_names"] },
      { label: "address history", canonicalPaths: ["client.address_history_10y"] },
      { label: "education history", canonicalPaths: ["client.education_history"] },
      { label: "employment history", canonicalPaths: ["client.employment_history_10y"] },
      { label: "organization and military disclosures", canonicalPaths: ["client.org_memberships_10y", "client.military_service_compulsory"] },
      { label: "travel, refusals, and removals", canonicalPaths: ["client.travel_history_10y", "client.refused_visa_any_country", "client.deported_or_removed"] },
    ],
  },
  "IMM 5645": {
    pdfFieldCount: 148,
    majorSections: [
      { label: "applicant identity", canonicalPaths: ["client.family_name", "client.given_names"] },
      { label: "spouse or partner details", canonicalPaths: ["spouse.family_name", "spouse.dob"] },
      { label: "children details", canonicalPaths: ["client.children"] },
      { label: "parents and siblings", canonicalPaths: ["client.parents", "client.siblings"] },
    ],
  },
  "IMM 5406": {
    pdfFieldCount: 75,
    majorSections: [
      { label: "applicant identity", canonicalPaths: ["client.family_name", "client.given_names"] },
      { label: "parents and siblings", canonicalPaths: ["client.parents", "client.siblings"] },
      { label: "children details", canonicalPaths: ["client.children"] },
      { label: "spouse family details", canonicalPaths: ["spouse.parents", "spouse.siblings"] },
    ],
  },
  "IMM 5562": {
    pdfFieldCount: 49,
    majorSections: [
      { label: "applicant identity", canonicalPaths: ["client.family_name", "client.given_names"] },
      { label: "applicant travel history", canonicalPaths: ["client.travel_history_10y"] },
      { label: "spouse travel history", canonicalPaths: ["spouse.travel_history_10y"] },
    ],
  },
  "IMM 5476": {
    pdfFieldCount: 76,
    majorSections: [
      { label: "client identity", canonicalPaths: ["client.family_name", "client.given_names"] },
      { label: "representative identity", canonicalPaths: ["representative.full_name", "representative.cicc_number"] },
      { label: "representative organization and contact details", canonicalPaths: ["representative.organization_contact_details"] },
      { label: "appointment or cancellation request", canonicalPaths: ["representative.appointment_request", "representative.scope_of_authority"] },
    ],
  },
  "IMM 1344": {
    pdfFieldCount: 344,
    majorSections: [
      { label: "principal applicant identity", canonicalPaths: ["client.family_name", "client.given_names"] },
      { label: "sponsor identity and status", canonicalPaths: ["sponsor.full_name", "sponsor.status_in_canada"] },
      { label: "sponsor eligibility declarations", canonicalPaths: ["sponsor.eligibility_declarations"] },
      { label: "co-signer details", canonicalPaths: ["sponsor.co_signer_details"] },
      { label: "prior sponsorship commitments", canonicalPaths: ["sponsor.previous_sponsorship_commitments"] },
    ],
  },
  "IMM 5532": {
    pdfFieldCount: 344,
    majorSections: [
      { label: "relationship timeline", canonicalPaths: ["relationship.history"] },
      { label: "cohabitation history", canonicalPaths: ["relationship.cohabitation_history"] },
      { label: "shared responsibilities", canonicalPaths: ["relationship.shared_responsibilities"] },
      { label: "relationship evidence summary", canonicalPaths: ["relationship.relationship_evidence_summary"] },
    ],
  },
  "IMM 5409": {
    pdfFieldCount: 64,
    majorSections: [
      { label: "common-law declarants", canonicalPaths: ["relationship.declarants_for_common_law"] },
      { label: "cohabitation history", canonicalPaths: ["relationship.cohabitation_history"] },
      { label: "declaration context", canonicalPaths: ["relationship.common_law_declaration_context"] },
    ],
  },
  "IMM 1294": {
    pdfFieldCount: 306,
    majorSections: [
      { label: "identity and passport details", canonicalPaths: ["client.family_name", "client.passport_number"] },
      { label: "residence status history", canonicalPaths: ["client.current_residence_status_history"] },
      { label: "national identity document", canonicalPaths: ["client.national_identity_document_details"] },
      { label: "school and program details", canonicalPaths: ["client.study_permit_school_details", "client.dli_number"] },
      { label: "study stay plan and funds", canonicalPaths: ["client.study_permit_stay_plan", "client.proof_of_funds_amount_cad", "client.living_expense_funds"] },
      { label: "custodian details", canonicalPaths: ["client.custodian_details"] },
    ],
  },
  "IMM 5709": {
    pdfFieldCount: 316,
    majorSections: [
      { label: "identity and passport details", canonicalPaths: ["client.family_name", "client.passport_number"] },
      { label: "current residence status", canonicalPaths: ["client.current_residence_status_history"] },
      { label: "student status request details", canonicalPaths: ["client.student_status_extension_details"] },
      { label: "school and program details", canonicalPaths: ["client.study_permit_school_details", "client.intended_program_of_study"] },
      { label: "recent address and activity history", canonicalPaths: ["client.address_history_5y", "client.employment_history_10y"] },
      { label: "last entry to Canada", canonicalPaths: ["client.last_entry_to_canada_details"] },
    ],
  },
  "IMM 5257 SCH1": {
    pdfFieldCount: 118,
    majorSections: [
      { label: "prior immigration applications", canonicalPaths: ["client.previous_canada_applications", "client.refused_visa_any_country"] },
      { label: "criminality and removals", canonicalPaths: ["client.criminal_history", "client.deported_or_removed"] },
      { label: "military and organizations", canonicalPaths: ["client.military_service_compulsory", "client.org_memberships_10y"] },
      { label: "schedule 1 additional details", canonicalPaths: ["client.temporary_resident_schedule1_details"] },
    ],
  },
  "IMM 1295": {
    pdfFieldCount: 303,
    majorSections: [
      { label: "identity and passport details", canonicalPaths: ["client.family_name", "client.passport_number"] },
      { label: "current residence status", canonicalPaths: ["client.current_residence_status_history"] },
      { label: "national identity document", canonicalPaths: ["client.national_identity_document_details"] },
      { label: "work offer details", canonicalPaths: ["client.work_permit_offer_details", "client.lmia_number", "client.lmia_exempt_code"] },
      { label: "education and employment history", canonicalPaths: ["client.highest_education_level", "client.education_history", "client.employment_history_10y"] },
      { label: "travel and immigration history", canonicalPaths: ["client.travel_to_canada_history", "client.previous_canada_applications"] },
    ],
  },
  "IMM 5710": {
    pdfFieldCount: 308,
    majorSections: [
      { label: "identity and passport details", canonicalPaths: ["client.family_name", "client.passport_number"] },
      { label: "current residence status", canonicalPaths: ["client.current_residence_status_history"] },
      { label: "national identity document", canonicalPaths: ["client.national_identity_document_details"] },
      { label: "worker status request details", canonicalPaths: ["client.worker_status_extension_details"] },
      { label: "work offer details", canonicalPaths: ["client.work_permit_offer_details", "client.lmia_number"] },
      { label: "recent address and employment history", canonicalPaths: ["client.address_history_5y", "client.employment_history_10y"] },
    ],
  },
  "IMM 5707": {
    pdfFieldCount: 79,
    majorSections: [
      { label: "applicant identity", canonicalPaths: ["client.family_name", "client.given_names"] },
      { label: "parents and siblings", canonicalPaths: ["client.parents", "client.siblings"] },
      { label: "children and accompaniment details", canonicalPaths: ["child.school_name_country", "child.accompanying_with_whom", "child.custody_documentation"] },
    ],
  },
  "IMM 5257": {
    pdfFieldCount: 303,
    majorSections: [
      { label: "identity and passport details", canonicalPaths: ["client.family_name", "client.passport_number"] },
      { label: "current residence status", canonicalPaths: ["client.current_residence_status_history"] },
      { label: "national identity document", canonicalPaths: ["client.national_identity_document_details"] },
      { label: "visit purpose and dates", canonicalPaths: ["client.visitor_visa_trip_details"] },
      { label: "host or inviter details", canonicalPaths: ["client.host_or_inviter_details"] },
      { label: "funds and travel history", canonicalPaths: ["client.available_funds_for_trip_cad", "client.proof_of_funds_amount_cad", "client.travel_to_canada_history"] },
    ],
  },
  "IMM 5444": {
    pdfFieldCount: 176,
    majorSections: [
      { label: "identity and PR status", canonicalPaths: ["client.family_name", "client.pr_card_number", "client.pr_landing_date"] },
      { label: "application details", canonicalPaths: ["client.pr_card_application_details"] },
      { label: "recent address history", canonicalPaths: ["client.address_history_5y"] },
      { label: "residency obligation history", canonicalPaths: ["client.pr_card_residency_history_5y"] },
      { label: "travel history to Canada", canonicalPaths: ["client.travel_to_canada_history"] },
    ],
  },
  "CIT 0002": {
    pdfFieldCount: 338,
    majorSections: [
      { label: "identity and current contact details", canonicalPaths: ["client.family_name", "client.current_address", "client.email"] },
      { label: "permanent residence and physical presence", canonicalPaths: ["client.pr_landing_date", "client.physical_presence_days", "client.absences_from_canada"] },
      { label: "tax and recent address history", canonicalPaths: ["client.tax_filing_history", "client.address_history_5y"] },
      { label: "activity history during the eligibility period", canonicalPaths: ["client.citizenship_activity_history_5y"] },
      { label: "adult citizenship eligibility details", canonicalPaths: ["client.citizenship_adult_eligibility_details"] },
    ],
  },
  "CIT 0003": {
    pdfFieldCount: 261,
    majorSections: [
      { label: "minor identity and contact details", canonicalPaths: ["client.family_name", "client.current_address", "client.email"] },
      { label: "guardian and custody details", canonicalPaths: ["client.citizenship_minor_guardian_details"] },
      { label: "minor status details", canonicalPaths: ["client.pr_landing_date", "client.citizenship_minor_status_details"] },
      { label: "school and consent details", canonicalPaths: ["client.citizenship_minor_school_and_consent"] },
      { label: "recent address history", canonicalPaths: ["client.address_history_5y"] },
    ],
  },
};

function evaluateCurrentTargetStatus(gapCount: number, totalSections: number): SmartIntakeBankFormSufficiencyStatus {
  if (gapCount === 0) return "sufficient";
  if (gapCount <= Math.max(1, Math.floor(totalSections / 3))) return "partial";
  return "insufficient";
}

export function buildSmartIntakeBankFormSufficiencyAudit(args: { version: SmartIntakeFormTemplateVersion; workflowClass: SmartIntakeBankFormWorkflowClass; normalizedTo: readonly string[] }): SmartIntakeBankFormSufficiencyAudit {
  const questionCount = args.version.bankRequirements?.length ?? 0;
  const normalizedTarget = args.normalizedTo.length > 0 ? args.normalizedTo.join(" / ") : null;
  const blueprint = FORM_SUFFICIENCY_BLUEPRINTS[args.version.officialFormCode] ?? null;

  if (args.workflowClass !== "current_pdf_target") {
    return {
      status: args.workflowClass,
      majorSectionGaps: [],
      canonicalQuestionCount: questionCount,
      pdfFieldCount: blueprint?.pdfFieldCount ?? null,
      normalizedTarget,
    };
  }

  if (!blueprint) {
    return {
      status: "partial",
      majorSectionGaps: ["No sufficiency blueprint is registered for this current IRCC form yet."],
      canonicalQuestionCount: questionCount,
      pdfFieldCount: null,
      normalizedTarget,
    };
  }

  const questionSet = new Set((args.version.bankRequirements ?? []).map((requirement) => requirement.canonicalIdentifier));
  const majorSectionGaps = blueprint.majorSections
    .filter((section) => section.canonicalPaths.some((path) => !questionSet.has(path)))
    .map((section) => section.label);

  return {
    status: evaluateCurrentTargetStatus(majorSectionGaps.length, blueprint.majorSections.length),
    majorSectionGaps,
    canonicalQuestionCount: questionCount,
    pdfFieldCount: blueprint.pdfFieldCount,
    normalizedTarget,
  };
}
