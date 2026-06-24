import type { OfficialImmigrationFormPackage } from "@/lib/immigration/smart-intakes/official-form-packages";

export const IMM0008_OFFICIAL_PACKAGE: OfficialImmigrationFormPackage = {
  "key": "ircc_imm0008_2025_03_01",
  "slug": "imm0008",
  "officialFormCode": "IMM 0008",
  "title": "Generic Application Form for Canada",
  "versionLabel": "ircc-2025-03-xfa",
  "effectiveDate": "2025-03-01",
  "sourceUrl": "https://www.canada.ca/content/dam/ircc/documents/pdf/english/kits/forms/imm0008/01-03-2025/imm0008e.pdf",
  "answerScopeStrategy": "matter_family",
  "preferredPdfAdapter": "python-pikepdf-xfa",
  "generationCapabilities": {
    "workflowKind": "validated_barcode_pdf",
    "supportsAutomatedPdfGeneration": true,
    "requiresValidationWorkflow": true,
    "requires2dBarcode": true,
    "requiresManualSignature": false,
    "requiresPortalSubmission": false,
    "notes": [
      "Current IRCC workflow requires validated 2D barcodes."
    ]
  },
  "assetFileName": "imm0008e.pdf",
  "assetStoragePath": "storage://immigration-form-assets/ircc/imm_0008/2025-03/imm0008e.pdf",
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
      "canonicalPath": "client.native_language",
      "prompt": "What is your native language?",
      "helpText": "Your first or strongest language. This is separate from the language you'll be tested in for Express Entry.",
      "inputType": "text",
      "validationJson": {
        "required": true,
        "raw": "required",
        "inputTypeRaw": "text (with autocomplete)",
        "sourceSectionKey": "1.10",
        "sourceHeading": "### 1.10 - `client.native_language`"
      },
      "options": [],
      "sortOrder": 10,
      "formatterKey": null,
      "mappingJson": {},
      "metadata": {
        "source": "official_package_scaffold",
        "mappingStatus": "placeholder",
        "onboardingState": "needs_mapping",
        "sourceSectionKey": "1.10"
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
      "canonicalPath": "client.eye_colour",
      "prompt": "What colour are your eyes?",
      "helpText": "Black, Blue, Brown, Green, Grey, Hazel, Other. Used for biometric records.",
      "inputType": "select",
      "validationJson": {
        "required": true,
        "raw": "required",
        "inputTypeRaw": "select",
        "sourceSectionKey": "1.12",
        "sourceHeading": "### 1.12 - `client.eye_colour`"
      },
      "options": [],
      "sortOrder": 12,
      "formatterKey": null,
      "mappingJson": {},
      "metadata": {
        "source": "official_package_scaffold",
        "mappingStatus": "placeholder",
        "onboardingState": "needs_mapping",
        "sourceSectionKey": "1.12"
      }
    },
    {
      "canonicalPath": "client.height_cm",
      "prompt": "What is your height in centimetres?",
      "helpText": "Round to the nearest centimetre. To convert from feet/inches, multiply inches by 2.54.",
      "inputType": "number",
      "validationJson": {
        "required": true,
        "raw": "required, range 50-250",
        "inputTypeRaw": "number",
        "minimum": 50,
        "maximum": 250,
        "sourceSectionKey": "1.13",
        "sourceHeading": "### 1.13 - `client.height_cm`"
      },
      "options": [],
      "sortOrder": 13,
      "formatterKey": null,
      "mappingJson": {},
      "metadata": {
        "source": "official_package_scaffold",
        "mappingStatus": "placeholder",
        "onboardingState": "needs_mapping",
        "sourceSectionKey": "1.13"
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
      "canonicalPath": "client.gender_identity_differs",
      "prompt": "Does your gender identity differ from the sex marker on your passport?",
      "helpText": "If yes, you may need to complete IRM 0002 (Request for Change of Sex or Gender Identifier). This does not affect application eligibility - IRCC accommodates this routinely.",
      "inputType": "boolean",
      "validationJson": {
        "required": true,
        "raw": "required",
        "inputTypeRaw": "boolean",
        "sourceSectionKey": "1.15",
        "sourceHeading": "### 1.15 - `client.gender_identity_differs`"
      },
      "options": [],
      "sortOrder": 15,
      "formatterKey": null,
      "mappingJson": {},
      "metadata": {
        "source": "official_package_scaffold",
        "mappingStatus": "placeholder",
        "onboardingState": "needs_mapping",
        "sourceSectionKey": "1.15"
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
      "canonicalPath": "client.passport_taiwan_personal_id",
      "prompt": "(Taiwan passports only) What is your Personal Identification Number?",
      "helpText": "Required only if you hold a Taiwanese passport. The 10-character ID printed on your passport.",
      "inputType": "text",
      "validationJson": {
        "raw": "conditional on country_of_issue = Taiwan",
        "inputTypeRaw": "text",
        "conditional": true,
        "sourceSectionKey": "2.5",
        "sourceHeading": "### 2.5 - `client.passport_taiwan_personal_id`"
      },
      "options": [],
      "sortOrder": 20,
      "formatterKey": null,
      "mappingJson": {},
      "metadata": {
        "source": "official_package_scaffold",
        "mappingStatus": "placeholder",
        "onboardingState": "needs_mapping",
        "sourceSectionKey": "2.5"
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
      "canonicalPath": "client.phone_alternate",
      "prompt": "Do you have an alternate phone number?",
      "helpText": "Optional. Useful if your primary number is a work line that may change.",
      "inputType": "text",
      "validationJson": {
        "required": false,
        "raw": "optional",
        "inputTypeRaw": "phone",
        "sourceSectionKey": "3.6",
        "sourceHeading": "### 3.6 - `client.phone_alternate`"
      },
      "options": [],
      "sortOrder": 29,
      "formatterKey": null,
      "mappingJson": {},
      "metadata": {
        "source": "official_package_scaffold",
        "mappingStatus": "placeholder",
        "onboardingState": "needs_mapping",
        "sourceSectionKey": "3.6"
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
      "canonicalPath": "client.intended_destination_province",
      "prompt": "Which Canadian province or territory do you intend to settle in?",
      "helpText": "For PR applications, this affects which provincial settlement services you'll be referred to. You can move later, but be honest about current intent.",
      "inputType": "select",
      "validationJson": {
        "required": true,
        "raw": "required for PR applications",
        "inputTypeRaw": "select (Canadian provinces/territories)",
        "sourceSectionKey": "3.10",
        "sourceHeading": "### 3.10 - `client.intended_destination_province`"
      },
      "options": [],
      "sortOrder": 33,
      "formatterKey": null,
      "mappingJson": {},
      "metadata": {
        "source": "official_package_scaffold",
        "mappingStatus": "placeholder",
        "onboardingState": "needs_mapping",
        "sourceSectionKey": "3.10"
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
      "canonicalPath": "client.children_count",
      "prompt": "How many children do you have, including from previous relationships?",
      "helpText": "Include adopted children, biological children, and stepchildren you have legal responsibility for. Include adult children - IRCC asks about all dependants.",
      "inputType": "number",
      "validationJson": {
        "required": true,
        "raw": "required, integer 0-30",
        "inputTypeRaw": "number",
        "sourceSectionKey": "4.6",
        "sourceHeading": "### 4.6 - `client.children_count`"
      },
      "options": [],
      "sortOrder": 39,
      "formatterKey": null,
      "mappingJson": {},
      "metadata": {
        "source": "official_package_scaffold",
        "mappingStatus": "placeholder",
        "onboardingState": "needs_mapping",
        "sourceSectionKey": "4.6"
      }
    },
    {
      "canonicalPath": "client.children",
      "prompt": "List all your children - biological, adopted, and step.",
      "helpText": "**Critical:** Even non-accompanying children must be declared. Failure to declare a child bars you from sponsoring them later, possibly forever. Include children given up for adoption.",
      "inputType": "repeating",
      "validationJson": {
        "required": true,
        "raw": "required if children_count > 0",
        "inputTypeRaw": "repeating { family_name, given_names, dob, country_of_birth, sex, relationship: select [biological, adopted, step], accompanying: boolean, current_address: structured, marital_status: select, current_occupation: text }",
        "sourceSectionKey": "4.7",
        "sourceHeading": "### 4.7 - `client.children`"
      },
      "options": [
        {
          "id": "biological",
          "label": "biological"
        },
        {
          "id": "adopted",
          "label": "adopted"
        },
        {
          "id": "step",
          "label": "step"
        }
      ],
      "sortOrder": 40,
      "formatterKey": null,
      "mappingJson": {},
      "metadata": {
        "source": "official_package_scaffold",
        "mappingStatus": "placeholder",
        "onboardingState": "needs_mapping",
        "sourceSectionKey": "4.7"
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
      "canonicalPath": "spouse.accompanying",
      "prompt": "Will your spouse accompany you to Canada?",
      "helpText": "**Important:** Even if non-accompanying, your spouse must be declared and may need medical examination. Non-accompanying spouses can be sponsored later but only if properly declared now.",
      "inputType": "select",
      "validationJson": {
        "required": true,
        "raw": "required",
        "inputTypeRaw": "select [Yes - accompanying, No - non-accompanying, Already in Canada]",
        "sourceSectionKey": "5.6",
        "sourceHeading": "### 5.6 - `spouse.accompanying`"
      },
      "options": [
        {
          "id": "yes_accompanying",
          "label": "Yes - accompanying"
        },
        {
          "id": "no_non_accompanying",
          "label": "No - non-accompanying"
        },
        {
          "id": "already_in_canada",
          "label": "Already in Canada"
        }
      ],
      "sortOrder": 51,
      "formatterKey": null,
      "mappingJson": {},
      "metadata": {
        "source": "official_package_scaffold",
        "mappingStatus": "placeholder",
        "onboardingState": "needs_mapping",
        "sourceSectionKey": "5.6"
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
      "canonicalPath": "client.refused_visa_any_country",
      "prompt": "Have you ever been refused a visa, permit, or asylum claim by any country (including Canada)?",
      "helpText": "Includes US, UK, Schengen, Australia, NZ, anywhere. Refusals must be explained even if decades old. Don't hide refusals - IRCC has data-sharing agreements.",
      "inputType": "structured",
      "validationJson": {
        "required": true,
        "raw": "required",
        "inputTypeRaw": "boolean + repeating { country, year, type: select, reason: longtext }",
        "sourceSectionKey": "9.6",
        "sourceHeading": "### 9.6 - `client.refused_visa_any_country`"
      },
      "options": [],
      "sortOrder": 86,
      "formatterKey": null,
      "mappingJson": {},
      "metadata": {
        "source": "official_package_scaffold",
        "mappingStatus": "placeholder",
        "onboardingState": "needs_mapping",
        "sourceSectionKey": "9.6"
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
    }
  ],
  "xfaPaths": [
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
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.Header.titleSF.Button1",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.Header.titleSF.CRCNum",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.Header.titleSF.ReaderInfo",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.Header.ButtonsHeader.validateFormbutton",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.Header.ButtonsHeader.clearForm",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.Header.ButtonsHeader.AdultFlag",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.Header.ButtonsHeader.Age",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.Header.ButtonsHeader.FormVersion",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.Header.ButtonsHeader.PrevAge",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.genDetails.q1.Program",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.genDetails.q1.Category",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.genDetails.q1.ApplicationValidatedFlagMirror",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.genDetails.q3.NumberOfApps",
      "xfaDatasetPath": null,
      "fieldType": "number",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.genDetails.q4.OfficeRequested",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.genDetails.q5.CorrespondenceLang",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.genDetails.q5.InterviewLang",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.genDetails.q5.InterpreterRequested",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.genDetails.q6.Prov",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.genDetails.q6.CityTown",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.genDetails.q7.CSQInd",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.genDetails.q7.CSQInd.No",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.genDetails.q7.CSQInd.Yes",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.genDetails.q7.CSQNum",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.genDetails.q7.CSQDate",
      "xfaDatasetPath": null,
      "fieldType": "date",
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
      "xfaPathTemplate": "form1.Page1.PersonalDetails.q1.FamilyName",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.q1.GivenName",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.q2.AliasName.AliasNameIndicator.AliasNameIndicator",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.q2.AliasName.AliasNameIndicator.AliasNameIndicator.No",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.q2.AliasName.AliasNameIndicator.AliasNameIndicator.Yes",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.q2.AliasName.AliasFamilyName",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.q2.AliasName.AliasGivenName",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.q3-4-5-6.UCI",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.q3-4-5-6.Sex.Sex",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.q3-4-5-6.heightCM",
      "xfaDatasetPath": null,
      "fieldType": "number",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.q3-4-5-6.heightFT",
      "xfaDatasetPath": null,
      "fieldType": "number",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.q3-4-5-6.heightIN",
      "xfaDatasetPath": null,
      "fieldType": "number",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.q3-4-5-6.eyeColor.eyeColor",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.q7-8.DOB.DOBYYYY",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.q7-8.DOB.DOBMM",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.q7-8.DOB.DOBDD",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.q7-8.PlaceBirthCity",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.q7-8.PlaceBirthCountry",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.q9.Citizenship1",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.q9.Citizenship2",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.q10.CurrentCOR.Row2.Country",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.q10.CurrentCOR.Row2.Status",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.q10.CurrentCOR.Row2.Other",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.q10.CurrentCOR.Row2.FromDate",
      "xfaDatasetPath": null,
      "fieldType": "date",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.q10.CurrentCOR.Row2.ToDate",
      "xfaDatasetPath": null,
      "fieldType": "date",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.q11.DateLastEntry",
      "xfaDatasetPath": null,
      "fieldType": "date",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.q11.place",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.q13.PCRIndicator",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.q13.PCRIndicator.No",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.q13.PCRIndicator.Yes",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.q13.PrevCOR.PreviousCOR.Row2.Country",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.q13.PrevCOR.PreviousCOR.Row2.Status",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.q13.PrevCOR.PreviousCOR.Row2.Other",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.q13.PrevCOR.PreviousCOR.Row2.FromDate",
      "xfaDatasetPath": null,
      "fieldType": "date",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.q13.PrevCOR.PreviousCOR.Row2.ToDate",
      "xfaDatasetPath": null,
      "fieldType": "date",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.q13.PrevCOR.PreviousCOR.Row3.Country",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.q13.PrevCOR.PreviousCOR.Row3.Status",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.q13.PrevCOR.PreviousCOR.Row3.Other",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.q13.PrevCOR.PreviousCOR.Row3.FromDate",
      "xfaDatasetPath": null,
      "fieldType": "date",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.q13.PrevCOR.PreviousCOR.Row3.ToDate",
      "xfaDatasetPath": null,
      "fieldType": "date",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.q14.MaritalStatus.MaritalStatus",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.q14.MaritalStatus.DateOfMarriage",
      "xfaDatasetPath": null,
      "fieldType": "date",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.q14.MaritalStatus.FamilyName",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.q14.MaritalStatus.GivenName",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.q15.PrevMarriedIndicator",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.q15.PrevMarriedIndicator.No",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.q15.PrevMarriedIndicator.Yes",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.q15.PMFamilyName",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.q15.PMGivenName",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.q15.TypeOfRelationship",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.q15.FromDate",
      "xfaDatasetPath": null,
      "fieldType": "date",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.q15.ToDate",
      "xfaDatasetPath": null,
      "fieldType": "date",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.q15.dob.DOBDay",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.q15.dob.DOBMonth",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.PersonalDetails.q15.dob.DOBYear",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.contactInformation.q1.AddressRow1.POBox.POBox",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.contactInformation.q1.AddressRow1.Apt.AptUnit",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.contactInformation.q1.AddressRow1.StreetNum.StreetNum",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.contactInformation.q1.AddressRow1.Streetname.Streetname",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.contactInformation.q1.AddressRow2.CityTown.CityTown",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.contactInformation.q1.AddressRow2.Country.Country",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.contactInformation.q1.AddressRow2.ProvinceState.ProvinceState",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.contactInformation.q1.AddressRow2.PostalCode.PostalCode",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.contactInformation.q1.AddressRow2.District",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.contactInformation.q2.SameAsMailingIndicator",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.contactInformation.q2.SameAsMailingIndicator.No",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.contactInformation.q2.SameAsMailingIndicator.Yes",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.contactInformation.q2.ResidentialAddressRow1.AptUnit.AptUnit",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.contactInformation.q2.ResidentialAddressRow1.StreetNum.StreetNum",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.contactInformation.q2.ResidentialAddressRow1.StreetName.Streetname",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.contactInformation.q2.ResidentialAddressRow1.CityTown.CityTown",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.contactInformation.q2.ResidentialAddressRow2.Country.Country",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.contactInformation.q2.ResidentialAddressRow2.ProvinceState.ProvinceState",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.contactInformation.q2.ResidentialAddressRow2.PostalCode.PostalCode",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.contactInformation.q2.ResidentialAddressRow2.District",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.contactInformation.q3-4.Phone.Type",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.contactInformation.q3-4.Phone.CanadaUS",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.contactInformation.q3-4.Phone.Other",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.contactInformation.q3-4.Phone.NumberExt",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.contactInformation.q3-4.Phone.NumberCountry",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.contactInformation.q3-4.Phone.ActualNumber",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.contactInformation.q3-4.Phone.NANumber.AreaCode",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.contactInformation.q3-4.Phone.NANumber.FirstThree",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.contactInformation.q3-4.Phone.NANumber.LastFive",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.contactInformation.q3-4.Phone.IntlNumber.IntlNumber",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.contactInformation.q3-4.AltPhone.Type",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.contactInformation.q3-4.AltPhone.CanadaUS",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.contactInformation.q3-4.AltPhone.Other",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.contactInformation.q3-4.AltPhone.NumberExt",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.contactInformation.q3-4.AltPhone.NumberCountry",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.contactInformation.q3-4.AltPhone.ActualNumber",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.contactInformation.q3-4.AltPhone.NANumber.AreaCode",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.contactInformation.q3-4.AltPhone.NANumber.FirstThree",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.contactInformation.q3-4.AltPhone.NANumber.LastFive",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.contactInformation.q3-4.AltPhone.IntlNumber.IntlNumber",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.contactInformation.q5-6.FaxPhone.CanadaUS",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.contactInformation.q5-6.FaxPhone.Other",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.contactInformation.q5-6.FaxPhone.NumberExt",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.contactInformation.q5-6.FaxPhone.NumberCountry",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.contactInformation.q5-6.FaxPhone.ActualNumber",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.contactInformation.q5-6.FaxPhone.NANumber.AreaCode",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.contactInformation.q5-6.FaxPhone.NANumber.FirstThree",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.contactInformation.q5-6.FaxPhone.NANumber.LastFive",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.contactInformation.q5-6.FaxPhone.IntlNumber.IntlNumber",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.contactInformation.q5-6.Email",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.passport.Passport.passportValidInd",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.passport.Passport.passportValidInd.No",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.passport.Passport.passportValidInd.Yes",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.passport.Passport.PassportNum.PassportNum",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.passport.Passport.CountryofIssue.CountryofIssue",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.passport.Passport.IssueDate.IssueDate",
      "xfaDatasetPath": null,
      "fieldType": "date",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.passport.Passport.ExpiryDate",
      "xfaDatasetPath": null,
      "fieldType": "date",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.passport.Passport.TaiwanPIN",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.passport.Passport.TaiwanPIN.No",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.passport.Passport.TaiwanPIN.Yes",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.passport.Passport.IsraelPassportIndicator",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.passport.Passport.IsraelPassportIndicator.No",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.passport.Passport.IsraelPassportIndicator.Yes",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.natID.q1.natIDIndicator",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.natID.q1.natIDIndicator.No",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.natID.q1.natIDIndicator.Yes",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.natID.natIDdocs.DocNum.DocNum",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.natID.natIDdocs.CountryofIssue.CountryofIssue",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.natID.natIDdocs.IssueDate.IssueDate",
      "xfaDatasetPath": null,
      "fieldType": "date",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.natID.natIDdocs.ExpiryDate",
      "xfaDatasetPath": null,
      "fieldType": "date",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.uslpr.q1.uslprIndicator",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.uslpr.q1.uslprIndicator.No",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.uslpr.q1.uslprIndicator.Yes",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.uslpr.uslprDetails.uscisNum.uscisNum",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.uslpr.uslprDetails.ExpiryDate",
      "xfaDatasetPath": null,
      "fieldType": "date",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.educationOccupation.EduOccupation.Education.levelEdu.levelEdu",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.educationOccupation.EduOccupation.yearsOfEdu",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.educationOccupation.EduOccupation.currentOccupation",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.educationOccupation.EduOccupation.intendedOccupation",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.languageDetails.Languages.languages.nativeLang.nativeLang",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.languageDetails.Languages.languages.communicateLang.communicateLang",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.languageDetails.Languages.languages.freqLang",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.languageDetails.Languages.langTest.LangTestIndicator",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.languageDetails.Languages.langTest.LangTestIndicator.No",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.languageDetails.Languages.langTest.LangTestIndicator.Yes",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.depPrime.depID.RemoveButton",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.depPrime.q1.FamilyName",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.depPrime.q1.GivenName",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.depPrime.personalDetails.q2.AliasNameIndicator.AliasNameIndicator",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.depPrime.personalDetails.q2.AliasNameIndicator.AliasNameIndicator.No",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.depPrime.personalDetails.q2.AliasNameIndicator.AliasNameIndicator.Yes",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.depPrime.personalDetails.q2.AliasName.AliasFamilyName",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.depPrime.personalDetails.q2.AliasName.AliasGivenName",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.depPrime.personalDetails.q3-4-5-6.UCI",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.depPrime.personalDetails.q3-4-5-6.Sex.Sex",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.depPrime.personalDetails.q3-4-5-6.heightCM",
      "xfaDatasetPath": null,
      "fieldType": "number",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.depPrime.personalDetails.q3-4-5-6.heightFT",
      "xfaDatasetPath": null,
      "fieldType": "number",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.depPrime.personalDetails.q3-4-5-6.heightIN",
      "xfaDatasetPath": null,
      "fieldType": "number",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.depPrime.personalDetails.q3-4-5-6.eyeColor.eyeColor",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.depPrime.personalDetails.q7-8.DOB.DOBYYYY",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.depPrime.personalDetails.q7-8.DOB.DOBMM",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.depPrime.personalDetails.q7-8.DOB.DOBDD",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.depPrime.personalDetails.q7-8.PlaceBirthCity",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.depPrime.personalDetails.q7-8.PlaceBirthCountry",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.depPrime.personalDetails.q9.citizenship1",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.depPrime.personalDetails.q9.citizenship2",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.depPrime.personalDetails.q10.relationToapplicant.relationshipToapplicant",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.depPrime.personalDetails.q10.Other.Other",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.depPrime.personalDetails.q11and12.q12.accompanyPAIndicator",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.depPrime.personalDetails.q11and12.q12.accompanyPAIndicator.No",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.depPrime.personalDetails.q11and12.q12.accompanyPAIndicator.Yes",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.depPrime.personalDetails.q11and12.q12.reason",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.depPrime.personalDetails.q11and12.q11.TypeOfDepChildren",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.depPrime.personalDetails.q13.CurrentCOR.Row2.Country",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.depPrime.personalDetails.q13.CurrentCOR.Row2.Status",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.depPrime.personalDetails.q13.CurrentCOR.Row2.Other",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.depPrime.personalDetails.q13.CurrentCOR.Row2.FromDate",
      "xfaDatasetPath": null,
      "fieldType": "date",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.depPrime.personalDetails.q13.CurrentCOR.Row2.ToDate",
      "xfaDatasetPath": null,
      "fieldType": "date",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.depPrime.personalDetails.q12.lastEntryDate",
      "xfaDatasetPath": null,
      "fieldType": "date",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.depPrime.personalDetails.q12.PlaceOfEntry",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.depPrime.personalDetails.q14.PCRIndicator",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.depPrime.personalDetails.q14.PCRIndicator.No",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.depPrime.personalDetails.q14.PCRIndicator.Yes",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.depPrime.personalDetails.q14.Fragment1.PreviousCOR.Row2.Country",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.depPrime.personalDetails.q14.Fragment1.PreviousCOR.Row2.Status",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.depPrime.personalDetails.q14.Fragment1.PreviousCOR.Row2.Other",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.depPrime.personalDetails.q14.Fragment1.PreviousCOR.Row2.FromDate",
      "xfaDatasetPath": null,
      "fieldType": "date",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.depPrime.personalDetails.q14.Fragment1.PreviousCOR.Row2.ToDate",
      "xfaDatasetPath": null,
      "fieldType": "date",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.depPrime.personalDetails.q14.Fragment1.PreviousCOR.Row3.Country",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.depPrime.personalDetails.q14.Fragment1.PreviousCOR.Row3.Status",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.depPrime.personalDetails.q14.Fragment1.PreviousCOR.Row3.Other",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.depPrime.personalDetails.q14.Fragment1.PreviousCOR.Row3.FromDate",
      "xfaDatasetPath": null,
      "fieldType": "date",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.depPrime.personalDetails.q14.Fragment1.PreviousCOR.Row3.ToDate",
      "xfaDatasetPath": null,
      "fieldType": "date",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.depPrime.personalDetails.q17.MaritalStatus.MaritalStatus",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.depPrime.personalDetails.q17.MaritalStatus.DateOfMarriage",
      "xfaDatasetPath": null,
      "fieldType": "date",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.depPrime.personalDetails.q17.MaritalStatus.FamilyName",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.depPrime.personalDetails.q17.MaritalStatus.GivenName",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.depPrime.personalDetails.q18.PrevMarriedIndicator",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.depPrime.personalDetails.q18.PrevMarriedIndicator.No",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.depPrime.personalDetails.q18.PrevMarriedIndicator.Yes",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.depPrime.personalDetails.q18.PMFamilyName",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.depPrime.personalDetails.q18.GivenName.PMGivenName",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.depPrime.personalDetails.q18.TypeOfRelationship",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.depPrime.personalDetails.q18.FromDate",
      "xfaDatasetPath": null,
      "fieldType": "date",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.depPrime.personalDetails.q18.ToDate.ToDate",
      "xfaDatasetPath": null,
      "fieldType": "date",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.depPrime.Passport.passportValidInd",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.depPrime.Passport.passportValidInd.No",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.depPrime.Passport.passportValidInd.Yes",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.depPrime.Passport.PassportNum.PassportNum",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.depPrime.Passport.CountryofIssue.CountryofIssue",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.depPrime.Passport.IssueDate.IssueDate",
      "xfaDatasetPath": null,
      "fieldType": "date",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.depPrime.Passport.ExpiryDate",
      "xfaDatasetPath": null,
      "fieldType": "date",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.depPrime.Passport.TaiwanPIN",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.depPrime.Passport.TaiwanPIN.No",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.depPrime.Passport.TaiwanPIN.Yes",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.depPrime.Passport.IsraelPassportIndicator",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.depPrime.Passport.IsraelPassportIndicator.No",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.depPrime.Passport.IsraelPassportIndicator.Yes",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.depPrime.natID.q1.natIDIndicator",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.depPrime.natID.q1.natIDIndicator.No",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.depPrime.natID.q1.natIDIndicator.Yes",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.depPrime.natID.natIDdocs.DocNum.DocNum",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.depPrime.natID.natIDdocs.CountryofIssue.CountryofIssue",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.depPrime.natID.natIDdocs.IssueDate.IssueDate",
      "xfaDatasetPath": null,
      "fieldType": "date",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.depPrime.natID.natIDdocs.ExpiryDate",
      "xfaDatasetPath": null,
      "fieldType": "date",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.depPrime.educationOccupation.EducationOccupation.LevelEdu.LevelEdu",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.depPrime.educationOccupation.EducationOccupation.YearsOfedu",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.depPrime.educationOccupation.EducationOccupation.currentOccupation",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.depPrime.educationOccupation.EducationOccupation.intendedOccupation",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.depPrime.languageDetails.languages.nativeLang",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.depPrime.languageDetails.languages.communicationLang",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.depPrime.languageDetails.languages.freqLang",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.depPrime.languageDetails.langTest.LangTestIndicator",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.depPrime.languageDetails.langTest.LangTestIndicator.No",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.depPrime.languageDetails.langTest.LangTestIndicator.Yes",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.dependants[*].depID.RemoveButton",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.dependants[*].q1.FamilyName",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "repeat_group",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.dependants[*].q1.GivenName",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.dependants[*].personalDetails.q2.AliasNameIndicator.AliasNameIndicator",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "repeat_group",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.dependants[*].personalDetails.q2.AliasNameIndicator.AliasNameIndicator.No",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.dependants[*].personalDetails.q2.AliasNameIndicator.AliasNameIndicator.Yes",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.dependants[*].personalDetails.q2.AliasName.AliasFamilyName",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.dependants[*].personalDetails.q2.AliasName.AliasGivenName",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.dependants[*].personalDetails.q3-4-5-6.UCI",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.dependants[*].personalDetails.q3-4-5-6.Sex.Sex",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "repeat_group",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.dependants[*].personalDetails.q3-4-5-6.heightCM",
      "xfaDatasetPath": null,
      "fieldType": "number",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.dependants[*].personalDetails.q3-4-5-6.heightFT",
      "xfaDatasetPath": null,
      "fieldType": "number",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.dependants[*].personalDetails.q3-4-5-6.heightIN",
      "xfaDatasetPath": null,
      "fieldType": "number",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.dependants[*].personalDetails.q3-4-5-6.eyeColor.eyeColor",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.dependants[*].personalDetails.q7-8.DOB.DOBYYYY",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "repeat_group",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.dependants[*].personalDetails.q7-8.DOB.DOBMM",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "repeat_group",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.dependants[*].personalDetails.q7-8.DOB.DOBDD",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "repeat_group",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.dependants[*].personalDetails.q7-8.PlaceBirthCity",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "repeat_group",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.dependants[*].personalDetails.q7-8.PlaceBirthCountry",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "repeat_group",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.dependants[*].personalDetails.q9.citizenship1",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "repeat_group",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.dependants[*].personalDetails.q9.citizenship2",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.dependants[*].personalDetails.q10.relationToapplicant.relationshipToapplicant",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "repeat_group",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.dependants[*].personalDetails.q10.Other.Other",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.dependants[*].personalDetails.q11and12.q12.accompanyPAIndicator",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "repeat_group",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.dependants[*].personalDetails.q11and12.q12.accompanyPAIndicator.No",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.dependants[*].personalDetails.q11and12.q12.accompanyPAIndicator.Yes",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.dependants[*].personalDetails.q11and12.q12.reason",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.dependants[*].personalDetails.q11and12.q11.TypeOfDepChildren",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.dependants[*].personalDetails.q13.CurrentCOR.Row2.Country",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "repeat_group",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.dependants[*].personalDetails.q13.CurrentCOR.Row2.Status",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "repeat_group",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.dependants[*].personalDetails.q13.CurrentCOR.Row2.Other",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.dependants[*].personalDetails.q13.CurrentCOR.Row2.FromDate",
      "xfaDatasetPath": null,
      "fieldType": "date",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.dependants[*].personalDetails.q13.CurrentCOR.Row2.ToDate",
      "xfaDatasetPath": null,
      "fieldType": "date",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.dependants[*].personalDetails.q12.lastEntryDate",
      "xfaDatasetPath": null,
      "fieldType": "date",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.dependants[*].personalDetails.q12.PlaceOfEntry",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.dependants[*].personalDetails.q14.PCRIndicator",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "repeat_group",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.dependants[*].personalDetails.q14.PCRIndicator.No",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.dependants[*].personalDetails.q14.PCRIndicator.Yes",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.dependants[*].personalDetails.q14.Fragment1.PreviousCOR.Row2.Country",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.dependants[*].personalDetails.q14.Fragment1.PreviousCOR.Row2.Status",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.dependants[*].personalDetails.q14.Fragment1.PreviousCOR.Row2.Other",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.dependants[*].personalDetails.q14.Fragment1.PreviousCOR.Row2.FromDate",
      "xfaDatasetPath": null,
      "fieldType": "date",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.dependants[*].personalDetails.q14.Fragment1.PreviousCOR.Row2.ToDate",
      "xfaDatasetPath": null,
      "fieldType": "date",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.dependants[*].personalDetails.q14.Fragment1.PreviousCOR.Row3.Country",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.dependants[*].personalDetails.q14.Fragment1.PreviousCOR.Row3.Status",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.dependants[*].personalDetails.q14.Fragment1.PreviousCOR.Row3.Other",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.dependants[*].personalDetails.q14.Fragment1.PreviousCOR.Row3.FromDate",
      "xfaDatasetPath": null,
      "fieldType": "date",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.dependants[*].personalDetails.q14.Fragment1.PreviousCOR.Row3.ToDate",
      "xfaDatasetPath": null,
      "fieldType": "date",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.dependants[*].personalDetails.q17.MaritalStatus.MaritalStatus",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "repeat_group",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.dependants[*].personalDetails.q17.MaritalStatus.DateOfMarriage",
      "xfaDatasetPath": null,
      "fieldType": "date",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.dependants[*].personalDetails.q17.MaritalStatus.FamilyName",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.dependants[*].personalDetails.q17.MaritalStatus.GivenName",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.dependants[*].personalDetails.q18.PrevMarriedIndicator",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "repeat_group",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.dependants[*].personalDetails.q18.PrevMarriedIndicator.No",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.dependants[*].personalDetails.q18.PrevMarriedIndicator.Yes",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.dependants[*].personalDetails.q18.PMFamilyName",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.dependants[*].personalDetails.q18.GivenName.PMGivenName",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.dependants[*].personalDetails.q18.TypeOfRelationship",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.dependants[*].personalDetails.q18.FromDate",
      "xfaDatasetPath": null,
      "fieldType": "date",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.dependants[*].personalDetails.q18.ToDate.ToDate",
      "xfaDatasetPath": null,
      "fieldType": "date",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.dependants[*].Passport.passportValidInd",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "repeat_group",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.dependants[*].Passport.passportValidInd.No",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.dependants[*].Passport.passportValidInd.Yes",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.dependants[*].Passport.PassportNum.PassportNum",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.dependants[*].Passport.CountryofIssue.CountryofIssue",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.dependants[*].Passport.IssueDate.IssueDate",
      "xfaDatasetPath": null,
      "fieldType": "date",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.dependants[*].Passport.ExpiryDate",
      "xfaDatasetPath": null,
      "fieldType": "date",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.dependants[*].Passport.TaiwanPIN",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "repeat_group",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.dependants[*].Passport.TaiwanPIN.No",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.dependants[*].Passport.TaiwanPIN.Yes",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.dependants[*].Passport.IsraelPassportIndicator",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "repeat_group",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.dependants[*].Passport.IsraelPassportIndicator.No",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.dependants[*].Passport.IsraelPassportIndicator.Yes",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.dependants[*].natID.q1.natIDIndicator",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "repeat_group",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.dependants[*].natID.q1.natIDIndicator.No",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.dependants[*].natID.q1.natIDIndicator.Yes",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.dependants[*].natID.natIDdocs.DocNum.DocNum",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.dependants[*].natID.natIDdocs.CountryofIssue.CountryofIssue",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.dependants[*].natID.natIDdocs.IssueDate.IssueDate",
      "xfaDatasetPath": null,
      "fieldType": "date",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.dependants[*].natID.natIDdocs.ExpiryDate",
      "xfaDatasetPath": null,
      "fieldType": "date",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.dependants[*].educationOccupation.EducationOccupation.LevelEdu.LevelEdu",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "repeat_group",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.dependants[*].educationOccupation.EducationOccupation.YearsOfedu",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "repeat_group",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.dependants[*].educationOccupation.EducationOccupation.currentOccupation",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "repeat_group",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.dependants[*].educationOccupation.EducationOccupation.intendedOccupation",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "repeat_group",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.dependants[*].languageDetails.languages.nativeLang",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "repeat_group",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.dependants[*].languageDetails.languages.communicationLang",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "repeat_group",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.dependants[*].languageDetails.languages.freqLang",
      "xfaDatasetPath": null,
      "fieldType": "select",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.dependants[*].languageDetails.langTest.LangTestIndicator",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "repeat_group",
      "isRequired": true,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.dependants[*].languageDetails.langTest.LangTestIndicator.No",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.dependants[*].languageDetails.langTest.LangTestIndicator.Yes",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "repeat_group",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.depHeader.AddButton",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.ButtonsFooter.ValidateButtonBottom",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.ButtonsFooter.ReaderInfo",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.BC1.DateLastValidated",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.BC1.PaperFormsBarcode1",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.BC1.PaperFormsBarcode2",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.BC1.PaperFormsBarcode3",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.BC1.PaperFormsBarcode4",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.BC1.PaperFormsBarcode5",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.BC1.PaperFormsBarcode6",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.BC1.PaperFormsBarcode7",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.BC1.PaperFormsBarcode8",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.BC2.PaperFormsBarcode9",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.BC2.PaperFormsBarcode10",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.declaration.Consent1.FutureContact",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.declaration.Consent1.FutureContact.No",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.declaration.Consent1.FutureContact.Yes",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.declaration.Consent1.consentIndicator",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.declaration.Consent1.consentIndicator.No",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.declaration.Consent1.consentIndicator.Yes",
      "xfaDatasetPath": null,
      "fieldType": "checkbox",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.declaration.Consent1.TextField2",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.declaration.Consent1.C1CertificateIssueDate",
      "xfaDatasetPath": null,
      "fieldType": "date",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.declaration.Consent1.ButtonsFooter.ValidateButtonBottom",
      "xfaDatasetPath": "none",
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.Page1.declaration.Consent1.ButtonsFooter.ReaderInfo",
      "xfaDatasetPath": null,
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
      "xfaPathTemplate": "form1.barcodeValues.TextField1[5]",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.barcodeValues.TextField1[6]",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.barcodeValues.TextField1[7]",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.barcodeValues.TextField1[8]",
      "xfaDatasetPath": null,
      "fieldType": "text",
      "repeatMode": "single",
      "isRequired": false,
      "irccValidationJson": {},
      "verificationStatus": "unverified"
    },
    {
      "xfaPathTemplate": "form1.barcodeValues.TextField1[9]",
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
    "officialFormCode": "IMM 0008",
    "requirementCount": 49,
    "extractedXfaPathCount": 389
  }
};
