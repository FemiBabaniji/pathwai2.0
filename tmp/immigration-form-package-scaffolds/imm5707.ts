import type { OfficialImmigrationFormPackage } from "@/lib/immigration/smart-intakes/official-form-packages";

export const IMM5707_OFFICIAL_PACKAGE: OfficialImmigrationFormPackage = {
  "key": "ircc_imm5707_2023_01_01",
  "slug": "imm5707",
  "officialFormCode": "IMM 5707",
  "title": "Family Information Form – Visitors, Students and Workers",
  "versionLabel": "ircc-2023-01-xfa",
  "effectiveDate": "2023-01-01",
  "sourceUrl": "https://www.canada.ca/content/dam/ircc/documents/pdf/english/kits/forms/imm5707/01-01-2023/imm5707e.pdf",
  "answerScopeStrategy": "selected_person",
  "preferredPdfAdapter": "python-pikepdf-xfa",
  "generationCapabilities": {
    "workflowKind": "xfa_dataset_pdf",
    "supportsAutomatedPdfGeneration": true,
    "requiresValidationWorkflow": false,
    "requires2dBarcode": false,
    "requiresManualSignature": false,
    "requiresPortalSubmission": false,
    "notes": []
  },
  "assetFileName": "imm5707e.pdf",
  "assetStoragePath": "storage://immigration-form-assets/ircc/imm_5707/2023-01/imm5707e.pdf",
  "requirements": [
    {
      "canonicalPath": "client.family_name",
      "prompt": "What is your family name (last name) as shown on your passport?",
      "helpText": "Match the spelling exactly as it appears in the machine-readable zone of your passport, including any hyphens or accents. Do not abbreviate. If your passport shows only one name, enter it here and leave given names blank.",
      "inputType": "text",
      "validationJson": {
        "required": true,
        "raw": "required, max 50 chars, Latin script with accents allowed",
        "inputTypeRaw": "text",
        "maxLength": 50,
        "sourceSectionKey": "1.1",
        "sourceHeading": "### 1.1 - `client.family_name`"
      },
      "options": [],
      "sortOrder": 1,
      "formatterKey": null,
      "mappingJson": {},
      "metadata": {
        "source": "official_package_scaffold",
        "mappingStatus": "placeholder",
        "onboardingState": "needs_mapping",
        "sourceSectionKey": "1.1"
      }
    },
    {
      "canonicalPath": "client.given_names",
      "prompt": "What are your given (first and middle) names as shown on your passport?",
      "helpText": "Include all given names exactly as on your passport. If your passport shows only one name, leave this field blank - do not enter \"FNU\" or \"NMN\" unless the passport itself uses those.",
      "inputType": "text",
      "validationJson": {
        "required": false,
        "raw": "optional, max 50 chars",
        "inputTypeRaw": "text",
        "maxLength": 50,
        "sourceSectionKey": "1.2",
        "sourceHeading": "### 1.2 - `client.given_names`"
      },
      "options": [],
      "sortOrder": 2,
      "formatterKey": null,
      "mappingJson": {},
      "metadata": {
        "source": "official_package_scaffold",
        "mappingStatus": "placeholder",
        "onboardingState": "needs_mapping",
        "sourceSectionKey": "1.2"
      }
    },
    {
      "canonicalPath": "client.dob",
      "prompt": "What is your date of birth?",
      "helpText": "Enter as YYYY-MM-DD. If only the year is known, use asterisks for unknown month/day (e.g., 1991-**-**). For dates from non-Gregorian calendars (Hijri, Bikram Sambat), convert to Gregorian using the original document.",
      "inputType": "date",
      "validationJson": {
        "required": true,
        "raw": "required, must be in past, ISO 8601",
        "inputTypeRaw": "date",
        "sourceSectionKey": "1.4",
        "sourceHeading": "### 1.4 - `client.dob`"
      },
      "options": [],
      "sortOrder": 4,
      "formatterKey": null,
      "mappingJson": {},
      "metadata": {
        "source": "official_package_scaffold",
        "mappingStatus": "placeholder",
        "onboardingState": "needs_mapping",
        "sourceSectionKey": "1.4"
      }
    },
    {
      "canonicalPath": "client.sex",
      "prompt": "What is the sex marker on your current passport or ID?",
      "helpText": "Choose Male, Female, or Another gender. If your gender identity differs from your passport, you may need form IRM 0002 - flag this with your consultant.",
      "inputType": "select",
      "validationJson": {
        "required": true,
        "raw": "required",
        "inputTypeRaw": "select",
        "sourceSectionKey": "1.5",
        "sourceHeading": "### 1.5 - `client.sex`"
      },
      "options": [],
      "sortOrder": 5,
      "formatterKey": null,
      "mappingJson": {},
      "metadata": {
        "source": "official_package_scaffold",
        "mappingStatus": "placeholder",
        "onboardingState": "needs_mapping",
        "sourceSectionKey": "1.5"
      }
    },
    {
      "canonicalPath": "client.country_of_birth",
      "prompt": "In which country were you born?",
      "helpText": "Use the country's name as it currently exists. If you were born in a country that no longer exists (e.g., USSR, Yugoslavia), use the current country name and add a note in the address-history section.",
      "inputType": "select",
      "validationJson": {
        "required": true,
        "raw": "required",
        "inputTypeRaw": "select (ISO 3166 country list)",
        "sourceSectionKey": "1.6",
        "sourceHeading": "### 1.6 - `client.country_of_birth`"
      },
      "options": [],
      "sortOrder": 6,
      "formatterKey": null,
      "mappingJson": {},
      "metadata": {
        "source": "official_package_scaffold",
        "mappingStatus": "placeholder",
        "onboardingState": "needs_mapping",
        "sourceSectionKey": "1.6"
      }
    },
    {
      "canonicalPath": "client.city_of_birth",
      "prompt": "In which city or town were you born?",
      "helpText": "Use the city name as shown on your birth certificate or passport. Use English Latin transliteration if the original is in another script.",
      "inputType": "text",
      "validationJson": {
        "required": true,
        "raw": "required, max 50 chars",
        "inputTypeRaw": "text",
        "maxLength": 50,
        "sourceSectionKey": "1.7",
        "sourceHeading": "### 1.7 - `client.city_of_birth`"
      },
      "options": [],
      "sortOrder": 7,
      "formatterKey": null,
      "mappingJson": {},
      "metadata": {
        "source": "official_package_scaffold",
        "mappingStatus": "placeholder",
        "onboardingState": "needs_mapping",
        "sourceSectionKey": "1.7"
      }
    },
    {
      "canonicalPath": "client.country_of_citizenship",
      "prompt": "What is your country of citizenship?",
      "helpText": "If you hold dual or multiple citizenships, list all in the next question. Stateless applicants should select \"Stateless\" and provide explanation under address history.",
      "inputType": "select",
      "validationJson": {
        "required": true,
        "raw": "required",
        "inputTypeRaw": "select (ISO 3166 country list)",
        "sourceSectionKey": "1.8",
        "sourceHeading": "### 1.8 - `client.country_of_citizenship`"
      },
      "options": [],
      "sortOrder": 8,
      "formatterKey": null,
      "mappingJson": {},
      "metadata": {
        "source": "official_package_scaffold",
        "mappingStatus": "placeholder",
        "onboardingState": "needs_mapping",
        "sourceSectionKey": "1.8"
      }
    },
    {
      "canonicalPath": "client.current_address",
      "prompt": "What is your current residential address?",
      "helpText": "Where you actually live, not a P.O. Box. Used for correspondence unless you specify a different mailing address.",
      "inputType": "structured",
      "validationJson": {
        "required": true,
        "raw": "required",
        "inputTypeRaw": "structured { unit, street_number, street_name, city, province_state, postal_code, country }",
        "sourceSectionKey": "3.1",
        "sourceHeading": "### 3.1 - `client.current_address`"
      },
      "options": [],
      "sortOrder": 24,
      "formatterKey": null,
      "mappingJson": {},
      "metadata": {
        "source": "official_package_scaffold",
        "mappingStatus": "placeholder",
        "onboardingState": "needs_mapping",
        "sourceSectionKey": "3.1"
      }
    },
    {
      "canonicalPath": "client.email",
      "prompt": "What is your email address?",
      "helpText": "Use a personal email you check daily. IRCC sends time-sensitive requests to this address with deadlines as short as 7 days.",
      "inputType": "text",
      "validationJson": {
        "required": true,
        "raw": "required, must be valid email",
        "inputTypeRaw": "email",
        "sourceSectionKey": "3.4",
        "sourceHeading": "### 3.4 - `client.email`"
      },
      "options": [],
      "sortOrder": 27,
      "formatterKey": null,
      "mappingJson": {},
      "metadata": {
        "source": "official_package_scaffold",
        "mappingStatus": "placeholder",
        "onboardingState": "needs_mapping",
        "sourceSectionKey": "3.4"
      }
    },
    {
      "canonicalPath": "client.phone_primary",
      "prompt": "What is your primary phone number?",
      "helpText": "Include country code. Use the number where you can be reached during business hours.",
      "inputType": "text",
      "validationJson": {
        "required": true,
        "raw": "required, E.164 format",
        "inputTypeRaw": "phone (with country code)",
        "sourceSectionKey": "3.5",
        "sourceHeading": "### 3.5 - `client.phone_primary`"
      },
      "options": [],
      "sortOrder": 28,
      "formatterKey": null,
      "mappingJson": {},
      "metadata": {
        "source": "official_package_scaffold",
        "mappingStatus": "placeholder",
        "onboardingState": "needs_mapping",
        "sourceSectionKey": "3.5"
      }
    },
    {
      "canonicalPath": "client.marital_status",
      "prompt": "What is your current marital status?",
      "helpText": "Single, Married, Common-Law (lived together 12+ continuous months), Separated, Divorced, Widowed, or Annulled. Common-law has specific 12-month cohabitation requirement.",
      "inputType": "select",
      "validationJson": {
        "required": true,
        "raw": "required",
        "inputTypeRaw": "select [Single, Married, Common-Law, Separated, Divorced, Widowed, Annulled, Legally Separated]",
        "sourceSectionKey": "4.1",
        "sourceHeading": "### 4.1 - `client.marital_status`"
      },
      "options": [
        {
          "id": "single",
          "label": "Single"
        },
        {
          "id": "married",
          "label": "Married"
        },
        {
          "id": "common_law",
          "label": "Common-Law"
        },
        {
          "id": "separated",
          "label": "Separated"
        },
        {
          "id": "divorced",
          "label": "Divorced"
        },
        {
          "id": "widowed",
          "label": "Widowed"
        },
        {
          "id": "annulled",
          "label": "Annulled"
        },
        {
          "id": "legally_separated",
          "label": "Legally Separated"
        }
      ],
      "sortOrder": 34,
      "formatterKey": null,
      "mappingJson": {},
      "metadata": {
        "source": "official_package_scaffold",
        "mappingStatus": "placeholder",
        "onboardingState": "needs_mapping",
        "sourceSectionKey": "4.1"
      }
    },
    {
      "canonicalPath": "client.parents",
      "prompt": "List your parents (biological, adoptive, or step-parents who raised you).",
      "helpText": "Required even if parents are deceased. If unknown (e.g., orphan), enter \"unknown\" and explain in additional info.",
      "inputType": "repeating",
      "validationJson": {
        "required": true,
        "raw": "required, exactly 2 entries unless documented otherwise",
        "inputTypeRaw": "repeating { relationship: select [mother, father, step, adoptive], family_name, given_names, dob, country_of_birth, current_country, deceased: boolean, deceased_date: date, current_occupation: text }",
        "sourceSectionKey": "4.9",
        "sourceHeading": "### 4.9 - `client.parents`"
      },
      "options": [
        {
          "id": "mother",
          "label": "mother"
        },
        {
          "id": "father",
          "label": "father"
        },
        {
          "id": "step",
          "label": "step"
        },
        {
          "id": "adoptive",
          "label": "adoptive"
        }
      ],
      "sortOrder": 42,
      "formatterKey": null,
      "mappingJson": {},
      "metadata": {
        "source": "official_package_scaffold",
        "mappingStatus": "placeholder",
        "onboardingState": "needs_mapping",
        "sourceSectionKey": "4.9"
      }
    },
    {
      "canonicalPath": "client.siblings",
      "prompt": "List all your siblings (full, half, step, adoptive).",
      "helpText": "Required by IMM 5406 and IMM 5645. Include deceased siblings. Half-siblings and step-siblings count.",
      "inputType": "repeating",
      "validationJson": {
        "required": true,
        "raw": "required",
        "inputTypeRaw": "repeating { full_name, dob, country_of_birth, current_country, marital_status, current_occupation, deceased: boolean }",
        "sourceSectionKey": "4.10",
        "sourceHeading": "### 4.10 - `client.siblings`"
      },
      "options": [],
      "sortOrder": 43,
      "formatterKey": null,
      "mappingJson": {},
      "metadata": {
        "source": "official_package_scaffold",
        "mappingStatus": "placeholder",
        "onboardingState": "needs_mapping",
        "sourceSectionKey": "4.10"
      }
    },
    {
      "canonicalPath": "client.application_fee_paid",
      "prompt": "Have you paid the IRCC application fee?",
      "helpText": "Receipt number required. PR fees, TRV fees, biometric fees all separately tracked.",
      "inputType": "structured",
      "validationJson": {
        "required": true,
        "raw": "required for filing",
        "inputTypeRaw": "structured { fee_type: select, amount: number, receipt_number: text, paid_date: date }",
        "sourceSectionKey": "10.8",
        "sourceHeading": "### 10.8 - `client.application_fee_paid`"
      },
      "options": [],
      "sortOrder": 100,
      "formatterKey": null,
      "mappingJson": {},
      "metadata": {
        "source": "official_package_scaffold",
        "mappingStatus": "placeholder",
        "onboardingState": "needs_mapping",
        "sourceSectionKey": "10.8"
      }
    },
    {
      "canonicalPath": "child.school_name_country",
      "prompt": "What is the name and country of your child's current school?",
      "helpText": "Required for children old enough to attend school but only on temporary resident applications.",
      "inputType": "structured",
      "validationJson": {
        "raw": "conditional on child age >= 5",
        "inputTypeRaw": "structured { name, country, type: select [public, private, religious, homeschool] }",
        "conditional": true,
        "sourceSectionKey": "14.1",
        "sourceHeading": "### 14.1 - `child.school_name_country`"
      },
      "options": [
        {
          "id": "public",
          "label": "public"
        },
        {
          "id": "private",
          "label": "private"
        },
        {
          "id": "religious",
          "label": "religious"
        },
        {
          "id": "homeschool",
          "label": "homeschool"
        }
      ],
      "sortOrder": 122,
      "formatterKey": null,
      "mappingJson": {},
      "metadata": {
        "source": "official_package_scaffold",
        "mappingStatus": "placeholder",
        "onboardingState": "needs_mapping",
        "sourceSectionKey": "14.1"
      }
    },
    {
      "canonicalPath": "child.accompanying_with_whom",
      "prompt": "If accompanying, who is the child travelling with?",
      "helpText": "Both parents, principal applicant only, spouse only, or guardian. Affects custody documentation requirements.",
      "inputType": "select",
      "validationJson": {
        "required": true,
        "raw": "required if child is accompanying",
        "inputTypeRaw": "select [Both parents, Principal applicant only, Spouse only, Guardian, Other]",
        "sourceSectionKey": "14.2",
        "sourceHeading": "### 14.2 - `child.accompanying_with_whom`"
      },
      "options": [
        {
          "id": "both_parents",
          "label": "Both parents"
        },
        {
          "id": "principal_applicant_only",
          "label": "Principal applicant only"
        },
        {
          "id": "spouse_only",
          "label": "Spouse only"
        },
        {
          "id": "guardian",
          "label": "Guardian"
        },
        {
          "id": "other",
          "label": "Other"
        }
      ],
      "sortOrder": 123,
      "formatterKey": null,
      "mappingJson": {},
      "metadata": {
        "source": "official_package_scaffold",
        "mappingStatus": "placeholder",
        "onboardingState": "needs_mapping",
        "sourceSectionKey": "14.2"
      }
    },
    {
      "canonicalPath": "child.custody_documentation",
      "prompt": "If only one parent is accompanying, do you have custody documentation?",
      "helpText": "If parents are separated/divorced, IRCC needs custody decree, consent letter from non-accompanying parent, or death certificate.",
      "inputType": "structured",
      "validationJson": {
        "raw": "conditional on accompanying = true and one parent only",
        "inputTypeRaw": "boolean + file upload",
        "conditional": true,
        "sourceSectionKey": "14.3",
        "sourceHeading": "### 14.3 - `child.custody_documentation`"
      },
      "options": [],
      "sortOrder": 124,
      "formatterKey": null,
      "mappingJson": {},
      "metadata": {
        "source": "official_package_scaffold",
        "mappingStatus": "placeholder",
        "onboardingState": "needs_mapping",
        "sourceSectionKey": "14.3"
      }
    }
  ],
  "xfaPaths": [
    {
      "xfaPathTemplate": "IMM_5707.SaveButton1",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "IMM_5707.ResetButton1",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "IMM_5707.PrintButton1",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "IMM_5707.ValidateButton1",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "IMM_5707.CurrentPage",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "IMM_5707.SaveButton2",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "IMM_5707.ResetButton2",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "IMM_5707.PrintButton2",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "IMM_5707.ValidateButton2",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "IMM_5707.FormNumber",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "IMM_5707.totPage",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "IMM_5707.page1.Instructions.link",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "IMM_5707.page1.SectionA.Applicant.PaddedEntry.PersonalData[0].FamilyName",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "IMM_5707.page1.SectionA.Applicant.PaddedEntry.PersonalData[0].GivenNames",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "IMM_5707.page1.SectionA.Applicant.PaddedEntry.PersonalData[0].NativeName",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "IMM_5707.page1.SectionA.Applicant.PaddedEntry.PersonalData[1].DOB",
      "xfaDatasetPath": null,
      "fieldType": "date",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "IMM_5707.page1.SectionA.Applicant.PaddedEntry.PersonalData[1].COB",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "IMM_5707.page1.SectionA.Applicant.PaddedEntry.PersonalData[1].MaritalStatus",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "IMM_5707.page1.SectionA.Applicant.PaddedEntry.PersonalData[1].Occupation",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "IMM_5707.page1.SectionA.Applicant.PaddedEntry.MarriageInPerson.MarriageInPerson.yesno",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "IMM_5707.page1.SectionA.Applicant.PaddedEntry.MarriageInPerson.MarriageInPerson.yesno.yes",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "IMM_5707.page1.SectionA.Applicant.PaddedEntry.MarriageInPerson.MarriageInPerson.yesno.no",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "IMM_5707.page1.SectionA.Spouse.Relationship.link[0]",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "IMM_5707.page1.SectionA.Spouse.Relationship.link[1]",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "IMM_5707.page1.SectionA.Spouse.PaddedEntry.Accompanying.yesno",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "IMM_5707.page1.SectionA.Spouse.PaddedEntry.Accompanying.yesno.yes",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "IMM_5707.page1.SectionA.Spouse.PaddedEntry.Accompanying.yesno.no",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "IMM_5707.page1.SectionA.Spouse.PaddedEntry.PersonalData[0].FamilyName",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "IMM_5707.page1.SectionA.Spouse.PaddedEntry.PersonalData[0].GivenNames",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "IMM_5707.page1.SectionA.Spouse.PaddedEntry.PersonalData[0].NativeName",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "IMM_5707.page1.SectionA.Spouse.PaddedEntry.PersonalData[1].DOB",
      "xfaDatasetPath": null,
      "fieldType": "date",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "IMM_5707.page1.SectionA.Spouse.PaddedEntry.PersonalData[1].COB",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "IMM_5707.page1.SectionA.Spouse.PaddedEntry.PersonalData[1].Address",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "IMM_5707.page1.SectionA.Spouse.PaddedEntry.PersonalData[1].MaritalStatus",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "IMM_5707.page1.SectionA.Spouse.PaddedEntry.PersonalData[1].Occupation",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "IMM_5707.page1.SectionA.Spouse.PaddedEntry.MarriageInPerson.MarriageInPerson.yesno",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "IMM_5707.page1.SectionA.Spouse.PaddedEntry.MarriageInPerson.MarriageInPerson.yesno.yes",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "IMM_5707.page1.SectionA.Spouse.PaddedEntry.MarriageInPerson.MarriageInPerson.yesno.no",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "IMM_5707.page1.SectionA.Parent1.PaddedEntry.Accompanying.yesno",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "IMM_5707.page1.SectionA.Parent1.PaddedEntry.Accompanying.yesno.yes",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "IMM_5707.page1.SectionA.Parent1.PaddedEntry.Accompanying.yesno.no",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "IMM_5707.page1.SectionA.Parent1.PaddedEntry.PersonalData[0].FamilyName",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "IMM_5707.page1.SectionA.Parent1.PaddedEntry.PersonalData[0].GivenNames",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "IMM_5707.page1.SectionA.Parent1.PaddedEntry.PersonalData[0].DOB",
      "xfaDatasetPath": null,
      "fieldType": "date",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "IMM_5707.page1.SectionA.Parent1.PaddedEntry.PersonalData[1].COB",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "IMM_5707.page1.SectionA.Parent1.PaddedEntry.PersonalData[1].Address",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "IMM_5707.page1.SectionA.Parent1.PaddedEntry.PersonalData[1].MaritalStatus",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "IMM_5707.page1.SectionA.Parent1.PaddedEntry.PersonalData[1].Occupation",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "IMM_5707.page1.SectionA.Parent2.PaddedEntry.Accompanying.yesno",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "IMM_5707.page1.SectionA.Parent2.PaddedEntry.Accompanying.yesno.yes",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "IMM_5707.page1.SectionA.Parent2.PaddedEntry.Accompanying.yesno.no",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "IMM_5707.page1.SectionA.Parent2.PaddedEntry.PersonalData[0].FamilyName",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "IMM_5707.page1.SectionA.Parent2.PaddedEntry.PersonalData[0].GivenNames",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "IMM_5707.page1.SectionA.Parent2.PaddedEntry.PersonalData[0].DOB",
      "xfaDatasetPath": null,
      "fieldType": "date",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "IMM_5707.page1.SectionA.Parent2.PaddedEntry.PersonalData[1].COB",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "IMM_5707.page1.SectionA.Parent2.PaddedEntry.PersonalData[1].Address",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "IMM_5707.page1.SectionA.Parent2.PaddedEntry.PersonalData[1].MaritalStatus",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "IMM_5707.page1.SectionA.Parent2.PaddedEntry.PersonalData[1].Occupation",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "IMM_5707.page1.SectionA.PaddedEntry.SectionAsignature",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "IMM_5707.page1.SectionA.PaddedEntry.SectionAdate",
      "xfaDatasetPath": null,
      "fieldType": "date",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "IMM_5707.page1.SectionB.hideChildren",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "IMM_5707.page1.SectionB.Child[*].PaddedEntry.Accompanying.yesno",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "IMM_5707.page1.SectionB.Child[*].PaddedEntry.Accompanying.yesno.yes",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "IMM_5707.page1.SectionB.Child[*].PaddedEntry.Accompanying.yesno.no",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "IMM_5707.page1.SectionB.Child[*].PaddedEntry.PersonalData[0].Relationship",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "IMM_5707.page1.SectionB.Child[*].PaddedEntry.PersonalData[0].FamilyName",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "IMM_5707.page1.SectionB.Child[*].PaddedEntry.PersonalData[0].GivenNames",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "IMM_5707.page1.SectionB.Child[*].PaddedEntry.PersonalData[0].DOB",
      "xfaDatasetPath": null,
      "fieldType": "date",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "IMM_5707.page1.SectionB.Child[*].PaddedEntry.PersonalData[1].COB",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "IMM_5707.page1.SectionB.Child[*].PaddedEntry.PersonalData[1].Address",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "IMM_5707.page1.SectionB.Child[*].PaddedEntry.PersonalData[1].MaritalStatus",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "IMM_5707.page1.SectionB.Child[*].PaddedEntry.PersonalData[1].Occupation",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "IMM_5707.page1.SectionB.Child[*].PaddedEntry.buttons.addRow",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "IMM_5707.page1.SectionB.Child[*].PaddedEntry.buttons.removeRow",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "IMM_5707.page1.SectionB.Note2.subNote2.SectionBsignature",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "IMM_5707.page1.SectionB.Note2.subNote2.SectionBdate",
      "xfaDatasetPath": null,
      "fieldType": "date",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "IMM_5707.page1.SectionC.SectionCsignature",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "IMM_5707.page1.SectionC.SectionCdate",
      "xfaDatasetPath": null,
      "fieldType": "date",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "IMM_5707.page1.SectionC.infolinksub.link",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    }
  ],
  "samplePayloadJson": {
    "source": "official_package_scaffold",
    "officialFormCode": "IMM 5707",
    "requirementCount": 17,
    "extractedXfaPathCount": 79
  }
};
