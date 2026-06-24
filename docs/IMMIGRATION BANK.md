# Maple Pathway - Canonical Question Bank

**Coverage:** 27 live immigration catalog entries used by Canadian immigration consultants
**Question count:** 172 unique canonical questions (markdown bank plus current-IRCC supplemental coverage)
**Schema namespace:** `client.*`, `spouse.*`, `child.*`, `sponsor.*`, `employer.*`

---

## How this is organized

Every question has six attributes:

- **id** - stable schema identifier in dot-notation (`client.full_name`, `spouse.dob`)
- **prompt** - the plain-English question shown to the client
- **help** - explanatory text shown below the prompt
- **type** - input type (text, longtext, date, select, multi_select, repeating, file, boolean, number)
- **validation** - the constraints IRCC enforces on this field
- **forms** - which of the 27 tracked catalog entries consume this answer

Questions are grouped by domain (identity, family, history, etc.). Within each group, the most-reused fields come first.

---

## The 27 IRCC catalog entries covered

**Express Entry / FSW / CEC stream (8 forms)**
- IMM 0008 - Generic Application Form for Canada
- IMM 0008 DEP - Additional Dependants / Declaration Form
- IMM 5669 - Schedule A: Background / Declaration
- IMM 5645 - Family Information
- IMM 5406 - Additional Family Information
- IMM 5562 - Supplementary Information: Travels
- Schedule 4 (FSW) - Legacy bank alias for Schedule 4 (normalize to IMM 0008 SCH4)
- IMM 5476 - Use of Representative

**Spousal sponsorship (4 forms)**
- IMM 1344 - Application to Sponsor, Sponsorship Agreement and Undertaking
- IMM 5532 - Relationship Information and Sponsorship Evaluation
- IMM 5409 - Statutory Declaration of Common-Law Union
- IMM 5533 - Document Checklist: Spouse (Including Dependent Children)

**Study permits (4 forms)**
- IMM 1294 - Application for a Study Permit Made Outside of Canada
- IMM 5709 - Application to Change Conditions, Extend my Stay or Remain in Canada as a Student
- IMM 5645 - Family Information (also used here)
- IMM 5257 SCH1 - Schedule 1: Application for Temporary Residence

**Work permits (5 forms)**
- IMM 1295 - Application for a Work Permit Made Outside of Canada
- IMM 5710 - Application to Change Conditions, Extend my Stay or Remain in Canada as a Worker
- IMM 5707 - Family Information (TRV applicants)
- Schedule 8 - Legacy LMIA-exempt work permit alias (normalize to IMM 1295 / employer portal context)
- IMM 5802 - Offer of Employment to a Foreign National

**Visitor visa / TRV (3 forms)**
- IMM 5257 - Application for Visitor Visa
- IMM 5257 SCH1 - Schedule 1: Application for Temporary Residence
- IMM 5707 - Family Information

**PR Card / Citizenship / Other (6 forms)**
- IMM 5444 - Application for a Permanent Resident Card or Permanent Resident Travel Document
- IMM 5455 - Legacy PR-card identity/photo alias (normalize to IMM 5444 workflow)
- CIT 0002 - Application for Canadian Citizenship - Adults
- CIT 0003 - Application for Canadian Citizenship - Minors
- IMM 5712 - Legacy restoration alias (normalize to the current status-specific restoration forms)
- IMM 5710 RES - Legacy restoration-as-worker alias (normalize to IMM 5710)

---

## DOMAIN 1 - Personal identity (15 questions)

These appear on every form. The first 8 are universal - every IRCC form needs them.

### 1.1 - `client.family_name`
- **Prompt:** What is your family name (last name) as shown on your passport?
- **Help:** Match the spelling exactly as it appears in the machine-readable zone of your passport, including any hyphens or accents. Do not abbreviate. If your passport shows only one name, enter it here and leave given names blank.
- **Type:** text
- **Validation:** required, max 50 chars, Latin script with accents allowed
- **Forms:** All 27

### 1.2 - `client.given_names`
- **Prompt:** What are your given (first and middle) names as shown on your passport?
- **Help:** Include all given names exactly as on your passport. If your passport shows only one name, leave this field blank - do not enter "FNU" or "NMN" unless the passport itself uses those.
- **Type:** text
- **Validation:** optional, max 50 chars
- **Forms:** All 27

### 1.3 - `client.uci`
- **Prompt:** What is your IRCC Unique Client Identifier (UCI), if you have one?
- **Help:** Eight to ten digits, sometimes formatted as XXXX-XXXX. You will have a UCI if you have ever applied for any Canadian visa, permit, or PR. Leave blank if this is your first IRCC application.
- **Type:** text
- **Validation:** optional, regex `^\d{4}-?\d{4,6}$`
- **Forms:** IMM 0008, IMM 5669, IMM 5645, IMM 1294, IMM 5257, IMM 5709, IMM 5710, IMM 5712, IMM 5444, IMM 1344 (10)

### 1.4 - `client.dob`
- **Prompt:** What is your date of birth?
- **Help:** Enter as YYYY-MM-DD. If only the year is known, use asterisks for unknown month/day (e.g., 1991-**-**). For dates from non-Gregorian calendars (Hijri, Bikram Sambat), convert to Gregorian using the original document.
- **Type:** date
- **Validation:** required, must be in past, ISO 8601
- **Forms:** All 27

### 1.5 - `client.sex`
- **Prompt:** What is the sex marker on your current passport or ID?
- **Help:** Choose Male, Female, or Another gender. If your gender identity differs from your passport, you may need form IRM 0002 - flag this with your consultant.
- **Type:** select
- **Options:** Male, Female, Another gender
- **Validation:** required
- **Forms:** All 27

### 1.6 - `client.country_of_birth`
- **Prompt:** In which country were you born?
- **Help:** Use the country's name as it currently exists. If you were born in a country that no longer exists (e.g., USSR, Yugoslavia), use the current country name and add a note in the address-history section.
- **Type:** select (ISO 3166 country list)
- **Validation:** required
- **Forms:** All 27

### 1.7 - `client.city_of_birth`
- **Prompt:** In which city or town were you born?
- **Help:** Use the city name as shown on your birth certificate or passport. Use English Latin transliteration if the original is in another script.
- **Type:** text
- **Validation:** required, max 50 chars
- **Forms:** All 27 except IMM 5476, IMM 5409

### 1.8 - `client.country_of_citizenship`
- **Prompt:** What is your country of citizenship?
- **Help:** If you hold dual or multiple citizenships, list all in the next question. Stateless applicants should select "Stateless" and provide explanation under address history.
- **Type:** select (ISO 3166 country list)
- **Validation:** required
- **Forms:** All 27

