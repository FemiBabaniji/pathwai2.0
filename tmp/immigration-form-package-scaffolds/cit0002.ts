import type { OfficialImmigrationFormPackage } from "@/lib/immigration/smart-intakes/official-form-packages";

export const CIT0002_OFFICIAL_PACKAGE: OfficialImmigrationFormPackage = {
  "key": "ircc_cit0002_2026_02_01",
  "slug": "cit0002",
  "officialFormCode": "CIT 0002",
  "title": "Application for Canadian Citizenship – Adults",
  "versionLabel": "ircc-2026-02-xfa",
  "effectiveDate": "2026-02-01",
  "sourceUrl": "https://www.canada.ca/content/dam/ircc/documents/pdf/english/kits/forms/cit0002/01-02-2026/cit0002e.pdf",
  "answerScopeStrategy": "selected_person",
  "preferredPdfAdapter": "python-pikepdf-xfa",
  "generationCapabilities": {
    "workflowKind": "validated_xfa_pdf",
    "supportsAutomatedPdfGeneration": true,
    "requiresValidationWorkflow": true,
    "requires2dBarcode": false,
    "requiresManualSignature": false,
    "requiresPortalSubmission": false,
    "notes": []
  },
  "assetFileName": "cit0002e.pdf",
  "assetStoragePath": "storage://immigration-form-assets/ircc/cit_0002/2026-02/cit0002e.pdf",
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
      "canonicalPath": "client.additional_citizenships",
      "prompt": "Do you hold citizenship of any other country?",
      "helpText": "Required disclosure. List every additional citizenship even if the passport is expired or unused. Failure to declare can be considered misrepresentation.",
      "inputType": "repeating",
      "validationJson": {
        "required": false,
        "raw": "optional",
        "inputTypeRaw": "repeating { country: select, passport_held: boolean }",
        "sourceSectionKey": "1.9",
        "sourceHeading": "### 1.9 - `client.additional_citizenships`"
      },
      "options": [],
      "sortOrder": 9,
      "formatterKey": null,
      "mappingJson": {},
      "metadata": {
        "source": "official_package_scaffold",
        "mappingStatus": "placeholder",
        "onboardingState": "needs_mapping",
        "sourceSectionKey": "1.9"
      }
    },
    {
      "canonicalPath": "client.preferred_correspondence_language",
      "prompt": "Which language do you want IRCC to use when communicating with you?",
      "helpText": "English or French only. Pick the language you can read most fluently - IRCC procedural fairness letters can be technical.",
      "inputType": "select",
      "validationJson": {
        "required": true,
        "raw": "required",
        "inputTypeRaw": "select [English, French]",
        "sourceSectionKey": "1.11",
        "sourceHeading": "### 1.11 - `client.preferred_correspondence_language`"
      },
      "options": [
        {
          "id": "english",
          "label": "English"
        },
        {
          "id": "french",
          "label": "French"
        }
      ],
      "sortOrder": 11,
      "formatterKey": null,
      "mappingJson": {},
      "metadata": {
        "source": "official_package_scaffold",
        "mappingStatus": "placeholder",
        "onboardingState": "needs_mapping",
        "sourceSectionKey": "1.11"
      }
    },
    {
      "canonicalPath": "client.previous_names",
      "prompt": "Have you ever used any other name? (e.g., maiden name, alias, nickname used officially)",
      "helpText": "List every name you've ever been known by, including before marriage, religious names, or names on previous passports. IRCC cross-checks against historical records.",
      "inputType": "repeating",
      "validationJson": {
        "required": false,
        "raw": "optional",
        "inputTypeRaw": "repeating { full_name: text, type: select [maiden, alias, religious, other], used_from: date, used_to: date }",
        "sourceSectionKey": "1.14",
        "sourceHeading": "### 1.14 - `client.previous_names`"
      },
      "options": [
        {
          "id": "maiden",
          "label": "maiden"
        },
        {
          "id": "alias",
          "label": "alias"
        },
        {
          "id": "religious",
          "label": "religious"
        },
        {
          "id": "other",
          "label": "other"
        }
      ],
      "sortOrder": 14,
      "formatterKey": null,
      "mappingJson": {},
      "metadata": {
        "source": "official_package_scaffold",
        "mappingStatus": "placeholder",
        "onboardingState": "needs_mapping",
        "sourceSectionKey": "1.14"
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
      "canonicalPath": "client.highest_education_level",
      "prompt": "What is the highest level of education you have completed?",
      "helpText": "Use IRCC's categories: None or less than secondary, Secondary diploma, One-year post-secondary, Two-year post-secondary, Three+ year post-secondary, Bachelor's, Two or more diplomas/degrees, Master's, Doctorate.",
      "inputType": "select",
      "validationJson": {
        "required": true,
        "raw": "required",
        "inputTypeRaw": "select (IRCC education categories)",
        "sourceSectionKey": "6.1",
        "sourceHeading": "### 6.1 - `client.highest_education_level`"
      },
      "options": [],
      "sortOrder": 57,
      "formatterKey": null,
      "mappingJson": {},
      "metadata": {
        "source": "official_package_scaffold",
        "mappingStatus": "placeholder",
        "onboardingState": "needs_mapping",
        "sourceSectionKey": "6.1"
      }
    },
    {
      "canonicalPath": "client.criminal_history",
      "prompt": "Have you ever been arrested, charged with, or convicted of any criminal offence in any country?",
      "helpText": "Includes minor offences, dropped charges, expunged records, foreign convictions for things legal in Canada. **Disclose everything - non-disclosure is misrepresentation, far worse than the original offence.**",
      "inputType": "structured",
      "validationJson": {
        "required": true,
        "raw": "required",
        "inputTypeRaw": "boolean + repeating { country, offence, year, outcome: longtext, sentence: text }",
        "sourceSectionKey": "9.7",
        "sourceHeading": "### 9.7 - `client.criminal_history`"
      },
      "options": [],
      "sortOrder": 87,
      "formatterKey": null,
      "mappingJson": {},
      "metadata": {
        "source": "official_package_scaffold",
        "mappingStatus": "placeholder",
        "onboardingState": "needs_mapping",
        "sourceSectionKey": "9.7"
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
      "canonicalPath": "client.pr_landing_date",
      "prompt": "When did you become a Permanent Resident?",
      "helpText": "Date of landing - found on your COPR or PR card. Used for residency obligation calculation.",
      "inputType": "date",
      "validationJson": {
        "required": true,
        "raw": "required for PR card and citizenship",
        "inputTypeRaw": "date",
        "sourceSectionKey": "13.1",
        "sourceHeading": "### 13.1 - `client.pr_landing_date`"
      },
      "options": [],
      "sortOrder": 117,
      "formatterKey": null,
      "mappingJson": {},
      "metadata": {
        "source": "official_package_scaffold",
        "mappingStatus": "placeholder",
        "onboardingState": "needs_mapping",
        "sourceSectionKey": "13.1"
      }
    },
    {
      "canonicalPath": "client.physical_presence_days",
      "prompt": "How many days have you been physically present in Canada in the past 5 years?",
      "helpText": "For citizenship: need 1,095 days (3 years) of physical presence in past 5 years. Day counted = present in Canada at any point during that day. Use IRCC's online calculator.",
      "inputType": "number",
      "validationJson": {
        "required": true,
        "raw": "required, range 0-1825 for citizenship",
        "inputTypeRaw": "number",
        "minimum": 0,
        "maximum": 1825,
        "sourceSectionKey": "13.3",
        "sourceHeading": "### 13.3 - `client.physical_presence_days`"
      },
      "options": [],
      "sortOrder": 119,
      "formatterKey": null,
      "mappingJson": {},
      "metadata": {
        "source": "official_package_scaffold",
        "mappingStatus": "placeholder",
        "onboardingState": "needs_mapping",
        "sourceSectionKey": "13.3"
      }
    },
    {
      "canonicalPath": "client.absences_from_canada",
      "prompt": "List every absence from Canada in the past 5 years (for citizenship) or 5 years (for PR card renewal).",
      "helpText": "Cross-checks with CBSA records. Same-day round trips count if you exited and re-entered.",
      "inputType": "repeating",
      "validationJson": {
        "required": true,
        "raw": "required",
        "inputTypeRaw": "repeating { departure_date, return_date, destination, reason }",
        "sourceSectionKey": "13.4",
        "sourceHeading": "### 13.4 - `client.absences_from_canada`"
      },
      "options": [],
      "sortOrder": 120,
      "formatterKey": null,
      "mappingJson": {},
      "metadata": {
        "source": "official_package_scaffold",
        "mappingStatus": "placeholder",
        "onboardingState": "needs_mapping",
        "sourceSectionKey": "13.4"
      }
    },
    {
      "canonicalPath": "client.tax_filing_history",
      "prompt": "In which of the past 5 tax years did you file Canadian taxes?",
      "helpText": "For citizenship: must have filed in 3 of past 5 years (if required to). Some years not required if no income.",
      "inputType": "multi_select",
      "validationJson": {
        "required": true,
        "raw": "required for citizenship",
        "inputTypeRaw": "multi_select (years)",
        "sourceSectionKey": "13.5",
        "sourceHeading": "### 13.5 - `client.tax_filing_history`"
      },
      "options": [],
      "sortOrder": 121,
      "formatterKey": null,
      "mappingJson": {},
      "metadata": {
        "source": "official_package_scaffold",
        "mappingStatus": "placeholder",
        "onboardingState": "needs_mapping",
        "sourceSectionKey": "13.5"
      }
    }
  ],
  "xfaPaths": [
    {
      "xfaPathTemplate": "CIT_0002.num",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.totPage",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.FormNumber",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.officeUseOnly.UCI",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.officeUseOnly.certificateNumber",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.officeUseOnly.ApplicationValidatedFlag",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.SaveButton1",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.ValidateButton1",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.Print.PrintButton1",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.TextField",
      "xfaDatasetPath": "global",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.content.CRCNum",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.content.q1.language",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.content.q1.helpQ1.closeHelp",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.content.q2.accommodation",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.content.q2.helpQ2.closeHelp",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.content.q2.accommodationType",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.content.q2.otherAccommodation",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.content.q3.UCI",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.content.q3.openHelpQ3b",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.content.q3.helpQ3b.closeHelp",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.content.q3.q3C.helpQ3C.closeHelp",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.content.q4.openHelpQ4A",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.content.q4.familyName",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.content.q4.helpQ4A.closeHelp",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.content.q4.givenName",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.content.q4.q4B.nameChange",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.content.q4.q4B.familyName",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.content.q4.q4B.givenName",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.content.q4.q4B.websitelink",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.content.q4.q4C.gender",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.content.q4.q4C.height.heightCM",
      "xfaDatasetPath": null,
      "fieldType": "number",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.content.q4.q4C.height.heightFT",
      "xfaDatasetPath": null,
      "fieldType": "number",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.content.q4.q4C.height.heightIN",
      "xfaDatasetPath": null,
      "fieldType": "number",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.content.q4.q4C.eyeColour",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.content.q4.q4C.txt.websitelink",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.content.q4.q4D.Text.Txt.websitelink",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.content.q4.q4D.DOB_old",
      "xfaDatasetPath": null,
      "fieldType": "date",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.content.q4.q4D.DOBYear",
      "xfaDatasetPath": null,
      "fieldType": "number",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.content.q4.q4D.DOBMonth",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.content.q4.q4D.DOBDay",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.content.q4.q4D.hiddenAge",
      "xfaDatasetPath": null,
      "fieldType": "number",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.content.q4.q4D.HiddenDOB",
      "xfaDatasetPath": null,
      "fieldType": "date",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.content.q4E.birthCountry",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.content.q4E.Country",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q5.openHelp",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q5.helpQ5.closeHelp",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q5.nameHistory.Row3[*].Cell1",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q5.nameHistory.Row3[*].Cell2",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q5.nameHistory.Row3[*].Cell3",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q5.nameHistory.Row3[*].addRow",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q5.nameHistory.Row3[*].removeRow",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q5.nameHistory.HiddenRow.hidden",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.Barcode1",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.Barcode2",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.Barcode3",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q6.eyeColour",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q7.aptG",
      "xfaDatasetPath": "global",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q7.NumberG",
      "xfaDatasetPath": "global",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q7.StreetG",
      "xfaDatasetPath": "global",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q7.cityG",
      "xfaDatasetPath": "global",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q7.CountryG",
      "xfaDatasetPath": "global",
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q7.provinceG",
      "xfaDatasetPath": "global",
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q7.postalCodeG",
      "xfaDatasetPath": "global",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q7.DistrictG",
      "xfaDatasetPath": "global",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q7.sameAs",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q7.mailingAddress.PoBox",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q7.mailingAddress.apt",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q7.mailingAddress.Number",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q7.mailingAddress.homeAddress",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q7.mailingAddress.city",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q7.mailingAddress.Country",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q7.mailingAddress.province",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q7.mailingAddress.postalCode",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q7.mailingAddress.District",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q7.Telephone.CanadaUS",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q7.Telephone.Type",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q7.Telephone.NumberCountry",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q7.Telephone.IntlNumber.IntlNumber",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q7.Telephone.Canada.AreaCode",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q7.Telephone.Canada.FirstThree",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q7.Telephone.Canada.LastFive",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q7.Telephone.NumberExt",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q7.Telephone.ActualNumber",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q7.Alternative.CanadaUS",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q7.Alternative.Type",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q7.Alternative.NumberCountry",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q7.Alternative.IntlNumber.IntlNumber",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q7.Alternative.Canada.AreaCode",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q7.Alternative.Canada.FirstThree",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q7.Alternative.Canada.LastFive",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q7.Alternative.NumberExt",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q7.Alternative.ActualNumber",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q7.Email.email",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q7.Email.confirmEmail",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q8.representative",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q8.openHelp",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q8.helpQ8.closeHelp",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q8.helpQ8.websitelink[0]",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q8.helpQ8.websitelink[1]",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q8.helpQ8.websitelink[2]",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q8.repInformation.payingRepresentative",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q8.repInformation.familyName",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q8.repInformation.givenName",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q8.repInformation.companyName",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q8.subForm.Representativelink",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q8.subForm.payingRepresentative",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q8.subForm.repForm.formLink",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.Barcode4",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q9noCalc.residenceCalculator.onlineLink",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q9noCalc.residenceCalculator.CIT0407Link",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q9noCalc.q9.calculatorUsed",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q9noCalc.q9.calculatorUsed.online",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q9noCalc.q9.calculatorUsed.form",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q9noCalc.q9.openHelpA",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q9noCalc.q9.help9A.closeHelp",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q9noCalc.q9.help9A.onlineLink[0]",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q9noCalc.q9.help9A.CIT0407Link[0]",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q9noCalc.q9.help9A.onlineLink[1]",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q9noCalc.q9.help9A.CIT0407Link[1]",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q9noCalc.q9.eligibilityPeriod.eligibilityFrom",
      "xfaDatasetPath": null,
      "fieldType": "date",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q9noCalc.q9.eligibilityPeriod.eligibilityTo",
      "xfaDatasetPath": null,
      "fieldType": "date",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q9noCalc.q9.crown",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q9noCalc.q9.openHelpC",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q9noCalc.q9.help9C.closeHelp",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q9noCalc.q9.help9C.outsideCanadaLink",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q9noCalc.q9.residenceOutside.outsideCanadaLink",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.residenceCalculator.onlineLink",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.residenceCalculator.CIT0407Link",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q10.AddressHistory.Details.AdressNumber",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q10.AddressHistory.Details.Row1.Cell1",
      "xfaDatasetPath": null,
      "fieldType": "date",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q10.AddressHistory.Details.Row1.Cell2",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q10.AddressHistory.Details.AddressFields.aptG",
      "xfaDatasetPath": "global",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q10.AddressHistory.Details.AddressFields.NumberG",
      "xfaDatasetPath": "global",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q10.AddressHistory.Details.AddressFields.StreetG",
      "xfaDatasetPath": "global",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q10.AddressHistory.Details.AddressFields.cityG",
      "xfaDatasetPath": "global",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q10.AddressHistory.Details.AddressFields.CountryG",
      "xfaDatasetPath": "global",
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q10.AddressHistory.Details.AddressFields.provinceG",
      "xfaDatasetPath": "global",
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q10.AddressHistory.Details.AddressFields.postalCodeG",
      "xfaDatasetPath": "global",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q10.AddressHistory.Details.AddressFields.DistrictG",
      "xfaDatasetPath": "global",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q10.AddressHistory.Row2[*].AdressNumber",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q10.AddressHistory.Row2[*].Row1.Cell1",
      "xfaDatasetPath": null,
      "fieldType": "date",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q10.AddressHistory.Row2[*].Row1.Cell2",
      "xfaDatasetPath": null,
      "fieldType": "date",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q10.AddressHistory.Row2[*].AddressFields.apt",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q10.AddressHistory.Row2[*].AddressFields.Number",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q10.AddressHistory.Row2[*].AddressFields.homeAddress",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q10.AddressHistory.Row2[*].AddressFields.city",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q10.AddressHistory.Row2[*].AddressFields.Country",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q10.AddressHistory.Row2[*].AddressFields.province",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q10.AddressHistory.Row2[*].AddressFields.postalCode",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q10.AddressHistory.Row2[*].AddressFields.District",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q10.AddressHistory.Row2[*].Buttons[*].addRow",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q10.AddressHistory.Row2[*].Buttons[*].removeRow",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q10.minAddressDate",
      "xfaDatasetPath": "global",
      "fieldType": "date",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q10.previousAddress.Row1.Cell1",
      "xfaDatasetPath": null,
      "fieldType": "date",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q10.previousAddress.Row1.Cell2",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q10.previousAddress.Row1.aptG",
      "xfaDatasetPath": "global",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q10.previousAddress.Row1.NumberG",
      "xfaDatasetPath": "global",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q10.previousAddress.Row1.StreetG",
      "xfaDatasetPath": "global",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q10.previousAddress.Row1.cityG",
      "xfaDatasetPath": "global",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q10.previousAddress.Row1.CountryG",
      "xfaDatasetPath": "global",
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q10.previousAddress.Row1.ProvState.provinceG",
      "xfaDatasetPath": "global",
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q10.previousAddress.Row1.ProvState.region",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q10.previousAddress.Row1.postalCodeG",
      "xfaDatasetPath": "global",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q10.previousAddress.Row1.DistrictG",
      "xfaDatasetPath": "global",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q10.previousAddress.Row2.Cell1",
      "xfaDatasetPath": null,
      "fieldType": "date",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q10.previousAddress.Row2.Cell2",
      "xfaDatasetPath": null,
      "fieldType": "date",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q10.previousAddress.Row2.Cell3",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q10.previousAddress.Row2.Cell4",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q10.previousAddress.Row2.Street",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q10.previousAddress.Row2.Cell5",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q10.previousAddress.Row2.Country",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q10.previousAddress.Row2.ProvState.province",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q10.previousAddress.Row2.ProvState.region",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q10.previousAddress.Row2.Cell8",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q10.previousAddress.Row2.Cell9",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q10.previousAddress.Row2.TextField1",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q10.PoliceCert",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q10.PoliceCert.no",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q10.PoliceCert.yes",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q10.policeCertificate.Row1.Country",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q10.policeCertificate.Row1.Cell2",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q10.policeCertificate.Row1.explanation",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q10.policeCertificate.Row2[*].Country",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q10.policeCertificate.Row2[*].Cell2",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q10.policeCertificate.Row2[*].explanation",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q10.policeCertificate.Row2[*].addRow",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q10.policeCertificate.Row2[*].removeRow",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q10.websitelink",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.Barcode5",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.Barcode6",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.Barcode7",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q11.helpQ11.closeHelp",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q11.AddressRow.AdressNumber",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q11.AddressRow.Address.Cell1",
      "xfaDatasetPath": null,
      "fieldType": "date",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q11.AddressRow.Address.Cell2",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q11.AddressRow.AddressFields.Cell3",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q11.AddressRow.AddressFields.Cell4",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q11.AddressRow.AddressFields.Cell5",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q11.AddressRow.AddressFields.Cell6",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q11.AddressRow.AddressFields.Country",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q11.AddressRow.AddressFields.province",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q11.AddressRow.repeatableRow[*].removeEmpty",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q11.AddressRow.repeatableRow[*].AdressNumber",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q11.AddressRow.repeatableRow[*].Address.Cell1",
      "xfaDatasetPath": null,
      "fieldType": "date",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q11.AddressRow.repeatableRow[*].Address.Cell2",
      "xfaDatasetPath": null,
      "fieldType": "date",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q11.AddressRow.repeatableRow[*].AddressFields.Cell3",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q11.AddressRow.repeatableRow[*].AddressFields.Cell4",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q11.AddressRow.repeatableRow[*].AddressFields.Cell5",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q11.AddressRow.repeatableRow[*].AddressFields.Cell6",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q11.AddressRow.repeatableRow[*].AddressFields.Country",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q11.AddressRow.repeatableRow[*].AddressFields.province",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q11.AddressRow.repeatableRow[*].Buttons[*].addRow",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q11.AddressRow.repeatableRow[*].Buttons[*].removeRow",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q11.MinDate",
      "xfaDatasetPath": "global",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q11.MaxDate",
      "xfaDatasetPath": "global",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q11.SortedArr",
      "xfaDatasetPath": "global",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q11.AreGaps",
      "xfaDatasetPath": "global",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.Barcode8",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.Barcode9",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.Barcode10",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q12.yes",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q12.SIN.NoSin",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q12.SIN.issuedNumber",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q12.taxYears.Row1[*].Cell1",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q12.taxYears.Row1[*].YesNo.RequredToFile",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "repeat_group",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q12.taxYears.Row1[*].YesNo.RequredToFile.Yes",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q12.taxYears.Row1[*].YesNo.RequredToFile.No",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q12.taxYears.Row1[*].filed.TaxesFiled",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "repeat_group",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q12.taxYears.Row1[*].filed.TaxesFiled.Yes",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q12.taxYears.Row1[*].filed.TaxesFiled.No",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q12.q12C.concent",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q12.q12C.authorization",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q12.q12C.authorization.yes",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q12.q12C.authorization.no",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q13.countryStatus",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q13.countryStatus.no",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q13.countryStatus.yes",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q13.otherCountryStatus.Row1.Country",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q13.otherCountryStatus.Row1.status",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q13.otherCountryStatus.Row1.Cell2",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q13.otherCountryStatus.Row1.Cell3",
      "xfaDatasetPath": null,
      "fieldType": "date",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q13.otherCountryStatus.Row1.Cell4",
      "xfaDatasetPath": null,
      "fieldType": "date",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q13.otherCountryStatus.Row2[*].Country",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q13.otherCountryStatus.Row2[*].status",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q13.otherCountryStatus.Row2[*].Cell2",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q13.otherCountryStatus.Row2[*].Cell3",
      "xfaDatasetPath": null,
      "fieldType": "date",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q13.otherCountryStatus.Row2[*].Cell4",
      "xfaDatasetPath": null,
      "fieldType": "date",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q13.otherCountryStatus.Row2[*].addRow",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q13.otherCountryStatus.Row2[*].removeRow",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.Barcode11",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q14.passports",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q14.passports.no",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q14.passports.yes",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q14.TableA.Row1.Cell1",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q14.TableA.Row1.Country",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q14.TableA.Row1.Cell3",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q14.TableA.Row1.Cell4",
      "xfaDatasetPath": null,
      "fieldType": "date",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q14.TableA.Row1.Cell5",
      "xfaDatasetPath": null,
      "fieldType": "date",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q14.TableA.Row2[*].Cell1",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q14.TableA.Row2[*].Country",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q14.TableA.Row2[*].Cell3",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q14.TableA.Row2[*].Cell4",
      "xfaDatasetPath": null,
      "fieldType": "date",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q14.TableA.Row2[*].Cell5",
      "xfaDatasetPath": null,
      "fieldType": "date",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q14.TableA.Row2[*].addRow",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q14.TableA.Row2[*].removeRow",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q14.TableA.footer.TextField2",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q14.tableB",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q14.Min",
      "xfaDatasetPath": null,
      "fieldType": "date",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q14.Max",
      "xfaDatasetPath": null,
      "fieldType": "date",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q14.TextField3",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q14.gapsF",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q14.TextField4",
      "xfaDatasetPath": "global",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q15.proofLanguage",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q15.openHelpQ15A",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q15.proof.languageEvidence",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q15.proof.otherEvidence",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q15.proof.successful",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q15.proof.ifYes",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q15.ProofOfLanguge",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q15.ProofOfLanguge.no",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q15.ProofOfLanguge.yes",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q15.Disability.L1",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q15.Disability.L2",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q15.Disability.L3",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q15.Disability.L4",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q15.Disability.TextField5",
      "xfaDatasetPath": "global",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q16.checks2.openHelp",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q16.checks2.helpQ16.closeHelp",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q16.checks2.websitelink",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q16.checks2.probation.proofLanguage",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q16.checks2.parole.proofLanguage",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q16.checks2.imprisonment.proofLanguage",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q16.checks.serviingOutsideCanada.proofLanguage",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q16.checks.citizenshipAct.proofLanguage",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q16.checks.outsideCanada.proofLanguage",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q16.checks.removalOrder.proofLanguage",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q16.checks.investigation.proofLanguage",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q16.checks.prohibited.proofLanguage",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q16.checks.takenAway.proofLanguage",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q16.checks.convicted.proofLanguage",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q16.checks.convictedOutsideCanada.proofLanguage",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q16.checks.convictedTerrorism.proofLanguage",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q16.checks.convictedOutsideTerrorism.proofLanguage",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q16.checks.armedForce.proofLanguage",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q16.noneApply",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q16.additionInformation",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q17.sfCertificateType.certificateType",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q17.openHelp17",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q17.help17.closeHelp",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q18.openHelp",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q18.helpQ18.closeHelp",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q18.q18A.electionsCanada",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q18.q18B.electionsCanada",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q18.q18B.electionCanadaLink",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q18.q18C.electionsQuebec",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.q18.q18C.electionQuebecLink",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.Signature.signture.signature",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.Signature.signture.city",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.Signature.signture.dateSigned",
      "xfaDatasetPath": null,
      "fieldType": "date",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.Signature.NextSteps.List.Li[1].infoSourceLink",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.Signature.PrivacyStatment.infoSourceLink",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.Signature.PrivacyStatment.studyGuideLink",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.Barcode12",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.SaveButton2",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.ValidateButton2",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.contentPart2.PrintButton2",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.Barcodes.PaperFormsBarcode1",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.Barcodes.PaperFormsBarcode2",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.Barcodes.PaperFormsBarcode3",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.Barcodes.PaperFormsBarcode4",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.Barcodes.PaperFormsBarcode5",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.Barcodes.PaperFormsBarcode6",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.Barcodes.PaperFormsBarcode7",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.Barcodes.PaperFormsBarcode8",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.Barcodes.PaperFormsBarcode9",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.Barcodes.PaperFormsBarcode10",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.Barcodes.PaperFormsBarcode11",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "CIT_0002.Barcodes.PaperFormsBarcode12",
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
    "officialFormCode": "CIT 0002",
    "requirementCount": 21,
    "extractedXfaPathCount": 338
  }
};
