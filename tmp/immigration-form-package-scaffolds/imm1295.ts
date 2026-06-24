import type { OfficialImmigrationFormPackage } from "@/lib/immigration/smart-intakes/official-form-packages";

export const IMM1295_OFFICIAL_PACKAGE: OfficialImmigrationFormPackage = {
  "key": "ircc_imm1295_2023_09_01",
  "slug": "imm1295",
  "officialFormCode": "IMM 1295",
  "title": "Application for a Work Permit Made Outside of Canada",
  "versionLabel": "ircc-2023-09-xfa",
  "effectiveDate": "2023-09-01",
  "sourceUrl": "https://www.canada.ca/content/dam/ircc/documents/pdf/english/kits/forms/imm1295/01-09-2023/imm1295e.pdf",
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
  "assetFileName": "imm1295e.pdf",
  "assetStoragePath": "storage://immigration-form-assets/ircc/imm_1295/2023-09/imm1295e.pdf",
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
      "canonicalPath": "client.us_pr_status",
      "prompt": "Are you a lawful Permanent Resident of the United States with a valid alien registration card (Green Card)?",
      "helpText": "US Green Card holders may be exempt from certain visa requirements when transiting Canada.",
      "inputType": "boolean",
      "validationJson": {
        "required": true,
        "raw": "required",
        "inputTypeRaw": "boolean",
        "sourceSectionKey": "2.7",
        "sourceHeading": "### 2.7 - `client.us_pr_status`"
      },
      "options": [],
      "sortOrder": 22,
      "formatterKey": null,
      "mappingJson": {},
      "metadata": {
        "source": "official_package_scaffold",
        "mappingStatus": "placeholder",
        "onboardingState": "needs_mapping",
        "sourceSectionKey": "2.7"
      }
    },
    {
      "canonicalPath": "client.us_green_card_number",
      "prompt": "What is your US Green Card number and expiry date?",
      "helpText": "Required if you answered yes to the previous question. The number is on the back of the card.",
      "inputType": "structured",
      "validationJson": {
        "raw": "conditional on us_pr_status = true",
        "inputTypeRaw": "text + date",
        "conditional": true,
        "sourceSectionKey": "2.8",
        "sourceHeading": "### 2.8 - `client.us_green_card_number`"
      },
      "options": [],
      "sortOrder": 23,
      "formatterKey": null,
      "mappingJson": {},
      "metadata": {
        "source": "official_package_scaffold",
        "mappingStatus": "placeholder",
        "onboardingState": "needs_mapping",
        "sourceSectionKey": "2.8"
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
      "canonicalPath": "client.address_history_5y",
      "prompt": "List every country or territory you have lived in for more than 6 months in the past 5 years.",
      "helpText": "Country-level only, not full address. Include immigration status you held in each.",
      "inputType": "repeating",
      "validationJson": {
        "required": true,
        "raw": "required if address_history_10y not collected",
        "inputTypeRaw": "repeating { country, from_date, to_date, immigration_status: text }",
        "sourceSectionKey": "3.8",
        "sourceHeading": "### 3.8 - `client.address_history_5y`"
      },
      "options": [],
      "sortOrder": 31,
      "formatterKey": null,
      "mappingJson": {},
      "metadata": {
        "source": "official_package_scaffold",
        "mappingStatus": "placeholder",
        "onboardingState": "needs_mapping",
        "sourceSectionKey": "3.8"
      }
    },
    {
      "canonicalPath": "client.intended_address_in_canada",
      "prompt": "Where do you plan to stay or live in Canada?",
      "helpText": "Best guess if exact address unknown. School address for students, employer address for workers, family address for visitors.",
      "inputType": "structured",
      "validationJson": {
        "required": true,
        "raw": "required for all temporary resident applications",
        "inputTypeRaw": "structured (same as 3.1) with optional flag",
        "sourceSectionKey": "3.9",
        "sourceHeading": "### 3.9 - `client.intended_address_in_canada`"
      },
      "options": [],
      "sortOrder": 32,
      "formatterKey": null,
      "mappingJson": {},
      "metadata": {
        "source": "official_package_scaffold",
        "mappingStatus": "placeholder",
        "onboardingState": "needs_mapping",
        "sourceSectionKey": "3.9"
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
      "canonicalPath": "client.family_in_canada",
      "prompt": "Do you have any family members currently in Canada?",
      "helpText": "Includes Canadian citizens, PRs, work permit holders, study permit holders, refugee claimants - anyone in Canada legally or otherwise.",
      "inputType": "repeating",
      "validationJson": {
        "required": true,
        "raw": "required",
        "inputTypeRaw": "repeating { full_name, relationship: select, status_in_canada: select, address_in_canada }",
        "sourceSectionKey": "4.11",
        "sourceHeading": "### 4.11 - `client.family_in_canada`"
      },
      "options": [],
      "sortOrder": 44,
      "formatterKey": null,
      "mappingJson": {},
      "metadata": {
        "source": "official_package_scaffold",
        "mappingStatus": "placeholder",
        "onboardingState": "needs_mapping",
        "sourceSectionKey": "4.11"
      }
    },
    {
      "canonicalPath": "client.current_occupation",
      "prompt": "What is your current occupation?",
      "helpText": "Job title in plain English. Don't translate company-specific titles (\"Senior Software Engineer III\" -> just \"Software Engineer\").",
      "inputType": "text",
      "validationJson": {
        "required": true,
        "raw": "required",
        "inputTypeRaw": "text",
        "sourceSectionKey": "8.1",
        "sourceHeading": "### 8.1 - `client.current_occupation`"
      },
      "options": [],
      "sortOrder": 71,
      "formatterKey": null,
      "mappingJson": {},
      "metadata": {
        "source": "official_package_scaffold",
        "mappingStatus": "placeholder",
        "onboardingState": "needs_mapping",
        "sourceSectionKey": "8.1"
      }
    },
    {
      "canonicalPath": "client.intended_occupation_canada",
      "prompt": "What occupation will you pursue in Canada?",
      "helpText": "For PR: the NOC code you're claiming experience under. For work permits: matches the LMIA or job offer.",
      "inputType": "structured",
      "validationJson": {
        "required": true,
        "raw": "required for PR and work permits",
        "inputTypeRaw": "text + NOC code",
        "sourceSectionKey": "8.2",
        "sourceHeading": "### 8.2 - `client.intended_occupation_canada`"
      },
      "options": [],
      "sortOrder": 72,
      "formatterKey": null,
      "mappingJson": {},
      "metadata": {
        "source": "official_package_scaffold",
        "mappingStatus": "placeholder",
        "onboardingState": "needs_mapping",
        "sourceSectionKey": "8.2"
      }
    },
    {
      "canonicalPath": "client.current_employer",
      "prompt": "Who is your current employer?",
      "helpText": "Full legal name of company. If self-employed, enter \"Self-employed\" and your business name.",
      "inputType": "text",
      "validationJson": {
        "required": true,
        "raw": "required if currently employed",
        "inputTypeRaw": "text",
        "sourceSectionKey": "8.7",
        "sourceHeading": "### 8.7 - `client.current_employer`"
      },
      "options": [],
      "sortOrder": 77,
      "formatterKey": null,
      "mappingJson": {},
      "metadata": {
        "source": "official_package_scaffold",
        "mappingStatus": "placeholder",
        "onboardingState": "needs_mapping",
        "sourceSectionKey": "8.7"
      }
    },
    {
      "canonicalPath": "client.salary_canadian_dollars",
      "prompt": "What is your current annual salary in Canadian dollars?",
      "helpText": "Convert at today's exchange rate. Include base salary only - don't include bonuses or stock.",
      "inputType": "number",
      "validationJson": {
        "required": false,
        "raw": "optional",
        "inputTypeRaw": "number",
        "sourceSectionKey": "8.8",
        "sourceHeading": "### 8.8 - `client.salary_canadian_dollars`"
      },
      "options": [],
      "sortOrder": 78,
      "formatterKey": null,
      "mappingJson": {},
      "metadata": {
        "source": "official_package_scaffold",
        "mappingStatus": "placeholder",
        "onboardingState": "needs_mapping",
        "sourceSectionKey": "8.8"
      }
    },
    {
      "canonicalPath": "client.lmia_number",
      "prompt": "What is your LMIA number?",
      "helpText": "Format: A1234567 or similar. From the positive LMIA letter your employer received from ESDC.",
      "inputType": "text",
      "validationJson": {
        "raw": "conditional on work permit being LMIA-based",
        "inputTypeRaw": "text",
        "conditional": true,
        "sourceSectionKey": "8.9",
        "sourceHeading": "### 8.9 - `client.lmia_number`"
      },
      "options": [],
      "sortOrder": 79,
      "formatterKey": null,
      "mappingJson": {},
      "metadata": {
        "source": "official_package_scaffold",
        "mappingStatus": "placeholder",
        "onboardingState": "needs_mapping",
        "sourceSectionKey": "8.9"
      }
    },
    {
      "canonicalPath": "client.lmia_exempt_code",
      "prompt": "Which LMIA-exemption code applies to your work permit?",
      "helpText": "A-codes (international agreements: USMCA, CETA), C-codes (Canadian interest: intra-company transfers, mobilite Francophone), R-codes (charitable, religious).",
      "inputType": "select",
      "validationJson": {
        "raw": "conditional on work permit being LMIA-exempt",
        "inputTypeRaw": "select (full LMIA exemption code list)",
        "conditional": true,
        "sourceSectionKey": "8.10",
        "sourceHeading": "### 8.10 - `client.lmia_exempt_code`"
      },
      "options": [],
      "sortOrder": 80,
      "formatterKey": null,
      "mappingJson": {},
      "metadata": {
        "source": "official_package_scaffold",
        "mappingStatus": "placeholder",
        "onboardingState": "needs_mapping",
        "sourceSectionKey": "8.10"
      }
    },
    {
      "canonicalPath": "client.travel_to_canada_history",
      "prompt": "List every previous trip to Canada.",
      "helpText": "Include all visits - visitor, student, work, transit. Match against your passport entry/exit stamps.",
      "inputType": "repeating",
      "validationJson": {
        "required": true,
        "raw": "required",
        "inputTypeRaw": "repeating { from_date, to_date, purpose: select, status_held: select }",
        "sourceSectionKey": "9.4",
        "sourceHeading": "### 9.4 - `client.travel_to_canada_history`"
      },
      "options": [],
      "sortOrder": 84,
      "formatterKey": null,
      "mappingJson": {},
      "metadata": {
        "source": "official_package_scaffold",
        "mappingStatus": "placeholder",
        "onboardingState": "needs_mapping",
        "sourceSectionKey": "9.4"
      }
    },
    {
      "canonicalPath": "client.previous_canada_applications",
      "prompt": "Have you ever applied for any Canadian visa, permit, or PR before?",
      "helpText": "Include applications that were approved, refused, or withdrawn. Include eTAs.",
      "inputType": "repeating",
      "validationJson": {
        "required": true,
        "raw": "required",
        "inputTypeRaw": "repeating { application_type: select, year, outcome: select [approved, refused, withdrawn, abandoned], reference_number: text, refusal_reason: longtext }",
        "sourceSectionKey": "9.5",
        "sourceHeading": "### 9.5 - `client.previous_canada_applications`"
      },
      "options": [
        {
          "id": "approved",
          "label": "approved"
        },
        {
          "id": "refused",
          "label": "refused"
        },
        {
          "id": "withdrawn",
          "label": "withdrawn"
        },
        {
          "id": "abandoned",
          "label": "abandoned"
        }
      ],
      "sortOrder": 85,
      "formatterKey": null,
      "mappingJson": {},
      "metadata": {
        "source": "official_package_scaffold",
        "mappingStatus": "placeholder",
        "onboardingState": "needs_mapping",
        "sourceSectionKey": "9.5"
      }
    },
    {
      "canonicalPath": "client.tb_contact_2y",
      "prompt": "In the past 2 years, have you been in close contact with someone with active tuberculosis?",
      "helpText": "Triggers medical examination requirement.",
      "inputType": "boolean",
      "validationJson": {
        "required": true,
        "raw": "required",
        "inputTypeRaw": "boolean",
        "sourceSectionKey": "9.9",
        "sourceHeading": "### 9.9 - `client.tb_contact_2y`"
      },
      "options": [],
      "sortOrder": 89,
      "formatterKey": null,
      "mappingJson": {},
      "metadata": {
        "source": "official_package_scaffold",
        "mappingStatus": "placeholder",
        "onboardingState": "needs_mapping",
        "sourceSectionKey": "9.9"
      }
    },
    {
      "canonicalPath": "client.medical_condition",
      "prompt": "Do you have any physical or mental health condition that requires social or health services beyond medication?",
      "helpText": "Affects medical inadmissibility assessment. Common conditions managed with medication don't require disclosure here.",
      "inputType": "structured",
      "validationJson": {
        "required": true,
        "raw": "required",
        "inputTypeRaw": "boolean + longtext",
        "sourceSectionKey": "9.10",
        "sourceHeading": "### 9.10 - `client.medical_condition`"
      },
      "options": [],
      "sortOrder": 90,
      "formatterKey": null,
      "mappingJson": {},
      "metadata": {
        "source": "official_package_scaffold",
        "mappingStatus": "placeholder",
        "onboardingState": "needs_mapping",
        "sourceSectionKey": "9.10"
      }
    },
    {
      "canonicalPath": "client.previously_overstayed",
      "prompt": "Have you ever overstayed a visa, worked or studied without authorization in any country?",
      "helpText": "Major red flag if yes. Disclose anyway - IRCC checks. Hiding it is worse than the original violation.",
      "inputType": "structured",
      "validationJson": {
        "required": true,
        "raw": "required",
        "inputTypeRaw": "boolean + longtext",
        "sourceSectionKey": "9.11",
        "sourceHeading": "### 9.11 - `client.previously_overstayed`"
      },
      "options": [],
      "sortOrder": 91,
      "formatterKey": null,
      "mappingJson": {},
      "metadata": {
        "source": "official_package_scaffold",
        "mappingStatus": "placeholder",
        "onboardingState": "needs_mapping",
        "sourceSectionKey": "9.11"
      }
    },
    {
      "canonicalPath": "client.financial_support_source",
      "prompt": "Who is paying for your stay in Canada?",
      "helpText": "Self, parents, spouse, scholarship, employer, sponsor. Each requires different supporting documentation.",
      "inputType": "multi_select",
      "validationJson": {
        "required": true,
        "raw": "required",
        "inputTypeRaw": "multi_select [Self, Parents, Spouse, Scholarship, Employer, Loan, Sponsor, Other]",
        "sourceSectionKey": "10.6",
        "sourceHeading": "### 10.6 - `client.financial_support_source`"
      },
      "options": [
        {
          "id": "self",
          "label": "Self"
        },
        {
          "id": "parents",
          "label": "Parents"
        },
        {
          "id": "spouse",
          "label": "Spouse"
        },
        {
          "id": "scholarship",
          "label": "Scholarship"
        },
        {
          "id": "employer",
          "label": "Employer"
        },
        {
          "id": "loan",
          "label": "Loan"
        },
        {
          "id": "sponsor",
          "label": "Sponsor"
        },
        {
          "id": "other",
          "label": "Other"
        }
      ],
      "sortOrder": 98,
      "formatterKey": null,
      "mappingJson": {},
      "metadata": {
        "source": "official_package_scaffold",
        "mappingStatus": "placeholder",
        "onboardingState": "needs_mapping",
        "sourceSectionKey": "10.6"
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
    }
  ],
  "xfaPaths": [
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
      "xfaPathTemplate": "form1.TextField[0]",
      "xfaDatasetPath": null,
      "fieldType": "text",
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
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.appHeader.TextField[1]",
      "xfaDatasetPath": null,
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
      "xfaPathTemplate": "form1.Page1.Header.Button1",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.Header.CRCNum",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.ButtonsHeader.ValidateButton[0]",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.ButtonsHeader.ValidateButton[1]",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.ButtonsHeader.Age",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.ButtonsHeader.AdultFlag",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.ButtonsHeader.FormVersion",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.ButtonsHeader.PrevSpouseAge",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.ServiceIn.ServiceIn",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.VisaType.VisaType",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.UCIClientID",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.Name.FamilyName",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.Name.GivenName",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.AliasName.AliasFamilyName",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.AliasName.AliasGivenName",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.AliasName.AliasNameIndicator.AliasNameIndicator",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.AliasName.AliasNameIndicator.AliasNameIndicator.No",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.AliasName.AliasNameIndicator.AliasNameIndicator.Yes",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.Sex.Sex",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.DOBYear",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.DOBMonth",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.DOBDay",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.PlaceBirthCity",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.PlaceBirthCountry",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.Citizenship.Citizenship",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.CurrentCOR.Row2.Country",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.CurrentCOR.Row2.Status",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.CurrentCOR.Row2.Other",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.CurrentCOR.Row2.FromDate",
      "xfaDatasetPath": null,
      "fieldType": "date",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.CurrentCOR.Row2.ToDate",
      "xfaDatasetPath": null,
      "fieldType": "date",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.CORDates.FromYr",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.CORDates.FromMM",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.CORDates.FromDD",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.CORDates.ToYr",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.CORDates.ToMM",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.CORDates.ToDD",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.PCRIndicator",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.PCRIndicator.No",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.PCRIndicator.Yes",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.Fragment1.PreviousCOR.Row2.Country",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.Fragment1.PreviousCOR.Row2.Status",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.Fragment1.PreviousCOR.Row2.Other",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.Fragment1.PreviousCOR.Row2.FromDate",
      "xfaDatasetPath": null,
      "fieldType": "date",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.Fragment1.PreviousCOR.Row2.ToDate",
      "xfaDatasetPath": null,
      "fieldType": "date",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.Fragment1.PreviousCOR.Row3.Country",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.Fragment1.PreviousCOR.Row3.Status",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.Fragment1.PreviousCOR.Row3.Other",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.Fragment1.PreviousCOR.Row3.FromDate",
      "xfaDatasetPath": null,
      "fieldType": "date",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.Fragment1.PreviousCOR.Row3.ToDate",
      "xfaDatasetPath": null,
      "fieldType": "date",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.Fragment1.PCRDatesR1.FromYr",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.Fragment1.PCRDatesR1.FromMM",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.Fragment1.PCRDatesR1.FromDD",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.Fragment1.PCRDatesR1.ToYr",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.Fragment1.PCRDatesR1.ToMM",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.Fragment1.PCRDatesR1.ToDD",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.Fragment1.PCRDatesR2.FromYr",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.Fragment1.PCRDatesR2.FromMM",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.Fragment1.PCRDatesR2.FromDD",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.Fragment1.PCRDatesR2.ToYr",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.Fragment1.PCRDatesR2.ToMM",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.Fragment1.PCRDatesR2.ToDD",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.SameAsCORIndicator",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.SameAsCORIndicator.No",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.SameAsCORIndicator.Yes",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.CountryWhereApplying.Row2.Country",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.CountryWhereApplying.Row2.Status",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.CountryWhereApplying.Row2.Other",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.CountryWhereApplying.Row2.FromDate",
      "xfaDatasetPath": null,
      "fieldType": "date",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.CountryWhereApplying.Row2.ToDate",
      "xfaDatasetPath": null,
      "fieldType": "date",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.CWADates.FromYr",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.CWADates.FromMM",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.CWADates.FromDD",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.CWADates.ToYr",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.CWADates.ToMM",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.CWADates.ToDD",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.ApplicationValidatedFlag",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.MaritalStatus.SectionA.MaritalStatus",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.MaritalStatus.SectionA.DateOfMarriage",
      "xfaDatasetPath": null,
      "fieldType": "date",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.MaritalStatus.SectionA.MarriageDate.FromYr",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.MaritalStatus.SectionA.MarriageDate.FromMM",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.MaritalStatus.SectionA.MarriageDate.FromDD",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.MaritalStatus.SectionA.FamilyName",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.MaritalStatus.SectionA.GivenName",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page2.MaritalStatus.SectionA.PrevMarriedIndicator",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page2.MaritalStatus.SectionA.PrevMarriedIndicator.No",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page2.MaritalStatus.SectionA.PrevMarriedIndicator.Yes",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page2.MaritalStatus.SectionA.DateLastValidated.DateCalc",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page2.MaritalStatus.SectionA.DateLastValidated.Year",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page2.MaritalStatus.SectionA.DateLastValidated.Month",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page2.MaritalStatus.SectionA.DateLastValidated.Day",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page2.MaritalStatus.SectionA.PMFamilyName",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page2.MaritalStatus.SectionA.GivenName.PMGivenName",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page2.MaritalStatus.SectionA.PrevSpouseDOB.DOBYear",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page2.MaritalStatus.SectionA.PrevSpouseDOB.DOBMonth",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page2.MaritalStatus.SectionA.PrevSpouseDOB.DOBDay",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page2.MaritalStatus.SectionA.TypeOfRelationship",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page2.MaritalStatus.SectionA.FromDate",
      "xfaDatasetPath": null,
      "fieldType": "date",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page2.MaritalStatus.SectionA.ToDate.ToDate",
      "xfaDatasetPath": null,
      "fieldType": "date",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page2.MaritalStatus.SectionA.PreviouslyMarriedDates.FromYr",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page2.MaritalStatus.SectionA.PreviouslyMarriedDates.FromMM",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page2.MaritalStatus.SectionA.PreviouslyMarriedDates.FromDD",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page2.MaritalStatus.SectionA.PreviouslyMarriedDates.ToYr",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page2.MaritalStatus.SectionA.PreviouslyMarriedDates.ToMM",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page2.MaritalStatus.SectionA.PreviouslyMarriedDates.ToDD",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page2.MaritalStatus.SectionA.Languages.languages.nativeLang.nativeLang",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page2.MaritalStatus.SectionA.Languages.languages.ableToCommunicate.ableToCommunicate",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page2.MaritalStatus.SectionA.Languages.languages.lov",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page2.MaritalStatus.SectionA.Languages.LanguageTest",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page2.MaritalStatus.SectionA.Languages.LanguageTest.No",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page2.MaritalStatus.SectionA.Languages.LanguageTest.Yes",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page2.MaritalStatus.SectionA.Passport.PassportNum.PassportNum",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page2.MaritalStatus.SectionA.Passport.CountryofIssue.CountryofIssue",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page2.MaritalStatus.SectionA.Passport.IssueDate.IssueDate",
      "xfaDatasetPath": null,
      "fieldType": "date",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page2.MaritalStatus.SectionA.Passport.ExpiryDate",
      "xfaDatasetPath": null,
      "fieldType": "date",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page2.MaritalStatus.SectionA.Passport.IssueYYYY",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page2.MaritalStatus.SectionA.Passport.IssueMM",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page2.MaritalStatus.SectionA.Passport.IssueDD",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page2.MaritalStatus.SectionA.Passport.expiryYYYY",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page2.MaritalStatus.SectionA.Passport.expiryMM",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page2.MaritalStatus.SectionA.Passport.expiryDD",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page2.MaritalStatus.SectionA.Passport.TaiwanPIN",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page2.MaritalStatus.SectionA.Passport.TaiwanPIN.No",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page2.MaritalStatus.SectionA.Passport.TaiwanPIN.Yes",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page2.MaritalStatus.SectionA.Passport.IsraelPassportIndicator",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page2.MaritalStatus.SectionA.Passport.IsraelPassportIndicator.No",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page2.MaritalStatus.SectionA.Passport.IsraelPassportIndicator.Yes",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page2.natID.q1.natIDIndicator",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page2.natID.q1.natIDIndicator.No",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page2.natID.q1.natIDIndicator.Yes",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page2.natID.natIDdocs.DocNum.DocNum",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page2.natID.natIDdocs.CountryofIssue.CountryofIssue",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page2.natID.natIDdocs.IssueDate.IssueDate",
      "xfaDatasetPath": null,
      "fieldType": "date",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page2.natID.natIDdocs.ExpiryDate",
      "xfaDatasetPath": null,
      "fieldType": "date",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page2.USCard.q1.usCardIndicator",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page2.USCard.q1.usCardIndicator.No",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page2.USCard.q1.usCardIndicator.Yes",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page2.USCard.usCarddocs.DocNum.DocNum",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page2.USCard.usCarddocs.ExpiryDate",
      "xfaDatasetPath": null,
      "fieldType": "date",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page2.ContactInformation.contact.AddressRow1.POBox.POBox",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page2.ContactInformation.contact.AddressRow1.Apt.AptUnit",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page2.ContactInformation.contact.AddressRow1.StreetNum.StreetNum",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page2.ContactInformation.contact.AddressRow1.Streetname.Streetname",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page2.ContactInformation.contact.AddressRow2.CityTow.CityTown",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page2.ContactInformation.contact.AddressRow2.Country.Country",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page2.ContactInformation.contact.AddressRow2.ProvinceState.ProvinceState",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page2.ContactInformation.contact.AddressRow2.PostalCode.PostalCode",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page2.ContactInformation.contact.AddressRow2.District",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page2.ContactInformation.contact.SameAsMailingIndicator",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page2.ContactInformation.contact.SameAsMailingIndicator.No",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page2.ContactInformation.contact.SameAsMailingIndicator.Yes",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page2.ContactInformation.contact.ResidentialAddressRow1.AptUnit.AptUnit",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page2.ContactInformation.contact.ResidentialAddressRow1.StreetNum.StreetNum",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page2.ContactInformation.contact.ResidentialAddressRow1.StreetName.Streetname",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page2.ContactInformation.contact.ResidentialAddressRow1.CityTown.CityTown",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page2.ContactInformation.contact.ResidentialAddressRow2.Country.Country",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page2.ContactInformation.contact.ResidentialAddressRow2.ProvinceState.ProvinceState",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page2.ContactInformation.contact.ResidentialAddressRow2.PostalCode.PostalCode",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page2.ContactInformation.contact.ResidentialAddressRow2.District",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page2.ContactInformation.contact.PhoneNumbers.Phone.Type",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page2.ContactInformation.contact.PhoneNumbers.Phone.CanadaUS",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page2.ContactInformation.contact.PhoneNumbers.Phone.Other",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page2.ContactInformation.contact.PhoneNumbers.Phone.NumberExt",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page2.ContactInformation.contact.PhoneNumbers.Phone.NumberCountry",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page2.ContactInformation.contact.PhoneNumbers.Phone.ActualNumber",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page2.ContactInformation.contact.PhoneNumbers.Phone.NANumber.AreaCode",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page2.ContactInformation.contact.PhoneNumbers.Phone.NANumber.FirstThree",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page2.ContactInformation.contact.PhoneNumbers.Phone.NANumber.LastFive",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page2.ContactInformation.contact.PhoneNumbers.Phone.IntlNumber.IntlNumber",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page2.ContactInformation.contact.PhoneNumbers.AltPhone.Type",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page2.ContactInformation.contact.PhoneNumbers.AltPhone.CanadaUS",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page2.ContactInformation.contact.PhoneNumbers.AltPhone.Other",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page2.ContactInformation.contact.PhoneNumbers.AltPhone.NumberExt",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page2.ContactInformation.contact.PhoneNumbers.AltPhone.NumberCountry",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page2.ContactInformation.contact.PhoneNumbers.AltPhone.ActualNumber",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page2.ContactInformation.contact.PhoneNumbers.AltPhone.NANumber.AreaCode",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page2.ContactInformation.contact.PhoneNumbers.AltPhone.NANumber.FirstThree",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page2.ContactInformation.contact.PhoneNumbers.AltPhone.NANumber.LastFive",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page2.ContactInformation.contact.PhoneNumbers.AltPhone.IntlNumber.IntlNumber",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page3.FaxEmail.Phone.CanadaUS",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page3.FaxEmail.Phone.Other",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page3.FaxEmail.Phone.NumberExt",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page3.FaxEmail.Phone.NumberCountry",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page3.FaxEmail.Phone.ActualNumber",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page3.FaxEmail.Phone.NANumber.AreaCode",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page3.FaxEmail.Phone.NANumber.FirstThree",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page3.FaxEmail.Phone.NANumber.LastFive",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page3.FaxEmail.Phone.IntlNumber.IntlNumber",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page3.FaxEmail.Email",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page3.DetailsOfIntendedWork.DetailsOfWork.TypeofWork.WorkPermitType",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page3.DetailsOfIntendedWork.DetailsOfWork.PurposeRow1.EmployerName.EmployerName",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page3.DetailsOfIntendedWork.DetailsOfWork.PurposeRow1.Address.Address",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page3.IntendedLocationInCanada.intendedLocation.ProvinceState.ProvinceState",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page3.IntendedLocationInCanada.intendedLocation.CityTown.CityTown",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page3.IntendedLocationInCanada.intendedLocation.Address",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page3.DetailsOfWorkCont.details.jobTitle",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page3.DetailsOfWorkCont.details.posDesc",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page3.DetailsOfWorkCont.details.HowLongStudy.FromDate",
      "xfaDatasetPath": null,
      "fieldType": "date",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page3.DetailsOfWorkCont.details.HowLongStudy.ToDate",
      "xfaDatasetPath": null,
      "fieldType": "date",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page3.DetailsOfWorkCont.details.LMO.LMO",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page3.LCP.Caregiver.ChildCare",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page3.LCP.Caregiver.Disabled",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page3.LCP.Caregiver.Elderly",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page3.LCP.Caregiver.Other",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page3.LCP.Caregiver.checkBoxCalcField",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page3.LCP.Caregiver.personsCare.noPersons",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page3.PageWrapper.Education.EducationIndicator",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page3.PageWrapper.Education.EducationIndicator.No",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page3.PageWrapper.Education.EducationIndicator.Yes",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page3.PageWrapper.Education.Edu_Row1.FromYear",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page3.PageWrapper.Education.Edu_Row1.FromMonth",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page3.PageWrapper.Education.Edu_Row1.ToYear",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page3.PageWrapper.Education.Edu_Row1.ToMonth",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page3.PageWrapper.Education.Edu_Row1.FieldOfStudy",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page3.PageWrapper.Education.Edu_Row1.School",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page3.PageWrapper.Education.Edu_Row1.CityTown",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page3.PageWrapper.Education.Edu_Row1.Country.Country",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page3.PageWrapper.Education.Edu_Row1.ProvState",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page3.PageWrapper.Occupation.OccupationRow1.FromYear",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page3.PageWrapper.Occupation.OccupationRow1.FromMonth",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page3.PageWrapper.Occupation.OccupationRow1.ToYear",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page3.PageWrapper.Occupation.OccupationRow1.ToMonth",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page3.PageWrapper.Occupation.OccupationRow1.Occupation.Occupation",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page3.PageWrapper.Occupation.OccupationRow1.Employer",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page3.PageWrapper.Occupation.OccupationRow1.CityTown.CityTown",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page3.PageWrapper.Occupation.OccupationRow1.Country.Country",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page3.PageWrapper.Occupation.OccupationRow1.ProvState",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page3.PageWrapper.Occupation.OccupationRow2.FromYear",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page3.PageWrapper.Occupation.OccupationRow2.FromMonth",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page3.PageWrapper.Occupation.OccupationRow2.ToYear",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page3.PageWrapper.Occupation.OccupationRow2.ToMonth",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page3.PageWrapper.Occupation.OccupationRow2.Occupation.Occupation",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page3.PageWrapper.Occupation.OccupationRow2.Employer",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page3.PageWrapper.Occupation.OccupationRow2.CityTown.CityTown",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page3.PageWrapper.Occupation.OccupationRow2.Country.Country",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page3.PageWrapper.Occupation.OccupationRow2.ProvState",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page3.PageWrapper.Occupation.OccupationRow3.FromYear",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page3.PageWrapper.Occupation.OccupationRow3.FromMonth",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page3.PageWrapper.Occupation.OccupationRow3.ToYear",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page3.PageWrapper.Occupation.OccupationRow3.ToMonth",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page3.PageWrapper.Occupation.OccupationRow3.Occupation.Occupation",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page3.PageWrapper.Occupation.OccupationRow3.Employer",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page3.PageWrapper.Occupation.OccupationRow3.CityTown.CityTown",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page3.PageWrapper.Occupation.OccupationRow3.Country.Country",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page3.PageWrapper.Occupation.OccupationRow3.ProvState",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page4.BackgroundInfo_SectionHeader.ClearBkgButton",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page4.BackgroundInfo.Details.MedicalDetails",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page4.BackgroundInfo.Choice[0]",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page4.BackgroundInfo.Choice[0].No",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page4.BackgroundInfo.Choice[0].Yes",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page4.BackgroundInfo.Choice[1]",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page4.BackgroundInfo.Choice[1].No",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page4.BackgroundInfo.Choice[1].Yes",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page4.BackgroundInfo.backgroundInfoCalc",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page4.BackgroundInfo2.VisaChoice1",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page4.BackgroundInfo2.VisaChoice1.No",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page4.BackgroundInfo2.VisaChoice1.Yes",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page4.BackgroundInfo2.VisaChoice2",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page4.BackgroundInfo2.VisaChoice2.No",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page4.BackgroundInfo2.VisaChoice2.Yes",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page4.BackgroundInfo2.Details.refusedDetails",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page4.BackgroundInfo2.VisaChoice3",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page4.BackgroundInfo2.VisaChoice3.No",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page4.BackgroundInfo2.VisaChoice3.Yes",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page4.PageWrapper.BackgroundInfo3.Choice",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page4.PageWrapper.BackgroundInfo3.Choice.No",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page4.PageWrapper.BackgroundInfo3.Choice.Yes",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page4.PageWrapper.BackgroundInfo3.militaryServiceDetails",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page4.PageWrapper.Military.Choice",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page4.PageWrapper.Military.Choice.No",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page4.PageWrapper.Military.Choice.Yes",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page4.PageWrapper.Military.militaryServiceDetails",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page4.PageWrapper.Occupation.Choice",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page4.PageWrapper.Occupation.Choice.No",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page4.PageWrapper.Occupation.Choice.Yes",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page4.PageWrapper.GovPosition.Choice",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page4.PageWrapper.GovPosition.Choice.No",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page4.PageWrapper.GovPosition.Choice.Yes",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page4.Consent0.Choice",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page4.Consent0.Choice.No",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page4.Consent0.Choice.Yes",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page4.Consent0.TextField2",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page4.Consent0.C1CertificateIssueDate",
      "xfaDatasetPath": null,
      "fieldType": "date",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page4.ButtonsFooter.ValidateButtonBottom",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page4.ButtonsFooter.ReaderInfo",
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
      "xfaPathTemplate": "form1.Page5.TextField1[0]",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page5.TextField1[1]",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page5.TextField1[2]",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page5.TextField1[3]",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page5.TextField1[4]",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page5.Button2",
      "xfaDatasetPath": "none",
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
    "officialFormCode": "IMM 1295",
    "requirementCount": 35,
    "extractedXfaPathCount": 303
  }
};
