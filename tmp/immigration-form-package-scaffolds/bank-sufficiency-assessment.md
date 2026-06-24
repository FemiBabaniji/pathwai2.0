# Immigration Bank Sufficiency Assessment

Assessment date: 2026-05-08

Method:
- Compared the canonical immigration bank requirements for each form against the live IRCC PDF scaffolds generated from the current IRCC forms index.
- "Sufficient" means the bank appears broad enough to populate most applicant-entered factual fields, excluding signatures, barcodes, notarization, and portal submission mechanics.
- "Partial" means the bank covers meaningful parts of the form but would still leave important sections or scenarios unmapped.
- "Insufficient" means the bank is too thin to honestly claim end-to-end factual coverage for the current form.
- "N/A" means the bank entry is not a current standalone PDF target and should be normalized or handled as a supporting artifact.

## Sufficient

| Form | Assessment | Why |
| --- | --- | --- |
| IMM 5562 | Sufficient | Already the only fully wired end-to-end package; the bank covers the travel-history facts the form asks for. |
| IMM 5406 | Sufficient | The bank has strong coverage for client, spouse, children, parents, and siblings, which is the substance of the form. |
| IMM 5645 | Sufficient | Similar to IMM 5406; the family matrix looks well-covered by the bank. |
| IMM 5669 | Sufficient | The bank includes address history, employment history, education, memberships, military, refusals, removals, and travel history, which matches the core background/declaration shape. |
| IMM 5707 | Sufficient | The bank covers the family-information facts the form is mainly about, including parent/sibling and child accompaniment/custody details. |

## Partial

| Form | Assessment | Why |
| --- | --- | --- |
| IMM 0008 | Partial | Strong core identity/family coverage, but the bank is still likely thin on some current program-specific and residence-status details. |
| IMM 1294 | Partial | Good study-permit coverage for identity, education, program, and funds, but not enough confidence yet for every current form section. |
| IMM 1344 | Partial | Sponsor/applicant basics are present, but sponsor eligibility, co-signer, and undertaking nuances look under-modeled. |
| IMM 5409 | Partial | The bank has cohabitation history and declarant basics, but statutory declaration workflows usually need more witness/oath-officer and declaration detail than the bank currently models. |
| IMM 5476 | Partial | Core applicant and representative basics exist, but scope, revocation, representative contact/firm details, and signature flow are still thin. |
| IMM 5532 | Partial | Relationship history is modeled, but the current form is evidence-heavy and likely needs more structured relationship prompts to fill comfortably. |

## Insufficient

| Form | Assessment | Why |
| --- | --- | --- |
| IMM 0008 DEP | Insufficient | The bank entry looks principal-applicant-centric and does not yet look rich enough for the extra dependant rows the form is for. |
| IMM 1295 | Insufficient | The bank misses major intended-work and employment-history sections for the current outside-Canada work permit form. |
| IMM 5257 | Insufficient | The bank lacks core visitor-visa intent/trip-detail coverage such as visit purpose, dates, and host/contact specifics. |
| IMM 5257 SCH1 | Insufficient | Only a small identity/basic profile slice is present; the substantive temporary-residence schedule facts are not modeled deeply enough. |
| IMM 5444 | Insufficient | The bank is missing major PR card/PRTD sections such as detailed history and document-specific flows. |
| IMM 5709 | Insufficient | The bank only covers a narrow slice of the current student extension/change-conditions form. |
| IMM 5710 | Insufficient | The bank only covers a narrow slice of the current worker extension/change-conditions form. |
| CIT 0002 | Insufficient | Citizenship-specific sections such as the broader presence/history/eligibility workflow are under-modeled. |
| CIT 0003 | Insufficient | The bank is far too thin for the current minors citizenship application and misses parent/guardian-driven sections. |

## N/A or Normalize First

| Form | Assessment | Why |
| --- | --- | --- |
| Schedule 4 (FSW) | N/A | Normalize this bank entry to the current IRCC target before assessing sufficiency. |
| IMM 5533 | N/A | Checklist/supporting artifact rather than a true autofill PDF target. |
| Schedule 8 - LMIA-exempt work permit | N/A | Normalize to the current work-permit / Employer Portal workflow first. |
| IMM 5802 | N/A | Exception-only workflow, not a mainstream generated form target. |
| IMM 5455 | N/A | Legacy/normalize to current PR card workflow. |
| IMM 5712 | N/A | Normalize to the current status-specific restoration form set first. |
| IMM 5710 RES | N/A | Normalize to IMM 5710 with restoration handling. |

## Bottom line

The bank is strong enough to support current factual autofill for a small group of forms, strongest for:
- IMM 5562
- IMM 5406
- IMM 5645
- IMM 5669
- IMM 5707

The bank is not yet strong enough to claim reliable full-form autofill coverage for many of the current validated temporary-resident and citizenship forms.
