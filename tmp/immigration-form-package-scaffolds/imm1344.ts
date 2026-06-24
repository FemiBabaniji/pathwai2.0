import type { OfficialImmigrationFormPackage } from "@/lib/immigration/smart-intakes/official-form-packages";

export const IMM1344_OFFICIAL_PACKAGE: OfficialImmigrationFormPackage = {
  "key": "ircc_imm1344_2024_09_01",
  "slug": "imm1344",
  "officialFormCode": "IMM 1344",
  "title": "Application to Sponsor, Sponsorship Agreement and Undertaking",
  "versionLabel": "ircc-2024-09-xfa",
  "effectiveDate": "2024-09-01",
  "sourceUrl": "https://www.canada.ca/content/dam/ircc/documents/pdf/english/kits/forms/imm1344/01-09-2024/imm1344e.pdf",
  "answerScopeStrategy": "matter_family",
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
  "assetFileName": "imm1344e.pdf",
  "assetStoragePath": "storage://immigration-form-assets/ircc/imm_1344/2024-09/imm1344e.pdf",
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
      "canonicalPath": "client.uci",
      "prompt": "What is your IRCC Unique Client Identifier (UCI), if you have one?",
      "helpText": "Eight to ten digits, sometimes formatted as XXXX-XXXX. You will have a UCI if you have ever applied for any Canadian visa, permit, or PR. Leave blank if this is your first IRCC application.",
      "inputType": "text",
      "validationJson": {
        "required": false,
        "raw": "optional, regex `^\\d{4}-?\\d{4,6}$`",
        "inputTypeRaw": "text",
        "pattern": "^\\d{4}-?\\d{4,6}$",
        "sourceSectionKey": "1.3",
        "sourceHeading": "### 1.3 - `client.uci`"
      },
      "options": [],
      "sortOrder": 3,
      "formatterKey": null,
      "mappingJson": {},
      "metadata": {
        "source": "official_package_scaffold",
        "mappingStatus": "placeholder",
        "onboardingState": "needs_mapping",
        "sourceSectionKey": "1.3"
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
      "canonicalPath": "client.passport_number",
      "prompt": "What is your current passport number?",
      "helpText": "Enter exactly as printed, including any letters and leading zeros. No spaces.",
      "inputType": "text",
      "validationJson": {
        "required": true,
        "raw": "required, alphanumeric, max 20 chars",
        "inputTypeRaw": "text",
        "maxLength": 20,
        "sourceSectionKey": "2.1",
        "sourceHeading": "### 2.1 - `client.passport_number`"
      },
      "options": [],
      "sortOrder": 16,
      "formatterKey": null,
      "mappingJson": {},
      "metadata": {
        "source": "official_package_scaffold",
        "mappingStatus": "placeholder",
        "onboardingState": "needs_mapping",
        "sourceSectionKey": "2.1"
      }
    },
    {
      "canonicalPath": "client.passport_country_of_issue",
      "prompt": "Which country issued your current passport?",
      "helpText": "Should match your country of citizenship. If different (e.g., refugee travel document), flag with consultant.",
      "inputType": "select",
      "validationJson": {
        "required": true,
        "raw": "required",
        "inputTypeRaw": "select (ISO 3166)",
        "sourceSectionKey": "2.2",
        "sourceHeading": "### 2.2 - `client.passport_country_of_issue`"
      },
      "options": [],
      "sortOrder": 17,
      "formatterKey": null,
      "mappingJson": {},
      "metadata": {
        "source": "official_package_scaffold",
        "mappingStatus": "placeholder",
        "onboardingState": "needs_mapping",
        "sourceSectionKey": "2.2"
      }
    },
    {
      "canonicalPath": "client.passport_issue_date",
      "prompt": "When was your current passport issued?",
      "helpText": "Enter as YYYY-MM-DD. Found near the photo page.",
      "inputType": "date",
      "validationJson": {
        "required": true,
        "raw": "required, in the past",
        "inputTypeRaw": "date",
        "sourceSectionKey": "2.3",
        "sourceHeading": "### 2.3 - `client.passport_issue_date`"
      },
      "options": [],
      "sortOrder": 18,
      "formatterKey": null,
      "mappingJson": {},
      "metadata": {
        "source": "official_package_scaffold",
        "mappingStatus": "placeholder",
        "onboardingState": "needs_mapping",
        "sourceSectionKey": "2.3"
      }
    },
    {
      "canonicalPath": "client.passport_expiry_date",
      "prompt": "When does your current passport expire?",
      "helpText": "Must be valid for the entire period of intended stay in Canada. If less than 6 months remaining, renew before applying.",
      "inputType": "date",
      "validationJson": {
        "required": true,
        "raw": "required, in the future",
        "inputTypeRaw": "date",
        "sourceSectionKey": "2.4",
        "sourceHeading": "### 2.4 - `client.passport_expiry_date`"
      },
      "options": [],
      "sortOrder": 19,
      "formatterKey": null,
      "mappingJson": {},
      "metadata": {
        "source": "official_package_scaffold",
        "mappingStatus": "placeholder",
        "onboardingState": "needs_mapping",
        "sourceSectionKey": "2.4"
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
      "canonicalPath": "client.mailing_address_same",
      "prompt": "Is your mailing address the same as your residential address?",
      "helpText": "If different (e.g., you use a P.O. Box or your consultant's office), say no and provide the alternate address.",
      "inputType": "boolean",
      "validationJson": {
        "required": true,
        "raw": "required",
        "inputTypeRaw": "boolean",
        "sourceSectionKey": "3.2",
        "sourceHeading": "### 3.2 - `client.mailing_address_same`"
      },
      "options": [],
      "sortOrder": 25,
      "formatterKey": null,
      "mappingJson": {},
      "metadata": {
        "source": "official_package_scaffold",
        "mappingStatus": "placeholder",
        "onboardingState": "needs_mapping",
        "sourceSectionKey": "3.2"
      }
    },
    {
      "canonicalPath": "client.mailing_address",
      "prompt": "What is your mailing address?",
      "helpText": "P.O. Box accepted here. All IRCC correspondence goes here unless email is provided.",
      "inputType": "structured",
      "validationJson": {
        "raw": "conditional on mailing_address_same = false",
        "inputTypeRaw": "structured (same as 3.1)",
        "conditional": true,
        "sourceSectionKey": "3.3",
        "sourceHeading": "### 3.3 - `client.mailing_address`"
      },
      "options": [],
      "sortOrder": 26,
      "formatterKey": null,
      "mappingJson": {},
      "metadata": {
        "source": "official_package_scaffold",
        "mappingStatus": "placeholder",
        "onboardingState": "needs_mapping",
        "sourceSectionKey": "3.3"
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
      "canonicalPath": "client.marriage_date",
      "prompt": "When did you marry your current spouse?",
      "helpText": "Date of legal marriage as shown on marriage certificate. For common-law: date you began cohabiting continuously.",
      "inputType": "date",
      "validationJson": {
        "raw": "conditional on marital_status in [Married, Common-Law, Separated]",
        "inputTypeRaw": "date",
        "conditional": true,
        "sourceSectionKey": "4.2",
        "sourceHeading": "### 4.2 - `client.marriage_date`"
      },
      "options": [],
      "sortOrder": 35,
      "formatterKey": null,
      "mappingJson": {},
      "metadata": {
        "source": "official_package_scaffold",
        "mappingStatus": "placeholder",
        "onboardingState": "needs_mapping",
        "sourceSectionKey": "4.2"
      }
    },
    {
      "canonicalPath": "client.marriage_place",
      "prompt": "Where were you married?",
      "helpText": "City and country of legal marriage. For common-law: where cohabitation began.",
      "inputType": "text",
      "validationJson": {
        "raw": "conditional on marital_status in [Married, Common-Law]",
        "inputTypeRaw": "text",
        "conditional": true,
        "sourceSectionKey": "4.3",
        "sourceHeading": "### 4.3 - `client.marriage_place`"
      },
      "options": [],
      "sortOrder": 36,
      "formatterKey": null,
      "mappingJson": {},
      "metadata": {
        "source": "official_package_scaffold",
        "mappingStatus": "placeholder",
        "onboardingState": "needs_mapping",
        "sourceSectionKey": "4.3"
      }
    },
    {
      "canonicalPath": "client.previously_married",
      "prompt": "Have you ever been married or in a common-law relationship before this one?",
      "helpText": "Yes if you've ever been married or common-law, even if it ended decades ago. Lists previous spouses on next form.",
      "inputType": "boolean",
      "validationJson": {
        "required": true,
        "raw": "required",
        "inputTypeRaw": "boolean",
        "sourceSectionKey": "4.4",
        "sourceHeading": "### 4.4 - `client.previously_married`"
      },
      "options": [],
      "sortOrder": 37,
      "formatterKey": null,
      "mappingJson": {},
      "metadata": {
        "source": "official_package_scaffold",
        "mappingStatus": "placeholder",
        "onboardingState": "needs_mapping",
        "sourceSectionKey": "4.4"
      }
    },
    {
      "canonicalPath": "client.previous_spouses",
      "prompt": "List your previous spouses or common-law partners.",
      "helpText": "For each: full name, DOB, dates of relationship, how it ended. Required by IRCC even if relationships were brief.",
      "inputType": "repeating",
      "validationJson": {
        "raw": "conditional on previously_married = true",
        "inputTypeRaw": "repeating { full_name, dob, type: select [married, common-law], from_date, to_date, end_reason: select [divorced, annulled, widowed, separated] }",
        "conditional": true,
        "sourceSectionKey": "4.5",
        "sourceHeading": "### 4.5 - `client.previous_spouses`"
      },
      "options": [
        {
          "id": "married",
          "label": "married"
        },
        {
          "id": "common_law",
          "label": "common-law"
        }
      ],
      "sortOrder": 38,
      "formatterKey": null,
      "mappingJson": {},
      "metadata": {
        "source": "official_package_scaffold",
        "mappingStatus": "placeholder",
        "onboardingState": "needs_mapping",
        "sourceSectionKey": "4.5"
      }
    },
    {
      "canonicalPath": "spouse.family_name",
      "prompt": "What is your spouse's family name (last name) as shown on your passport?",
      "helpText": "Match the spelling exactly as it appears in the machine-readable zone of your passport, including any hyphens or accents. Do not abbreviate. If your passport shows only one name, enter it here and leave given names blank.",
      "inputType": "text",
      "validationJson": {
        "required": true,
        "raw": "required, max 50 chars, Latin script with accents allowed",
        "inputTypeRaw": "text",
        "descriptor": "Mirror of `client.*` versions for the spouse. Same validation, same forms.",
        "maxLength": 50,
        "sourceSectionKey": "5.1",
        "sourceHeading": "### 5.1 - `spouse.family_name`, `spouse.given_names`, `spouse.dob`, `spouse.country_of_birth`, `spouse.country_of_citizenship`"
      },
      "options": [],
      "sortOrder": 46,
      "formatterKey": null,
      "mappingJson": {},
      "metadata": {
        "source": "official_package_scaffold",
        "mappingStatus": "placeholder",
        "onboardingState": "needs_mapping",
        "sourceSectionKey": "5.1"
      }
    },
    {
      "canonicalPath": "spouse.given_names",
      "prompt": "What are your spouse's given (first and middle) names as shown on your passport?",
      "helpText": "Include all given names exactly as on your passport. If your passport shows only one name, leave this field blank - do not enter \"FNU\" or \"NMN\" unless the passport itself uses those.",
      "inputType": "text",
      "validationJson": {
        "required": false,
        "raw": "optional, max 50 chars",
        "inputTypeRaw": "text",
        "descriptor": "Mirror of `client.*` versions for the spouse. Same validation, same forms.",
        "maxLength": 50,
        "sourceSectionKey": "5.1",
        "sourceHeading": "### 5.1 - `spouse.family_name`, `spouse.given_names`, `spouse.dob`, `spouse.country_of_birth`, `spouse.country_of_citizenship`"
      },
      "options": [],
      "sortOrder": 47,
      "formatterKey": null,
      "mappingJson": {},
      "metadata": {
        "source": "official_package_scaffold",
        "mappingStatus": "placeholder",
        "onboardingState": "needs_mapping",
        "sourceSectionKey": "5.1"
      }
    },
    {
      "canonicalPath": "spouse.dob",
      "prompt": "What is your spouse's date of birth?",
      "helpText": "Enter as YYYY-MM-DD. If only the year is known, use asterisks for unknown month/day (e.g., 1991-**-**). For dates from non-Gregorian calendars (Hijri, Bikram Sambat), convert to Gregorian using the original document.",
      "inputType": "date",
      "validationJson": {
        "required": true,
        "raw": "required, must be in past, ISO 8601",
        "inputTypeRaw": "date",
        "descriptor": "Mirror of `client.*` versions for the spouse. Same validation, same forms.",
        "sourceSectionKey": "5.1",
        "sourceHeading": "### 5.1 - `spouse.family_name`, `spouse.given_names`, `spouse.dob`, `spouse.country_of_birth`, `spouse.country_of_citizenship`"
      },
      "options": [],
      "sortOrder": 48,
      "formatterKey": null,
      "mappingJson": {},
      "metadata": {
        "source": "official_package_scaffold",
        "mappingStatus": "placeholder",
        "onboardingState": "needs_mapping",
        "sourceSectionKey": "5.1"
      }
    },
    {
      "canonicalPath": "spouse.country_of_birth",
      "prompt": "In which country was your spouse born?",
      "helpText": "Use the country's name as it currently exists. If you were born in a country that no longer exists (e.g., USSR, Yugoslavia), use the current country name and add a note in the address-history section.",
      "inputType": "select",
      "validationJson": {
        "required": true,
        "raw": "required",
        "inputTypeRaw": "select (ISO 3166 country list)",
        "descriptor": "Mirror of `client.*` versions for the spouse. Same validation, same forms.",
        "sourceSectionKey": "5.1",
        "sourceHeading": "### 5.1 - `spouse.family_name`, `spouse.given_names`, `spouse.dob`, `spouse.country_of_birth`, `spouse.country_of_citizenship`"
      },
      "options": [],
      "sortOrder": 49,
      "formatterKey": null,
      "mappingJson": {},
      "metadata": {
        "source": "official_package_scaffold",
        "mappingStatus": "placeholder",
        "onboardingState": "needs_mapping",
        "sourceSectionKey": "5.1"
      }
    },
    {
      "canonicalPath": "spouse.country_of_citizenship",
      "prompt": "What is your spouse's country of citizenship?",
      "helpText": "If you hold dual or multiple citizenships, list all in the next question. Stateless applicants should select \"Stateless\" and provide explanation under address history.",
      "inputType": "select",
      "validationJson": {
        "required": true,
        "raw": "required",
        "inputTypeRaw": "select (ISO 3166 country list)",
        "descriptor": "Mirror of `client.*` versions for the spouse. Same validation, same forms.",
        "sourceSectionKey": "5.1",
        "sourceHeading": "### 5.1 - `spouse.family_name`, `spouse.given_names`, `spouse.dob`, `spouse.country_of_birth`, `spouse.country_of_citizenship`"
      },
      "options": [],
      "sortOrder": 50,
      "formatterKey": null,
      "mappingJson": {},
      "metadata": {
        "source": "official_package_scaffold",
        "mappingStatus": "placeholder",
        "onboardingState": "needs_mapping",
        "sourceSectionKey": "5.1"
      }
    },
    {
      "canonicalPath": "spouse.passport_details",
      "prompt": "What is your spouse's passport details?",
      "helpText": "Compound: passport_number, country_of_issue, issue_date, expiry_date.",
      "inputType": "text",
      "validationJson": {
        "descriptor": "Compound: passport_number, country_of_issue, issue_date, expiry_date.",
        "sourceSectionKey": "5.7",
        "sourceHeading": "### 5.7 - `spouse.passport_details`"
      },
      "options": [],
      "sortOrder": 52,
      "formatterKey": null,
      "mappingJson": {},
      "metadata": {
        "source": "official_package_scaffold",
        "mappingStatus": "placeholder",
        "onboardingState": "needs_mapping",
        "sourceSectionKey": "5.7"
      }
    },
    {
      "canonicalPath": "spouse.current_occupation",
      "prompt": "What is your spouse's current occupation?",
      "helpText": "Even if unemployed, list \"Unemployed\" with most recent position. For homemakers, \"Homemaker\" is acceptable.",
      "inputType": "text",
      "validationJson": {
        "required": true,
        "raw": "required",
        "inputTypeRaw": "text",
        "sourceSectionKey": "5.8",
        "sourceHeading": "### 5.8 - `spouse.current_occupation`"
      },
      "options": [],
      "sortOrder": 53,
      "formatterKey": null,
      "mappingJson": {},
      "metadata": {
        "source": "official_package_scaffold",
        "mappingStatus": "placeholder",
        "onboardingState": "needs_mapping",
        "sourceSectionKey": "5.8"
      }
    },
    {
      "canonicalPath": "spouse.current_address",
      "prompt": "What is your spouse's current address?",
      "helpText": "Required even if same as yours. If you live together, repeat the address.",
      "inputType": "structured",
      "validationJson": {
        "required": true,
        "raw": "required",
        "inputTypeRaw": "structured",
        "sourceSectionKey": "5.9",
        "sourceHeading": "### 5.9 - `spouse.current_address`"
      },
      "options": [],
      "sortOrder": 54,
      "formatterKey": null,
      "mappingJson": {},
      "metadata": {
        "source": "official_package_scaffold",
        "mappingStatus": "placeholder",
        "onboardingState": "needs_mapping",
        "sourceSectionKey": "5.9"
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
      "canonicalPath": "sponsor.full_name",
      "prompt": "What is your sponsor's full name?",
      "helpText": "Mirror of `client.*` for the Canadian sponsor. Same types and validation.",
      "inputType": "text",
      "validationJson": {
        "descriptor": "Mirror of `client.*` for the Canadian sponsor. Same types and validation.",
        "sourceSectionKey": "11.1",
        "sourceHeading": "### 11.1 - `sponsor.full_name`, `sponsor.dob`, `sponsor.uci`, `sponsor.address`, `sponsor.email`, `sponsor.phone`"
      },
      "options": [],
      "sortOrder": 101,
      "formatterKey": null,
      "mappingJson": {},
      "metadata": {
        "source": "official_package_scaffold",
        "mappingStatus": "placeholder",
        "onboardingState": "needs_mapping",
        "sourceSectionKey": "11.1"
      }
    },
    {
      "canonicalPath": "sponsor.dob",
      "prompt": "What is your sponsor's date of birth?",
      "helpText": "Enter as YYYY-MM-DD. If only the year is known, use asterisks for unknown month/day (e.g., 1991-**-**). For dates from non-Gregorian calendars (Hijri, Bikram Sambat), convert to Gregorian using the original document.",
      "inputType": "date",
      "validationJson": {
        "required": true,
        "raw": "required, must be in past, ISO 8601",
        "inputTypeRaw": "date",
        "descriptor": "Mirror of `client.*` for the Canadian sponsor. Same types and validation.",
        "sourceSectionKey": "11.1",
        "sourceHeading": "### 11.1 - `sponsor.full_name`, `sponsor.dob`, `sponsor.uci`, `sponsor.address`, `sponsor.email`, `sponsor.phone`"
      },
      "options": [],
      "sortOrder": 102,
      "formatterKey": null,
      "mappingJson": {},
      "metadata": {
        "source": "official_package_scaffold",
        "mappingStatus": "placeholder",
        "onboardingState": "needs_mapping",
        "sourceSectionKey": "11.1"
      }
    },
    {
      "canonicalPath": "sponsor.uci",
      "prompt": "What is your sponsor's IRCC Unique Client Identifier (UCI), if you have one?",
      "helpText": "Eight to ten digits, sometimes formatted as XXXX-XXXX. You will have a UCI if you have ever applied for any Canadian visa, permit, or PR. Leave blank if this is your first IRCC application.",
      "inputType": "text",
      "validationJson": {
        "required": false,
        "raw": "optional, regex `^\\d{4}-?\\d{4,6}$`",
        "inputTypeRaw": "text",
        "descriptor": "Mirror of `client.*` for the Canadian sponsor. Same types and validation.",
        "pattern": "^\\d{4}-?\\d{4,6}$",
        "sourceSectionKey": "11.1",
        "sourceHeading": "### 11.1 - `sponsor.full_name`, `sponsor.dob`, `sponsor.uci`, `sponsor.address`, `sponsor.email`, `sponsor.phone`"
      },
      "options": [],
      "sortOrder": 103,
      "formatterKey": null,
      "mappingJson": {},
      "metadata": {
        "source": "official_package_scaffold",
        "mappingStatus": "placeholder",
        "onboardingState": "needs_mapping",
        "sourceSectionKey": "11.1"
      }
    },
    {
      "canonicalPath": "sponsor.address",
      "prompt": "What is your sponsor's current residential address?",
      "helpText": "Where you actually live, not a P.O. Box. Used for correspondence unless you specify a different mailing address.",
      "inputType": "structured",
      "validationJson": {
        "required": true,
        "raw": "required",
        "inputTypeRaw": "structured { unit, street_number, street_name, city, province_state, postal_code, country }",
        "descriptor": "Mirror of `client.*` for the Canadian sponsor. Same types and validation.",
        "sourceSectionKey": "11.1",
        "sourceHeading": "### 11.1 - `sponsor.full_name`, `sponsor.dob`, `sponsor.uci`, `sponsor.address`, `sponsor.email`, `sponsor.phone`"
      },
      "options": [],
      "sortOrder": 104,
      "formatterKey": null,
      "mappingJson": {},
      "metadata": {
        "source": "official_package_scaffold",
        "mappingStatus": "placeholder",
        "onboardingState": "needs_mapping",
        "sourceSectionKey": "11.1"
      }
    },
    {
      "canonicalPath": "sponsor.email",
      "prompt": "What is your sponsor's email address?",
      "helpText": "Use a personal email you check daily. IRCC sends time-sensitive requests to this address with deadlines as short as 7 days.",
      "inputType": "text",
      "validationJson": {
        "required": true,
        "raw": "required, must be valid email",
        "inputTypeRaw": "email",
        "descriptor": "Mirror of `client.*` for the Canadian sponsor. Same types and validation.",
        "sourceSectionKey": "11.1",
        "sourceHeading": "### 11.1 - `sponsor.full_name`, `sponsor.dob`, `sponsor.uci`, `sponsor.address`, `sponsor.email`, `sponsor.phone`"
      },
      "options": [],
      "sortOrder": 105,
      "formatterKey": null,
      "mappingJson": {},
      "metadata": {
        "source": "official_package_scaffold",
        "mappingStatus": "placeholder",
        "onboardingState": "needs_mapping",
        "sourceSectionKey": "11.1"
      }
    },
    {
      "canonicalPath": "sponsor.phone",
      "prompt": "What is your sponsor's primary phone number?",
      "helpText": "Include country code. Use the number where you can be reached during business hours.",
      "inputType": "text",
      "validationJson": {
        "required": true,
        "raw": "required, E.164 format",
        "inputTypeRaw": "phone (with country code)",
        "descriptor": "Mirror of `client.*` for the Canadian sponsor. Same types and validation.",
        "sourceSectionKey": "11.1",
        "sourceHeading": "### 11.1 - `sponsor.full_name`, `sponsor.dob`, `sponsor.uci`, `sponsor.address`, `sponsor.email`, `sponsor.phone`"
      },
      "options": [],
      "sortOrder": 106,
      "formatterKey": null,
      "mappingJson": {},
      "metadata": {
        "source": "official_package_scaffold",
        "mappingStatus": "placeholder",
        "onboardingState": "needs_mapping",
        "sourceSectionKey": "11.1"
      }
    },
    {
      "canonicalPath": "sponsor.status_in_canada",
      "prompt": "What is your sponsor's status in Canada?",
      "helpText": "Citizen or PR only - work/study permit holders cannot sponsor. Bare PR meeting residency obligation is acceptable.",
      "inputType": "select",
      "validationJson": {
        "required": true,
        "raw": "required",
        "inputTypeRaw": "select [Citizen, Permanent Resident, Registered Indian]",
        "sourceSectionKey": "11.7",
        "sourceHeading": "### 11.7 - `sponsor.status_in_canada`"
      },
      "options": [
        {
          "id": "citizen",
          "label": "Citizen"
        },
        {
          "id": "permanent_resident",
          "label": "Permanent Resident"
        },
        {
          "id": "registered_indian",
          "label": "Registered Indian"
        }
      ],
      "sortOrder": 107,
      "formatterKey": null,
      "mappingJson": {},
      "metadata": {
        "source": "official_package_scaffold",
        "mappingStatus": "placeholder",
        "onboardingState": "needs_mapping",
        "sourceSectionKey": "11.7"
      }
    },
    {
      "canonicalPath": "sponsor.income_last_3_years",
      "prompt": "What was your sponsor's annual income in each of the last 3 years (CAD)?",
      "helpText": "From line 15000 of Notice of Assessment from CRA. Required for parents/grandparents sponsorship; optional for spousal.",
      "inputType": "structured",
      "validationJson": {
        "raw": "conditional on sponsorship type = parents or grandparents",
        "inputTypeRaw": "structured { year_minus_1: number, year_minus_2: number, year_minus_3: number }",
        "conditional": true,
        "sourceSectionKey": "11.8",
        "sourceHeading": "### 11.8 - `sponsor.income_last_3_years`"
      },
      "options": [],
      "sortOrder": 108,
      "formatterKey": null,
      "mappingJson": {},
      "metadata": {
        "source": "official_package_scaffold",
        "mappingStatus": "placeholder",
        "onboardingState": "needs_mapping",
        "sourceSectionKey": "11.8"
      }
    }
  ],
  "xfaPaths": [
    {
      "xfaPathTemplate": "form1.TextField[0]",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.CurrentPage",
      "xfaDatasetPath": "none",
      "fieldType": "number",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.PageCount",
      "xfaDatasetPath": "none",
      "fieldType": "number",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.TextField[1]",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.appHeader.TextField[0]",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.appHeader.TextField[1]",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.TextField",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.Header.titleSF.ReaderInfo",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.Header.titleSF.FormVersion",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.Header.titleSF.crcNum",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.Header.titleSF.DateLastValidated",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.Header.titleSF.PrevSpouseAge",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.Header.ButtonsHeader.btnValidate",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.Header.ButtonsHeader.btnClearAll",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorDetails.ApplicationValidatedFlag",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorDetails.genDetails.q1.Proceed",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorDetails.genDetails.q1.Proceed.No",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorDetails.genDetails.q1.Proceed.Yes",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorDetails.genDetails.q1.ApplicationValidatedFlagMirror",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorDetails.genDetails.q2.LangPref",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorDetails.genDetails.q3.CoSignerInd",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorDetails.genDetails.q3.CoSignerInd.No",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorDetails.genDetails.q3.CoSignerInd.Yes",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorDetails.genDetails.q4.PAFamilyName",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorDetails.genDetails.q4.PAGivenName",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorDetails.genDetails.PADOB.DOBYear",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorDetails.genDetails.PADOB.DOBMonth",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorDetails.genDetails.PADOB.DOBDay",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorDetails.genDetails.q5New.Relationship",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorDetails.genDetails.q5New.Other",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorDetails.genDetails.q5New.RelationFrom",
      "xfaDatasetPath": null,
      "fieldType": "date",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorDetails.q1.FamilyName",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorDetails.q1.GivenName",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorDetails.q2.AliasName.AliasNameIndicator.AliasNameIndicator",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorDetails.q2.AliasName.AliasNameIndicator.AliasNameIndicator.No",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorDetails.q2.AliasName.AliasNameIndicator.AliasNameIndicator.Yes",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorDetails.q2.AliasName.AliasFamilyName",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorDetails.q2.AliasName.AliasGivenName",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorDetails.q3-4-5.sex.Sex",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorDetails.q3-4-5.dob.DOBDay",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorDetails.q3-4-5.dob.DOBMonth",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorDetails.q3-4-5.dob.DOBYear",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorDetails.q3-4-5.pob.PlaceBirthCity",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorDetails.q3-4-5.pob.PlaceBirthCountry",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorDetails.q6New.StatusInCan",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorDetails.q7New.UCI",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorDetails.q7New.DateStatInCan",
      "xfaDatasetPath": null,
      "fieldType": "date",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorDetails.q7New.StatusDates.FromYr",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorDetails.q7New.StatusDates.FromMM",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorDetails.q7New.StatusDates.FromDD",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorDetails.q7cNew.SameNameInd",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorDetails.q7cNew.SameNameInd.No",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorDetails.q7cNew.SameNameInd.Yes",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorDetails.q7cNew.FamilyName",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorDetails.q7cNew.GivenName",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorDetails.q8New.a-b.MaritalStatus",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorDetails.q8New.a-b.DateOfMarriage",
      "xfaDatasetPath": null,
      "fieldType": "date",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorDetails.q8New.a-b.MarriageDate.FromYr",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorDetails.q8New.a-b.MarriageDate.FromMM",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorDetails.q8New.a-b.MarriageDate.FromDD",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorDetails.q8New.c.FamilyName",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorDetails.q8New.c.GivenName",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorDetails.q9New.fullname.PrevMarriedIndicator",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorDetails.q9New.fullname.PrevMarriedIndicator.No",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorDetails.q9New.fullname.PrevMarriedIndicator.Yes",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorDetails.q9New.fullname.PMFamilyName",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorDetails.q9New.fullname.PMGivenName",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorDetails.PrevSpouseDOB.DOBYear",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorDetails.PrevSpouseDOB.DOBMonth",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorDetails.PrevSpouseDOB.DOBDay",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorDetails.q9bNew.TypeOfRelationship",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorDetails.q9bNew.ToDate",
      "xfaDatasetPath": null,
      "fieldType": "date",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorDetails.q9bNew.FromDate",
      "xfaDatasetPath": null,
      "fieldType": "date",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorDetails.q9bNew.PreviouslyMarriedDates.FromYr",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorDetails.q9bNew.PreviouslyMarriedDates.FromMM",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorDetails.q9bNew.PreviouslyMarriedDates.FromDD",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorDetails.q9bNew.PreviouslyMarriedDates.ToYr",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorDetails.q9bNew.PreviouslyMarriedDates.ToMM",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorDetails.q9bNew.PreviouslyMarriedDates.ToDD",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorContactInfo.q1.AddressRow1.POBox",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorContactInfo.q1.AddressRow1.AptUnit",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorContactInfo.q1.AddressRow1.StreetNum",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorContactInfo.q1.AddressRow1.Streetname",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorContactInfo.q1.AddressRow2.CityTown",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorContactInfo.q1.AddressRow2.Country",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorContactInfo.q1.AddressRow2.ProvinceState",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorContactInfo.q1.AddressRow2.PostalCode",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorContactInfo.q1.AddressRow2.District",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorContactInfo.q2.SameAsMailingIndicator",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorContactInfo.q2.SameAsMailingIndicator.No",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorContactInfo.q2.SameAsMailingIndicator.Yes",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorContactInfo.q2.ResidentialAddressRow1.AptUnit",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorContactInfo.q2.ResidentialAddressRow1.StreetNum",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorContactInfo.q2.ResidentialAddressRow1.Streetname",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorContactInfo.q2.ResidentialAddressRow1.CityTown",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorContactInfo.q2.ResidentialAddressRow2.Country",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorContactInfo.q2.ResidentialAddressRow2.ProvinceState",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorContactInfo.q2.ResidentialAddressRow2.PostalCode",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorContactInfo.q2.ResidentialAddressRow2.District",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorContactInfo.q3-4.Phone.CanadaUS",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorContactInfo.q3-4.Phone.Other",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorContactInfo.q3-4.Phone.ActualNumber",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorContactInfo.q3-4.Phone.Type",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorContactInfo.q3-4.Phone.NumberExt",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorContactInfo.q3-4.Phone.NumberCountry",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorContactInfo.q3-4.Phone.NANumber.AreaCode",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorContactInfo.q3-4.Phone.NANumber.FirstThree",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorContactInfo.q3-4.Phone.NANumber.LastFive",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorContactInfo.q3-4.Phone.IntlNumber.IntlNumber",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorContactInfo.q3-4.AltPhone.CanadaUS",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorContactInfo.q3-4.AltPhone.Other",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorContactInfo.q3-4.AltPhone.ActualNumber",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorContactInfo.q3-4.AltPhone.Type",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorContactInfo.q3-4.AltPhone.NumberExt",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorContactInfo.q3-4.AltPhone.NumberCountry",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorContactInfo.q3-4.AltPhone.NANumber.AreaCode",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorContactInfo.q3-4.AltPhone.NANumber.FirstThree",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorContactInfo.q3-4.AltPhone.NANumber.LastFive",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorContactInfo.q3-4.AltPhone.IntlNumber.IntlNumber",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorContactInfo.q5-6.Phone.FaxCanOther.CanadaUS",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorContactInfo.q5-6.Phone.FaxCanOther.Other",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorContactInfo.q5-6.Phone.NumberExt",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorContactInfo.q5-6.Phone.NumberCountry",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorContactInfo.q5-6.Phone.ActualNumber",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorContactInfo.q5-6.Phone.NANumber.AreaCode",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorContactInfo.q5-6.Phone.NANumber.FirstThree",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorContactInfo.q5-6.Phone.NANumber.LastFive",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorContactInfo.q5-6.Phone.IntlNumber.IntlNumber",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorContactInfo.q5-6.Email.Email",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorResidency.question.LiveOutsideCan",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorResidency.question.LiveOutsideCan.No",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorResidency.question.LiveOutsideCan.Yes",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorResidency.question.LiveQC",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorResidency.question.LiveQC.No",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorResidency.question.LiveQC.Yes",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorEA.q1.Over18Ind",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorEA.q1.Over18Ind.No",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorEA.q1.Over18Ind.Yes",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorEA.q2.CanCitzInd",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorEA.q2.CanCitzInd.No",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorEA.q2.CanCitzInd.Yes",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorEA.q3.SpouseCLInd",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorEA.q3.SpouseCLInd.No",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorEA.q3.SpouseCLInd.Yes",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorEA.q4.ResideCanInd",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorEA.q4.ResideCanInd.No",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorEA.q4.ResideCanInd.Yes",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorEA.q5.PrevSponsored",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorEA.q5.PrevSponsored.No",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorEA.q5.PrevSponsored.Yes",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorEA.q6.PrevAppInd",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorEA.q6.PrevAppInd.No",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorEA.q6.PrevAppInd.Yes",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorEA.q7.SocialAssistInd",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorEA.q7.SocialAssistInd.No",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorEA.q7.SocialAssistInd.Yes",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorEA.q8.BankruptInd",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorEA.q8.BankruptInd.No",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorEA.q8.BankruptInd.Yes",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorEA.q9.PrevSocialInd",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorEA.q9.PrevSocialInd.No",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorEA.q9.PrevSocialInd.Yes",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorEA.q10.UndertakeInd",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorEA.q10.UndertakeInd.No",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorEA.q10.UndertakeInd.Yes",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorEA.q11.LeaveCanInd",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorEA.q11.LeaveCanInd.No",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorEA.q11.LeaveCanInd.Yes",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorEA.q12.LatePayInd",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorEA.q12.LatePayInd.No",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorEA.q12.LatePayInd.Yes",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorEA.q13.JailInd",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorEA.q13.JailInd.No",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorEA.q13.JailInd.Yes",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorEA.q14.SexOffInd",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorEA.q14.SexOffInd.No",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorEA.q14.SexOffInd.Yes",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorEA.q15.SupportPayInd",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorEA.q15.SupportPayInd.No",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorEA.q15.SupportPayInd.Yes",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorEA.q16.RevokeCitzInd",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorEA.q16.RevokeCitzInd.No",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorEA.q16.RevokeCitzInd.Yes",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorEA.q17.InadmissibleInd",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorEA.q17.InadmissibleInd.No",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorEA.q17.InadmissibleInd.Yes",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorEA.q18.ActParlimentInd",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorEA.q18.ActParlimentInd.No",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorEA.q18.ActParlimentInd.Yes",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.SponsorEA.IfYesDetails.Details",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignDetails.q1.FamilyName",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignDetails.q1.GivenName",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignDetails.q2.AliasFamilyName",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignDetails.q2.AliasGivenName",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignDetails.q2.AliasNameIndicator.AliasNameIndicator",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignDetails.q2.AliasNameIndicator.AliasNameIndicator.No",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignDetails.q2.AliasNameIndicator.AliasNameIndicator.Yes",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignDetails.q3-4-5.sex.Sex",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignDetails.q3-4-5.dob.DOBDay",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignDetails.q3-4-5.dob.DOBMonth",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignDetails.q3-4-5.dob.DOBYear",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignDetails.q3-4-5.pob.PlaceBirthCity",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignDetails.q3-4-5.pob.PlaceBirthCountry",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignDetails.q6New.StatusInCan",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignDetails.q7New.UCI",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignDetails.q7New.DateStatInCan",
      "xfaDatasetPath": null,
      "fieldType": "date",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignDetails.q7New.StatusDates.FromYr",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignDetails.q7New.StatusDates.FromMM",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignDetails.q7New.StatusDates.FromDD",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignDetails.q7cNew.SameNameInd",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignDetails.q7cNew.SameNameInd.No",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignDetails.q7cNew.SameNameInd.Yes",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignDetails.q7cNew.FamilyName",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignDetails.q7cNew.GivenName",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignDetails.q8New.a-b-c.Rel2Sponsor",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignDetails.q8New.a-b-c.Other",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignDetails.q8New.a-b-c.MaritalStatusNew",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignDetails.q8New.d.DateOfMarriage",
      "xfaDatasetPath": null,
      "fieldType": "date",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignDetails.q8New.d.MarriageDate.FromYr",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignDetails.q8New.d.MarriageDate.FromMM",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignDetails.q8New.d.MarriageDate.FromDD",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignDetails.q8New.e.FamilyName",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignDetails.q8New.e.GivenName",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignDetails.q9New.PrevMarriedIndicator",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignDetails.q9New.PrevMarriedIndicator.No",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignDetails.q9New.PrevMarriedIndicator.Yes",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignDetails.q9New.PMFamilyName",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignDetails.q9New.PMGivenName",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignDetails.q9bNew.TypeOfRelationship",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignDetails.q9bNew.FromDate.FromDate",
      "xfaDatasetPath": null,
      "fieldType": "date",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignDetails.q9bNew.ToDate.ToDate",
      "xfaDatasetPath": null,
      "fieldType": "date",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignDetails.q9bNew.PreviouslyMarriedDates.FromYr",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignDetails.q9bNew.PreviouslyMarriedDates.FromMM",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignDetails.q9bNew.PreviouslyMarriedDates.FromDD",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignDetails.q9bNew.PreviouslyMarriedDates.ToYr",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignDetails.q9bNew.PreviouslyMarriedDates.ToMM",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignDetails.q9bNew.PreviouslyMarriedDates.ToDD",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignDetails.q9bNew.PrevSpouseDOB.DOBYear",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignDetails.q9bNew.PrevSpouseDOB.DOBMonth",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignDetails.q9bNew.PrevSpouseDOB.DOBDay",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignContactInfo.q1-2.Phone.CanadaUS",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignContactInfo.q1-2.Phone.Other",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignContactInfo.q1-2.Phone.Type",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignContactInfo.q1-2.Phone.NumberCountry",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignContactInfo.q1-2.Phone.NumberExt",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignContactInfo.q1-2.Phone.ActualNumber",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignContactInfo.q1-2.Phone.NANumber.AreaCode",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignContactInfo.q1-2.Phone.NANumber.FirstThree",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignContactInfo.q1-2.Phone.NANumber.LastFive",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignContactInfo.q1-2.Phone.IntlNumber.IntlNumber",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignContactInfo.q1-2.AltPhone.CanadaUS",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignContactInfo.q1-2.AltPhone.Other",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignContactInfo.q1-2.AltPhone.Type",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignContactInfo.q1-2.AltPhone.NumberCountry",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignContactInfo.q1-2.AltPhone.NumberExt",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignContactInfo.q1-2.AltPhone.ActualNumber",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignContactInfo.q1-2.AltPhone.NANumber.AreaCode",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignContactInfo.q1-2.AltPhone.NANumber.FirstThree",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignContactInfo.q1-2.AltPhone.NANumber.LastFive",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignContactInfo.q1-2.AltPhone.IntlNumber.IntlNumber",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignContactInfo.q3-4.Fax.FaxCanOther.CanadaUS",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignContactInfo.q3-4.Fax.FaxCanOther.Other",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignContactInfo.q3-4.Fax.NumberExt",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignContactInfo.q3-4.Fax.NumberCountry",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignContactInfo.q3-4.Fax.ActualNumber",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignContactInfo.q3-4.Fax.NANumber.AreaCode",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignContactInfo.q3-4.Fax.NANumber.FirstThree",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignContactInfo.q3-4.Fax.NANumber.LastFive",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignContactInfo.q3-4.Fax.IntlNumber.IntlNumber",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignContactInfo.q3-4.Email.Email",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignResidency.question.LiveQC",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignResidency.question.LiveQC.No",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignResidency.question.LiveQC.Yes",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignResidency.question.LiveOutsideCan",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignResidency.question.LiveOutsideCan.No",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignResidency.question.LiveOutsideCan.Yes",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignEA.q1.Over18Ind",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignEA.q1.Over18Ind.No",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignEA.q1.Over18Ind.Yes",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignEA.q2.CanCitzInd",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignEA.q2.CanCitzInd.No",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignEA.q2.CanCitzInd.Yes",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignEA.q4.ResideCanInd",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignEA.q4.ResideCanInd.No",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignEA.q4.ResideCanInd.Yes",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignEA.q7.SocialAssistInd",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignEA.q7.SocialAssistInd.No",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignEA.q7.SocialAssistInd.Yes",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignEA.q8.BankruptInd",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignEA.q8.BankruptInd.No",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignEA.q8.BankruptInd.Yes",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignEA.q9.PrevSocialInd",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignEA.q9.PrevSocialInd.No",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignEA.q9.PrevSocialInd.Yes",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignEA.q10.UndertakeInd",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignEA.q10.UndertakeInd.No",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignEA.q10.UndertakeInd.Yes",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignEA.q11.LeaveCanInd",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignEA.q11.LeaveCanInd.No",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignEA.q11.LeaveCanInd.Yes",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignEA.q12.LatePayInd",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignEA.q12.LatePayInd.No",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignEA.q12.LatePayInd.Yes",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignEA.q13.JailInd",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignEA.q13.JailInd.No",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignEA.q13.JailInd.Yes",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignEA.q14.SexOffInd",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignEA.q14.SexOffInd.No",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignEA.q14.SexOffInd.Yes",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignEA.q15.SupportPayInd",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignEA.q15.SupportPayInd.No",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignEA.q15.SupportPayInd.Yes",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignEA.q16.RevokeCitzInd",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignEA.q16.RevokeCitzInd.No",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignEA.q16.RevokeCitzInd.Yes",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignEA.q17.InadmissibleInd",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignEA.q17.InadmissibleInd.No",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignEA.q17.InadmissibleInd.Yes",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignEA.q18.ActParlimentInd",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignEA.q18.ActParlimentInd.No",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignEA.q18.ActParlimentInd.Yes",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.CoSigner.CosignEA.IfYesDetails.Details",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part1.ButtonsFooter.ValidateButtonBottom",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part2.Signatures.Sigs.SponSiglbl",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part2.Signatures.Sigs.SponSigDate",
      "xfaDatasetPath": null,
      "fieldType": "date",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part2.Signatures.Sigs.CoSignSiglbl",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part2.Signatures.Sigs.CoSignSigDate",
      "xfaDatasetPath": null,
      "fieldType": "date",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part2.Signatures.Sigs.PASiglbl",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part2.Signatures.Sigs.PASignDate",
      "xfaDatasetPath": null,
      "fieldType": "date",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Part2.Signatures.Sigs.ButtonsFooter.ValidateButtonBottom",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Barcodes.DateLastValidated",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Barcodes.PaperFormsBarcode1",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Barcodes.PaperFormsBarcode2",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Barcodes.PaperFormsBarcode3",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Barcodes.PaperFormsBarcode4",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Barcodes.PaperFormsBarcode5",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.barcodeValues.TextField1[0]",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.barcodeValues.TextField1[1]",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.barcodeValues.Button4",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.barcodeValues.Button5",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.barcodeValues.TextField1[2]",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.barcodeValues.TextField1[3]",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.barcodeValues.TextField1[4]",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.SignatureField1",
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
    "officialFormCode": "IMM 1344",
    "requirementCount": 41,
    "extractedXfaPathCount": 344
  }
};