### 1.9 - `client.additional_citizenships`
- **Prompt:** Do you hold citizenship of any other country?
- **Help:** Required disclosure. List every additional citizenship even if the passport is expired or unused. Failure to declare can be considered misrepresentation.
- **Type:** repeating { country: select, passport_held: boolean }
- **Validation:** optional
- **Forms:** IMM 0008, IMM 5669, IMM 1294, IMM 5257, IMM 5710, CIT 0002 (6)

### 1.10 - `client.native_language`
- **Prompt:** What is your native language?
- **Help:** Your first or strongest language. This is separate from the language you'll be tested in for Express Entry.
- **Type:** text (with autocomplete)
- **Validation:** required
- **Forms:** IMM 0008, IMM 5669, IMM 1294, IMM 5257 (4)

### 1.11 - `client.preferred_correspondence_language`
- **Prompt:** Which language do you want IRCC to use when communicating with you?
- **Help:** English or French only. Pick the language you can read most fluently - IRCC procedural fairness letters can be technical.
- **Type:** select [English, French]
- **Validation:** required
- **Forms:** IMM 0008, IMM 1294, IMM 5257, IMM 1344, CIT 0002 (5)

### 1.12 - `client.eye_colour`
- **Prompt:** What colour are your eyes?
- **Help:** Black, Blue, Brown, Green, Grey, Hazel, Other. Used for biometric records.
- **Type:** select
- **Validation:** required
- **Forms:** IMM 0008, IMM 1294, IMM 5257 (3)

### 1.13 - `client.height_cm`
- **Prompt:** What is your height in centimetres?
- **Help:** Round to the nearest centimetre. To convert from feet/inches, multiply inches by 2.54.
- **Type:** number
- **Validation:** required, range 50-250
- **Forms:** IMM 0008, IMM 1294, IMM 5257 (3)

### 1.14 - `client.previous_names`
- **Prompt:** Have you ever used any other name? (e.g., maiden name, alias, nickname used officially)
- **Help:** List every name you've ever been known by, including before marriage, religious names, or names on previous passports. IRCC cross-checks against historical records.
- **Type:** repeating { full_name: text, type: select [maiden, alias, religious, other], used_from: date, used_to: date }
- **Validation:** optional
- **Forms:** IMM 0008, IMM 5669, IMM 1294, IMM 5257, IMM 1344, CIT 0002 (6)

### 1.15 - `client.gender_identity_differs`
- **Prompt:** Does your gender identity differ from the sex marker on your passport?
- **Help:** If yes, you may need to complete IRM 0002 (Request for Change of Sex or Gender Identifier). This does not affect application eligibility - IRCC accommodates this routinely.
- **Type:** boolean
- **Validation:** required
- **Forms:** IMM 0008, IMM 1294, IMM 5257 (3)

---

## DOMAIN 2 - Identity documents (8 questions)

### 2.1 - `client.passport_number`
- **Prompt:** What is your current passport number?
- **Help:** Enter exactly as printed, including any letters and leading zeros. No spaces.
- **Type:** text
- **Validation:** required, alphanumeric, max 20 chars
- **Forms:** IMM 0008, IMM 5669, IMM 1294, IMM 1295, IMM 5257, IMM 5710, IMM 5709, IMM 5444, IMM 1344, IMM 5476, IMM 5406 (11)

### 2.2 - `client.passport_country_of_issue`
- **Prompt:** Which country issued your current passport?
- **Help:** Should match your country of citizenship. If different (e.g., refugee travel document), flag with consultant.
- **Type:** select (ISO 3166)
- **Validation:** required
- **Forms:** Same as 2.1

### 2.3 - `client.passport_issue_date`
- **Prompt:** When was your current passport issued?
- **Help:** Enter as YYYY-MM-DD. Found near the photo page.
- **Type:** date
- **Validation:** required, in the past
- **Forms:** Same as 2.1

### 2.4 - `client.passport_expiry_date`
- **Prompt:** When does your current passport expire?
- **Help:** Must be valid for the entire period of intended stay in Canada. If less than 6 months remaining, renew before applying.
- **Type:** date
- **Validation:** required, in the future
- **Forms:** Same as 2.1

### 2.5 - `client.passport_taiwan_personal_id`
- **Prompt:** (Taiwan passports only) What is your Personal Identification Number?
- **Help:** Required only if you hold a Taiwanese passport. The 10-character ID printed on your passport.
- **Type:** text
- **Validation:** conditional on country_of_issue = Taiwan
- **Forms:** IMM 0008, IMM 5257, IMM 1294 (3)

### 2.6 - `client.passport_israel_diplomatic`
- **Prompt:** (Israeli passports) Is your passport a diplomatic, official, or service passport?
- **Help:** Affects visa requirements. Standard tourist passports answer "No."
- **Type:** boolean
- **Validation:** conditional on country_of_issue = Israel
- **Forms:** IMM 5257 (1)

### 2.7 - `client.us_pr_status`
- **Prompt:** Are you a lawful Permanent Resident of the United States with a valid alien registration card (Green Card)?
- **Help:** US Green Card holders may be exempt from certain visa requirements when transiting Canada.
- **Type:** boolean
- **Validation:** required
- **Forms:** IMM 1294, IMM 5257, IMM 1295 (3)

### 2.8 - `client.us_green_card_number`
- **Prompt:** What is your US Green Card number and expiry date?
- **Help:** Required if you answered yes to the previous question. The number is on the back of the card.
- **Type:** text + date
- **Validation:** conditional on us_pr_status = true
- **Forms:** Same as 2.7

---

## DOMAIN 3 - Contact and address (10 questions)

### 3.1 - `client.current_address`
- **Prompt:** What is your current residential address?
- **Help:** Where you actually live, not a P.O. Box. Used for correspondence unless you specify a different mailing address.
- **Type:** structured { unit, street_number, street_name, city, province_state, postal_code, country }
- **Validation:** required
- **Forms:** All 27

### 3.2 - `client.mailing_address_same`
- **Prompt:** Is your mailing address the same as your residential address?
- **Help:** If different (e.g., you use a P.O. Box or your consultant's office), say no and provide the alternate address.
- **Type:** boolean
- **Validation:** required
- **Forms:** IMM 0008, IMM 1294, IMM 1295, IMM 5257, IMM 1344 (5)

### 3.3 - `client.mailing_address`
- **Prompt:** What is your mailing address?
- **Help:** P.O. Box accepted here. All IRCC correspondence goes here unless email is provided.
- **Type:** structured (same as 3.1)
- **Validation:** conditional on mailing_address_same = false
- **Forms:** Same as 3.2

### 3.4 - `client.email`
- **Prompt:** What is your email address?
- **Help:** Use a personal email you check daily. IRCC sends time-sensitive requests to this address with deadlines as short as 7 days.
- **Type:** email
- **Validation:** required, must be valid email
- **Forms:** All 27

### 3.5 - `client.phone_primary`
- **Prompt:** What is your primary phone number?
- **Help:** Include country code. Use the number where you can be reached during business hours.
- **Type:** phone (with country code)
- **Validation:** required, E.164 format
- **Forms:** All 27

### 3.6 - `client.phone_alternate`
- **Prompt:** Do you have an alternate phone number?
- **Help:** Optional. Useful if your primary number is a work line that may change.
- **Type:** phone
- **Validation:** optional
- **Forms:** IMM 0008, IMM 1294, IMM 5257 (3)

### 3.7 - `client.address_history_10y`
- **Prompt:** List every address you have lived at in the past 10 years.
- **Help:** **No gaps allowed.** Include short stays of 1+ months. If you moved between provinces/countries, list every move. Don't list cities only - full street addresses are required by IMM 5669.
- **Type:** repeating { from_date, to_date, full_address (structured), reason: select [primary residence, study, work, family, other] }
- **Validation:** required, must cover continuous 10-year period
- **Forms:** IMM 5669 (1)

### 3.8 - `client.address_history_5y`
- **Prompt:** List every country or territory you have lived in for more than 6 months in the past 5 years.
- **Help:** Country-level only, not full address. Include immigration status you held in each.
- **Type:** repeating { country, from_date, to_date, immigration_status: text }
- **Validation:** required if address_history_10y not collected
- **Forms:** IMM 1294, IMM 5257, IMM 1295 (3)

### 3.9 - `client.intended_address_in_canada`
- **Prompt:** Where do you plan to stay or live in Canada?
- **Help:** Best guess if exact address unknown. School address for students, employer address for workers, family address for visitors.
- **Type:** structured (same as 3.1) with optional flag
- **Validation:** required for all temporary resident applications
- **Forms:** IMM 0008, IMM 1294, IMM 1295, IMM 5257 (4)

### 3.10 - `client.intended_destination_province`
- **Prompt:** Which Canadian province or territory do you intend to settle in?
- **Help:** For PR applications, this affects which provincial settlement services you'll be referred to. You can move later, but be honest about current intent.
- **Type:** select (Canadian provinces/territories)
- **Validation:** required for PR applications
- **Forms:** IMM 0008, Schedule 4 (2)

---

## DOMAIN 4 - Marital status and family (12 questions)

### 4.1 - `client.marital_status`
- **Prompt:** What is your current marital status?
- **Help:** Single, Married, Common-Law (lived together 12+ continuous months), Separated, Divorced, Widowed, or Annulled. Common-law has specific 12-month cohabitation requirement.
- **Type:** select [Single, Married, Common-Law, Separated, Divorced, Widowed, Annulled, Legally Separated]
- **Validation:** required
- **Forms:** All 27

### 4.2 - `client.marriage_date`
- **Prompt:** When did you marry your current spouse?
- **Help:** Date of legal marriage as shown on marriage certificate. For common-law: date you began cohabiting continuously.
- **Type:** date
- **Validation:** conditional on marital_status in [Married, Common-Law, Separated]
- **Forms:** IMM 0008, IMM 5669, IMM 1344, IMM 5532, IMM 5409 (5)

### 4.3 - `client.marriage_place`
- **Prompt:** Where were you married?
- **Help:** City and country of legal marriage. For common-law: where cohabitation began.
- **Type:** text
- **Validation:** conditional on marital_status in [Married, Common-Law]
- **Forms:** IMM 1344, IMM 5532 (2)

### 4.4 - `client.previously_married`
- **Prompt:** Have you ever been married or in a common-law relationship before this one?
- **Help:** Yes if you've ever been married or common-law, even if it ended decades ago. Lists previous spouses on next form.
- **Type:** boolean
- **Validation:** required
- **Forms:** IMM 0008, IMM 5669, IMM 1344, IMM 5532 (4)

### 4.5 - `client.previous_spouses`
- **Prompt:** List your previous spouses or common-law partners.
- **Help:** For each: full name, DOB, dates of relationship, how it ended. Required by IRCC even if relationships were brief.
- **Type:** repeating { full_name, dob, type: select [married, common-law], from_date, to_date, end_reason: select [divorced, annulled, widowed, separated] }
- **Validation:** conditional on previously_married = true
- **Forms:** IMM 5669, IMM 1344, IMM 5532 (3)

### 4.6 - `client.children_count`
- **Prompt:** How many children do you have, including from previous relationships?
- **Help:** Include adopted children, biological children, and stepchildren you have legal responsibility for. Include adult children - IRCC asks about all dependants.
- **Type:** number
- **Validation:** required, integer 0-30
- **Forms:** IMM 0008, IMM 5645, IMM 5406, IMM 1294, IMM 5257 (5)

### 4.7 - `client.children`
- **Prompt:** List all your children - biological, adopted, and step.
- **Help:** **Critical:** Even non-accompanying children must be declared. Failure to declare a child bars you from sponsoring them later, possibly forever. Include children given up for adoption.
- **Type:** repeating { family_name, given_names, dob, country_of_birth, sex, relationship: select [biological, adopted, step], accompanying: boolean, current_address: structured, marital_status: select, current_occupation: text }
- **Validation:** required if children_count > 0
- **Forms:** IMM 0008, IMM 5645, IMM 5406 (3)

### 4.8 - `client.has_dependants_over_5`
- **Prompt:** Do you have more than 5 dependants?
- **Help:** Triggers the IMM 0008 DEP supplementary form for dependants 6+.
- **Type:** boolean
- **Validation:** required
- **Forms:** IMM 0008 DEP (1)

### 4.9 - `client.parents`
- **Prompt:** List your parents (biological, adoptive, or step-parents who raised you).
- **Help:** Required even if parents are deceased. If unknown (e.g., orphan), enter "unknown" and explain in additional info.
- **Type:** repeating { relationship: select [mother, father, step, adoptive], family_name, given_names, dob, country_of_birth, current_country, deceased: boolean, deceased_date: date, current_occupation: text }
- **Validation:** required, exactly 2 entries unless documented otherwise
- **Forms:** IMM 5669, IMM 5645, IMM 5406, IMM 5707 (4)

### 4.10 - `client.siblings`
- **Prompt:** List all your siblings (full, half, step, adoptive).
- **Help:** Required by IMM 5406 and IMM 5645. Include deceased siblings. Half-siblings and step-siblings count.
- **Type:** repeating { full_name, dob, country_of_birth, current_country, marital_status, current_occupation, deceased: boolean }
- **Validation:** required
- **Forms:** IMM 5645, IMM 5406, IMM 5707 (3)

### 4.11 - `client.family_in_canada`
- **Prompt:** Do you have any family members currently in Canada?
- **Help:** Includes Canadian citizens, PRs, work permit holders, study permit holders, refugee claimants - anyone in Canada legally or otherwise.
- **Type:** repeating { full_name, relationship: select, status_in_canada: select, address_in_canada }
- **Validation:** required
- **Forms:** IMM 1294, IMM 5257, IMM 1295 (3)

### 4.12 - `client.family_member_refused_canada`
- **Prompt:** Have any of your immediate family members ever been refused entry to or removed from Canada?
- **Help:** Disclosure required. Refusals affect your application even if they happened to a family member, not you.
- **Type:** boolean + longtext explanation
- **Validation:** required
- **Forms:** IMM 5669, IMM 1294, IMM 5257 (3)

---

## DOMAIN 5 - Spouse / Partner details (10 questions)

These fields apply when `client.marital_status in [Married, Common-Law]` and the spouse is being declared.

### 5.1 - `spouse.family_name`, `spouse.given_names`, `spouse.dob`, `spouse.country_of_birth`, `spouse.country_of_citizenship`
- Mirror of `client.*` versions for the spouse. Same validation, same forms.
- **Forms:** IMM 0008, IMM 5645, IMM 5406, IMM 1344, IMM 5532, IMM 5409 (6)

### 5.6 - `spouse.accompanying`
- **Prompt:** Will your spouse accompany you to Canada?
- **Help:** **Important:** Even if non-accompanying, your spouse must be declared and may need medical examination. Non-accompanying spouses can be sponsored later but only if properly declared now.
- **Type:** select [Yes - accompanying, No - non-accompanying, Already in Canada]
- **Validation:** required
- **Forms:** IMM 0008, IMM 5645, IMM 5406, Schedule 4 (4)

### 5.7 - `spouse.passport_details`
- Compound: passport_number, country_of_issue, issue_date, expiry_date.
- **Forms:** IMM 0008, IMM 5406, IMM 1344, IMM 5532 (4)

### 5.8 - `spouse.current_occupation`
- **Prompt:** What is your spouse's current occupation?
- **Help:** Even if unemployed, list "Unemployed" with most recent position. For homemakers, "Homemaker" is acceptable.
- **Type:** text
- **Validation:** required
- **Forms:** IMM 0008, IMM 5406, IMM 1344 (3)

### 5.9 - `spouse.current_address`
- **Prompt:** What is your spouse's current address?
- **Help:** Required even if same as yours. If you live together, repeat the address.
- **Type:** structured
- **Validation:** required
- **Forms:** IMM 0008, IMM 5406, IMM 1344, IMM 5532 (4)

### 5.10 - `spouse.parents`, `spouse.siblings`
- Mirror of client versions but for spouse. Required for IMM 5406 specifically.
- **Forms:** IMM 5406 (1)

---

## DOMAIN 6 - Education and credentials (8 questions)

### 6.1 - `client.highest_education_level`
- **Prompt:** What is the highest level of education you have completed?
- **Help:** Use IRCC's categories: None or less than secondary, Secondary diploma, One-year post-secondary, Two-year post-secondary, Three+ year post-secondary, Bachelor's, Two or more diplomas/degrees, Master's, Doctorate.
- **Type:** select (IRCC education categories)
- **Validation:** required
- **Forms:** IMM 0008, Schedule 4, IMM 1294, IMM 5709, CIT 0002 (5)

### 6.2 - `client.education_history`
- **Prompt:** List all your post-secondary education.
- **Help:** Include trade certifications. Required for ECA verification on Express Entry. Include incomplete degrees.
- **Type:** repeating { institution_name, country, city, field_of_study, credential_type, start_date, completion_date, completed: boolean }
- **Validation:** required if highest_education_level >= Secondary
- **Forms:** IMM 5669, Schedule 4, IMM 1294 (3)

### 6.3 - `client.eca_required`
- **Prompt:** Is an Educational Credential Assessment (ECA) required for your application?
- **Help:** Required for FSW and most PNP streams if your education was outside Canada. Not required for CEC.
- **Type:** boolean
- **Validation:** required for Express Entry
- **Forms:** Schedule 4 (1)

### 6.4 - `client.eca_provider`
- **Prompt:** Which organization issued your ECA report?
- **Help:** WES, ICAS, IQAS, ICES, CES, MCC (medical), PEBC (pharmacy), NDEB (dental). Each has different processing times.
- **Type:** select [WES, ICAS, IQAS, ICES, CES, MCC, PEBC, NDEB, Other]
- **Validation:** conditional on eca_required = true
- **Forms:** Schedule 4 (1)

### 6.5 - `client.eca_report_number`
- **Prompt:** What is your ECA reference number?
- **Help:** WES uses a 7-digit number, others vary. From the ECA report itself, not the receipt.
- **Type:** text
- **Validation:** conditional on eca_required = true
- **Forms:** Schedule 4 (1)

### 6.6 - `client.eca_credential_equivalence`
- **Prompt:** What Canadian credential equivalence did your ECA assign?
- **Help:** Example: "Canadian Bachelor's degree (four years)" or "Canadian Master's degree." Word-for-word from the ECA report.
- **Type:** text
- **Validation:** conditional on eca_required = true
- **Forms:** Schedule 4 (1)

### 6.7 - `client.intended_program_of_study`
- **Prompt:** What program will you study in Canada?
- **Help:** Match the LOA exactly. Include institution name, program name, level (certificate/diploma/degree/postgrad).
- **Type:** structured { institution, program_name, level, duration_months, start_date, tuition_total }
- **Validation:** required for study permit
- **Forms:** IMM 1294, IMM 5709 (2)

### 6.8 - `client.dli_number`
- **Prompt:** What is the Designated Learning Institution (DLI) number on your Letter of Acceptance?
- **Help:** Format: O-XXXXXXXXXX (alphanumeric, 11 chars after the O-). Found on the LOA. Mandatory for study permits since 2014.
- **Type:** text
- **Validation:** regex `^O-?\d{10,12}$`
- **Forms:** IMM 1294, IMM 5709 (2)

---

## DOMAIN 7 - Language proficiency (6 questions)

### 7.1 - `client.language_test_taken`
- **Prompt:** Which official language test have you taken?
- **Help:** IELTS General (not Academic - Academic doesn't qualify for PR), CELPIP General, TEF Canada, TCF Canada. PTE Core also accepted as of 2024.
- **Type:** select [IELTS General, CELPIP General, TEF Canada, TCF Canada, PTE Core, None]
- **Validation:** required for Express Entry, FSW, CEC
- **Forms:** Schedule 4 (1)

### 7.2 - `client.language_test_date`
- **Prompt:** When did you take your language test?
- **Help:** Test results are valid for 2 years from the test date for Express Entry purposes.
- **Type:** date
- **Validation:** within last 2 years
- **Forms:** Schedule 4 (1)

### 7.3 - `client.language_test_report_number`
- **Prompt:** What is your test report number / verification code?
- **Help:** IELTS: TRF number. CELPIP: PIN from the result letter. TEF: report number. IRCC verifies online.
- **Type:** text
- **Validation:** required if language_test_taken
- **Forms:** Schedule 4 (1)

### 7.4 - `client.language_scores`
- **Prompt:** What were your scores?
- **Help:** Need all four bands: Listening, Reading, Writing, Speaking. CLB equivalents are auto-computed.
- **Type:** structured { listening: number, reading: number, writing: number, speaking: number }
- **Validation:** required, scores in valid range for chosen test
- **Forms:** Schedule 4 (1)

### 7.5 - `client.second_language_test`
- **Prompt:** Have you taken a second official language test?
- **Help:** Optional. Adds CRS points if you score CLB 5+ in your second language while having CLB 7+ in your first.
- **Type:** boolean
- **Validation:** optional
- **Forms:** Schedule 4 (1)

### 7.6 - `client.french_proficiency_self`
- **Prompt:** What is your French proficiency level (self-assessed)?
- **Help:** Used for Francophone Mobility Program eligibility check. Triggers French language testing requirement if Strong+.
- **Type:** select [None, Basic, Intermediate, Strong, Native]
- **Validation:** optional
- **Forms:** Schedule 4 (1)

---

## DOMAIN 8 - Employment history (10 questions)

### 8.1 - `client.current_occupation`
- **Prompt:** What is your current occupation?
- **Help:** Job title in plain English. Don't translate company-specific titles ("Senior Software Engineer III" -> just "Software Engineer").
- **Type:** text
- **Validation:** required
- **Forms:** IMM 0008, IMM 1294, IMM 5257, IMM 1295, IMM 5669, IMM 5406 (6)

### 8.2 - `client.intended_occupation_canada`
- **Prompt:** What occupation will you pursue in Canada?
- **Help:** For PR: the NOC code you're claiming experience under. For work permits: matches the LMIA or job offer.
- **Type:** text + NOC code
- **Validation:** required for PR and work permits
- **Forms:** IMM 0008, IMM 1295, Schedule 4 (3)

### 8.3 - `client.noc_code`
- **Prompt:** What NOC code applies to the work experience you're claiming?
- **Help:** Use NOC 2021 (5-digit codes). Must be TEER 0, 1, 2, or 3 for FSW. We can help identify if uncertain.
- **Type:** text
- **Validation:** regex `^\d{5}$`, must exist in NOC 2021
- **Forms:** Schedule 4 (1)

### 8.4 - `client.years_skilled_work`
- **Prompt:** How many years of full-time skilled work experience do you have in this NOC?
- **Help:** Minimum 1 year continuous required for FSW. 1,560 hours total (30 hrs/week x 52 weeks). Part-time can combine.
- **Type:** number (decimal allowed)
- **Validation:** required, range 0-50
- **Forms:** Schedule 4 (1)

### 8.5 - `client.canadian_work_experience`
- **Prompt:** Do you have skilled work experience in Canada?
- **Help:** Required for CEC stream. Each year of Canadian experience is worth significant CRS points.
- **Type:** boolean + months
- **Validation:** optional
- **Forms:** Schedule 4 (1)

### 8.6 - `client.employment_history_10y`
- **Prompt:** List every job you have held in the past 10 years.
- **Help:** Include unemployment, study periods, parental leave - IRCC checks for unexplained gaps. Use month-level precision.
- **Type:** repeating { employer_name, employer_address, position_title, noc_code, full_time: boolean, hours_per_week: number, salary: text, from_date: date, to_date: date, current: boolean, duties: longtext, supervisor_name: text, supervisor_phone: phone }
- **Validation:** required, must cover 10-year period including gaps
- **Forms:** IMM 5669 (1)

### 8.7 - `client.current_employer`
- **Prompt:** Who is your current employer?
- **Help:** Full legal name of company. If self-employed, enter "Self-employed" and your business name.
- **Type:** text
- **Validation:** required if currently employed
- **Forms:** IMM 1294, IMM 5257, IMM 1295 (3)

### 8.8 - `client.salary_canadian_dollars`
- **Prompt:** What is your current annual salary in Canadian dollars?
- **Help:** Convert at today's exchange rate. Include base salary only - don't include bonuses or stock.
- **Type:** number
- **Validation:** optional
- **Forms:** IMM 1295, Schedule 4 (2)

### 8.9 - `client.lmia_number`
- **Prompt:** What is your LMIA number?
- **Help:** Format: A1234567 or similar. From the positive LMIA letter your employer received from ESDC.
- **Type:** text
- **Validation:** conditional on work permit being LMIA-based
- **Forms:** IMM 1295, IMM 5710 (2)

### 8.10 - `client.lmia_exempt_code`
- **Prompt:** Which LMIA-exemption code applies to your work permit?
- **Help:** A-codes (international agreements: USMCA, CETA), C-codes (Canadian interest: intra-company transfers, mobilite Francophone), R-codes (charitable, religious).
- **Type:** select (full LMIA exemption code list)
- **Validation:** conditional on work permit being LMIA-exempt
- **Forms:** IMM 1295, Schedule 8 (2)

---

## DOMAIN 9 - Background / security disclosures (12 questions)

These are the IMM 5669 backbone - the questions that cause refusals when answered carelessly.

### 9.1 - `client.org_memberships_10y`
- **Prompt:** List all organizations you have been a member of in the past 10 years.
- **Help:** **Section 11 of IMM 5669.** Includes: alumni associations, professional bodies, religious organizations, cultural societies, residents' associations, sports clubs, political parties, unions. Better to over-disclose.
- **Type:** repeating { organization_name, location, type: select [professional, religious, political, cultural, social, alumni, union, other], from_date, to_date, position_held: text, activities: longtext }
- **Validation:** required, can be empty array if truly none
- **Forms:** IMM 5669 (1)

### 9.2 - `client.gov_or_security_positions`
- **Prompt:** Have you ever held a government, military, paramilitary, police, judiciary, or intelligence position?
- **Help:** **Section 12 of IMM 5669.** Includes civil service, military service (compulsory or voluntary), municipal police, prosecutors, judges, security guards. Required disclosure even for brief positions.
- **Type:** boolean + repeating { country, position, organization, from_date, to_date, duties: longtext }
- **Validation:** required
- **Forms:** IMM 5669 (1)

### 9.3 - `client.travel_history_10y`
- **Prompt:** List every country you have travelled to outside your country of residence in the past 10 years.
- **Help:** **Section 13 of IMM 5669.** Trips of any length count. Layovers don't count if you didn't pass immigration. Include reason and dates.
- **Type:** repeating { country, from_date, to_date, reason: select [vacation, business, work, study, family, transit, other] }
- **Validation:** required
- **Forms:** IMM 5669, IMM 5562 (2)

### 9.4 - `client.travel_to_canada_history`
- **Prompt:** List every previous trip to Canada.
- **Help:** Include all visits - visitor, student, work, transit. Match against your passport entry/exit stamps.
- **Type:** repeating { from_date, to_date, purpose: select, status_held: select }
- **Validation:** required
- **Forms:** IMM 1294, IMM 5257, IMM 1295 (3)

### 9.5 - `client.previous_canada_applications`
- **Prompt:** Have you ever applied for any Canadian visa, permit, or PR before?
- **Help:** Include applications that were approved, refused, or withdrawn. Include eTAs.
- **Type:** repeating { application_type: select, year, outcome: select [approved, refused, withdrawn, abandoned], reference_number: text, refusal_reason: longtext }
- **Validation:** required
- **Forms:** IMM 0008, IMM 5669, IMM 1294, IMM 5257, IMM 1295 (5)

### 9.6 - `client.refused_visa_any_country`
- **Prompt:** Have you ever been refused a visa, permit, or asylum claim by any country (including Canada)?
- **Help:** Includes US, UK, Schengen, Australia, NZ, anywhere. Refusals must be explained even if decades old. Don't hide refusals - IRCC has data-sharing agreements.
- **Type:** boolean + repeating { country, year, type: select, reason: longtext }
- **Validation:** required
- **Forms:** IMM 0008, IMM 5669, IMM 1294, IMM 5257 (4)

### 9.7 - `client.criminal_history`
- **Prompt:** Have you ever been arrested, charged with, or convicted of any criminal offence in any country?
- **Help:** Includes minor offences, dropped charges, expunged records, foreign convictions for things legal in Canada. **Disclose everything - non-disclosure is misrepresentation, far worse than the original offence.**
- **Type:** boolean + repeating { country, offence, year, outcome: longtext, sentence: text }
- **Validation:** required
- **Forms:** IMM 0008, IMM 5669, IMM 1294, IMM 5257, CIT 0002 (5)

### 9.8 - `client.deported_or_removed`
- **Prompt:** Have you ever been deported or removed from any country?
- **Help:** Includes voluntary departures under removal threat. Bars from Canada in many cases - flag immediately with consultant.
- **Type:** boolean + longtext explanation
- **Validation:** required
- **Forms:** IMM 5669, IMM 1294, IMM 5257 (3)

### 9.9 - `client.tb_contact_2y`
- **Prompt:** In the past 2 years, have you been in close contact with someone with active tuberculosis?
- **Help:** Triggers medical examination requirement.
- **Type:** boolean
- **Validation:** required
- **Forms:** IMM 1294, IMM 5257, IMM 1295 (3)

### 9.10 - `client.medical_condition`
- **Prompt:** Do you have any physical or mental health condition that requires social or health services beyond medication?
- **Help:** Affects medical inadmissibility assessment. Common conditions managed with medication don't require disclosure here.
- **Type:** boolean + longtext
- **Validation:** required
- **Forms:** IMM 1294, IMM 5257, IMM 1295 (3)

### 9.11 - `client.previously_overstayed`
- **Prompt:** Have you ever overstayed a visa, worked or studied without authorization in any country?
- **Help:** Major red flag if yes. Disclose anyway - IRCC checks. Hiding it is worse than the original violation.
- **Type:** boolean + longtext
- **Validation:** required
- **Forms:** IMM 1294, IMM 5257, IMM 1295 (3)

### 9.12 - `client.military_service_compulsory`
- **Prompt:** Have you ever served in any military, including compulsory national service?
- **Help:** Yes for South Korean, Israeli, Singaporean, Swiss, Greek, etc. citizens with mandatory service. Lists position and dates.
- **Type:** boolean + repeating { country, branch, rank, from_date, to_date, voluntary: boolean }
- **Validation:** required
- **Forms:** IMM 5669 (1)

---

## DOMAIN 10 - Financial (8 questions)

### 10.1 - `client.proof_of_funds_amount_cad`
- **Prompt:** How much do you have in unencumbered, readily available funds (in CAD)?
- **Help:** Liquid assets only - chequing, savings, GICs, money market. Not real estate, not retirement accounts. Amount must meet IRCC's minimum for your family size.
- **Type:** number
- **Validation:** required, must meet IRCC threshold for family size
- **Forms:** Schedule 4, IMM 1294 (2)

### 10.2 - `client.bank_accounts`
- **Prompt:** List the bank accounts holding your proof of funds.
- **Help:** For each: bank name, account type, balance, statement date. Must be in your or your spouse's name.
- **Type:** repeating { bank_name, country, account_type: select, balance_local: number, currency: select, balance_cad: number, statement_date: date, account_holder: text }
- **Validation:** required for FSW
- **Forms:** Schedule 4 (1)

### 10.3 - `client.family_size_for_pof`
- **Prompt:** What is your family size for proof of funds calculation?
- **Help:** You + spouse (if accompanying) + dependent children + non-accompanying spouse + non-accompanying dependants. All count even if not coming.
- **Type:** number
- **Validation:** required, integer 1-15
- **Forms:** Schedule 4 (1)

### 10.4 - `client.tuition_paid`
- **Prompt:** How much have you paid in tuition (in CAD)?
- **Help:** Receipts required. If paying by semester, only the first semester needs to be paid. Strengthens study permit application.
- **Type:** number
- **Validation:** conditional on study permit
- **Forms:** IMM 1294 (1)

### 10.5 - `client.living_expense_funds`
- **Prompt:** How much do you have available for living expenses (separate from tuition)?
- **Help:** $20,635/year as of 2024 for single students outside Quebec. Higher for accompanying family.
- **Type:** number
- **Validation:** conditional on study permit
- **Forms:** IMM 1294 (1)

### 10.6 - `client.financial_support_source`
- **Prompt:** Who is paying for your stay in Canada?
- **Help:** Self, parents, spouse, scholarship, employer, sponsor. Each requires different supporting documentation.
- **Type:** multi_select [Self, Parents, Spouse, Scholarship, Employer, Loan, Sponsor, Other]
- **Validation:** required
- **Forms:** IMM 1294, IMM 5257, IMM 1295 (3)

### 10.7 - `client.gic_details`
- **Prompt:** (SDS applicants) What are your GIC details?
- **Help:** Required for Student Direct Stream. GIC of $20,635 from a designated Canadian bank (Scotiabank, RBC, etc.).
- **Type:** structured { bank, certificate_number, amount, issue_date }
- **Validation:** conditional on SDS = true
- **Forms:** IMM 1294 (1)

### 10.8 - `client.application_fee_paid`
- **Prompt:** Have you paid the IRCC application fee?
- **Help:** Receipt number required. PR fees, TRV fees, biometric fees all separately tracked.
- **Type:** structured { fee_type: select, amount: number, receipt_number: text, paid_date: date }
- **Validation:** required for filing
- **Forms:** All applications (27)

---

## DOMAIN 11 - Sponsorship-specific (8 questions)

For IMM 1344 / IMM 5532 / IMM 5409 spousal sponsorship.

### 11.1 - `sponsor.full_name`, `sponsor.dob`, `sponsor.uci`, `sponsor.address`, `sponsor.email`, `sponsor.phone`
- Mirror of `client.*` for the Canadian sponsor. Same types and validation.
- **Forms:** IMM 1344, IMM 5532 (2)

### 11.7 - `sponsor.status_in_canada`
- **Prompt:** What is your sponsor's status in Canada?
- **Help:** Citizen or PR only - work/study permit holders cannot sponsor. Bare PR meeting residency obligation is acceptable.
- **Type:** select [Citizen, Permanent Resident, Registered Indian]
- **Validation:** required
- **Forms:** IMM 1344, IMM 5532 (2)

### 11.8 - `sponsor.income_last_3_years`
- **Prompt:** What was your sponsor's annual income in each of the last 3 years (CAD)?
- **Help:** From line 15000 of Notice of Assessment from CRA. Required for parents/grandparents sponsorship; optional for spousal.
- **Type:** structured { year_minus_1: number, year_minus_2: number, year_minus_3: number }
- **Validation:** conditional on sponsorship type = parents or grandparents
- **Forms:** IMM 1344 (1)

### 11.9 - `relationship.history`
- **Prompt:** Describe how you and your spouse met and how the relationship developed.
- **Help:** **The most-scrutinized question in spousal sponsorship.** IRCC looks for genuine relationship. Provide narrative with dates, locations, key milestones. Photos and chats are supporting evidence, this is the story.
- **Type:** longtext (recommended 500-2000 words)
- **Validation:** required
- **Forms:** IMM 5532 (1)

### 11.10 - `relationship.cohabitation_history`
- **Prompt:** Describe your cohabitation history with your partner.
- **Help:** For common-law: continuous 12+ months required. For married: doesn't need to be 12 months but strengthens application. Include addresses and durations.
- **Type:** repeating { from_date, to_date, address, separation_reason: longtext }
- **Validation:** required for common-law, optional for married
- **Forms:** IMM 5409, IMM 5532 (2)

### 11.11 - `relationship.shared_responsibilities`
- **Prompt:** What evidence of shared life do you have?
- **Help:** Joint bank accounts, joint lease, joint utilities, joint insurance, beneficiary designations, joint tax filing, joint travel. List all that apply.
- **Type:** multi_select [Joint bank account, Joint lease/mortgage, Joint utilities, Joint insurance beneficiary, Joint tax filing, Joint travel, Wedding rings, Shared photos, Other]
- **Validation:** required
- **Forms:** IMM 5532 (1)

### 11.12 - `relationship.declarants_for_common_law`
- **Prompt:** (Common-law only) Who are the two third-party declarants attesting to your common-law relationship?
- **Help:** IMM 5409 requires 2 statutory declarations from people who know you both and can attest to the relationship. Cannot be family members.
- **Type:** repeating { full_name, relationship_to_couple, address, phone, years_known }
- **Validation:** conditional on marital_status = Common-Law, exactly 2 entries
- **Forms:** IMM 5409 (1)

---

## DOMAIN 12 - Representative (4 questions)

For IMM 5476 - Use of Representative.

### 12.1 - `representative.full_name`
- **Prompt:** What is your immigration representative's full name?
- **Help:** As registered with their regulatory body.
- **Type:** text
- **Validation:** required for IMM 5476
- **Forms:** IMM 5476 (1)

### 12.2 - `representative.cicc_number`
- **Prompt:** What is your representative's CICC number (or law society number)?
- **Help:** RCICs: starts with R followed by 6 digits (R512847). Lawyers: their provincial law society number.
- **Type:** text
- **Validation:** regex `^(R\d{6}|[A-Z]{2}\d+)$`
- **Forms:** IMM 5476 (1)

### 12.3 - `representative.compensation`
- **Prompt:** Is your representative being paid?
- **Help:** Paid representative must be RCIC, lawyer, or notary. Unpaid family/friend can also be designated but with restrictions.
- **Type:** select [Paid, Unpaid]
- **Validation:** required
- **Forms:** IMM 5476 (1)

### 12.4 - `representative.scope_of_authority`
- **Prompt:** What can your representative do on your behalf?
- **Help:** Receive correspondence, make submissions, sign on your behalf, conduct interviews. Can be limited or full authority.
- **Type:** multi_select [Receive correspondence, Make submissions, Sign forms, Attend interviews, Submit additional documents]
- **Validation:** required
- **Forms:** IMM 5476 (1)

---

## DOMAIN 13 - PR Card / Citizenship (5 questions)

### 13.1 - `client.pr_landing_date`
- **Prompt:** When did you become a Permanent Resident?
- **Help:** Date of landing - found on your COPR or PR card. Used for residency obligation calculation.
- **Type:** date
- **Validation:** required for PR card and citizenship
- **Forms:** IMM 5444, CIT 0002 (2)

### 13.2 - `client.pr_card_number`
- **Prompt:** What is your current PR card number?
- **Help:** Format: ABC123456. From the back of the card. Only required if renewing.
- **Type:** text
- **Validation:** conditional on renewal
- **Forms:** IMM 5444 (1)

### 13.3 - `client.physical_presence_days`
- **Prompt:** How many days have you been physically present in Canada in the past 5 years?
- **Help:** For citizenship: need 1,095 days (3 years) of physical presence in past 5 years. Day counted = present in Canada at any point during that day. Use IRCC's online calculator.
- **Type:** number
- **Validation:** required, range 0-1825 for citizenship
- **Forms:** CIT 0002 (1)

### 13.4 - `client.absences_from_canada`
- **Prompt:** List every absence from Canada in the past 5 years (for citizenship) or 5 years (for PR card renewal).
- **Help:** Cross-checks with CBSA records. Same-day round trips count if you exited and re-entered.
- **Type:** repeating { departure_date, return_date, destination, reason }
- **Validation:** required
- **Forms:** IMM 5444, CIT 0002 (2)

### 13.5 - `client.tax_filing_history`
- **Prompt:** In which of the past 5 tax years did you file Canadian taxes?
- **Help:** For citizenship: must have filed in 3 of past 5 years (if required to). Some years not required if no income.
- **Type:** multi_select (years)
- **Validation:** required for citizenship
- **Forms:** CIT 0002 (1)

---

## DOMAIN 14 - Children-specific (already partly in Domain 4) (3 questions)

For IMM 5707 (each child's standalone form):

### 14.1 - `child.school_name_country`
- **Prompt:** What is the name and country of your child's current school?
- **Help:** Required for children old enough to attend school but only on temporary resident applications.
- **Type:** structured { name, country, type: select [public, private, religious, homeschool] }
- **Validation:** conditional on child age >= 5
- **Forms:** IMM 5707 (1)

### 14.2 - `child.accompanying_with_whom`
- **Prompt:** If accompanying, who is the child travelling with?
- **Help:** Both parents, principal applicant only, spouse only, or guardian. Affects custody documentation requirements.
- **Type:** select [Both parents, Principal applicant only, Spouse only, Guardian, Other]
- **Validation:** required if child is accompanying
- **Forms:** IMM 5707, IMM 5645 (2)

### 14.3 - `child.custody_documentation`
- **Prompt:** If only one parent is accompanying, do you have custody documentation?
- **Help:** If parents are separated/divorced, IRCC needs custody decree, consent letter from non-accompanying parent, or death certificate.
- **Type:** boolean + file upload
- **Validation:** conditional on accompanying = true and one parent only
- **Forms:** IMM 5707 (1)

---

## DOMAIN 15 - Employer-completed (Schedule 8, IMM 5802) (8 questions)

These are filled by the employer, not the applicant.

### 15.1 - `employer.legal_name`
- **Prompt:** What is the employer's full legal business name?
- **Help:** As registered with provincial corporate registry.
- **Type:** text
- **Validation:** required
- **Forms:** IMM 5802, Schedule 8 (2)

### 15.2 - `employer.business_number_cra`
- **Prompt:** What is the employer's CRA Business Number?
- **Help:** 9-digit BN issued by CRA. The first 9 digits of the 15-character account number.
- **Type:** text
- **Validation:** regex `^\d{9}$`
- **Forms:** IMM 5802 (1)

### 15.3 - `employer.address`, `employer.contact_person`, `employer.phone`, `employer.email`
- Standard employer contact details.
- **Forms:** IMM 5802, Schedule 8 (2)

### 15.7 - `job_offer.position_title`, `job_offer.duties`, `job_offer.wage`, `job_offer.hours_per_week`, `job_offer.start_date`, `job_offer.duration`, `job_offer.location`
- Compound: standard offer of employment fields. Each is required, each maps to specific Schedule 8 / IMM 5802 fields.
- **Forms:** IMM 5802, Schedule 8 (2)

### 15.8 - `employer.compliance_fee_paid`
- **Prompt:** Has the employer paid the $230 employer compliance fee?
- **Help:** Required for LMIA-exempt employer-specific work permits. Receipt number must be entered on IMM 5802.
- **Type:** boolean + receipt number
- **Validation:** conditional on LMIA-exempt
- **Forms:** IMM 5802 (1)

---

## Summary statistics

- **Total canonical questions:** 142
- **Total field references across 27 tracked entries:** ~803 (so deduplication factor is ~4.7x)
- **Most-reused fields:** `client.family_name`, `client.dob`, `client.country_of_citizenship`, `client.email`, `client.phone_primary` - appear on 25+ forms each
- **Form with most unique fields:** IMM 5669 (Schedule A) - needs 38 distinct questions
- **Form with fewest unique fields:** IMM 5476 (Use of Representative) - needs 6 questions
- **Fields needing structured input (not just text):** ~35 (addresses, names with components, dates, repeating groups)
- **Fields with conditional logic:** ~28 (e.g., spouse questions only if married, child questions only if children > 0)

## Notes on input types

- **text** - single-line, max 50-200 chars depending on field
- **longtext** - multi-line, used for narrative explanations (relationship history, employment duties)
- **date** - ISO 8601, validated against past/future as appropriate
- **select** - single choice from defined list (marital status, country, education level)
- **multi_select** - multiple choices (representative authority, financial support sources)
- **boolean** - yes/no
- **number** - integer or decimal with min/max validation
- **structured** - compound field (address has 6+ sub-fields; passport has 4)
- **repeating** - array of structured records (employment history, children, travel)
- **file** - document upload (passport scan, marriage certificate, ECA report)
- **email** - RFC 5322 validation
- **phone** - E.164 international format

## Notes on validation

The richest validation lives in three places:

**Date validations** - IRCC is strict about dates being valid, in the right tense, and consistent across forms (e.g., DOB on form A must equal DOB on form B). Build a cross-form consistency check.

**Repeating group completeness** - `address_history_10y` must cover the full 10 years with no gaps. `employment_history_10y` similarly. The validation logic for "are these date ranges contiguous?" should live in the schema layer.

**Conditional requirements** - `spouse.*` fields are required only if `client.marital_status in [Married, Common-Law]`. `eca_provider` is required only if `eca_required = true`. These need a rule engine, not just per-field validation.

## How to use this in your build

1. **Schema migration:** Generate Postgres tables from this. The 142 questions become roughly 12-15 tables once you normalize repeating groups and structured types.
2. **Form template registry:** Each of the 27 tracked catalog entries becomes a row with metadata for workflow class, normalization lineage, and canonical field coverage.
3. **Question editor UI:** Read this file as the source of truth for question text, help text, and types. Don't hardcode questions in the React components - pull them from the schema.
4. **Conditional logic engine:** The "validation" notes above translate into rule definitions (e.g., `WHEN marital_status IN [Married, Common-Law] THEN REQUIRE spouse.*`).
5. **PDF render layer:** For each form ID, look up its field mapping, walk the canonical data, format each field per IRCC's expectations, write to the AcroForm.

This is your Day 1 source of truth. Treat it as a living document - add fields as new IRCC forms are onboarded, and version it (`question_bank_v1.0.md`, `v1.1.md`) so consultants can see what changed.
