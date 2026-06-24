# Audit Evidence Home

This folder is the canonical home for CoArray compliance evidence summaries.

Use it for:

- quarterly access review summaries
- policy sign-off notes
- restore drill summaries
- incident timelines and closure notes
- approval and audit-control evidence references

## Important Handling Rule

Do not commit raw customer exports, secrets, full log dumps, or unredacted personal data into Git.

This folder should contain:

- redacted summaries
- evidence indexes
- links or references to the secure source artifact location

## Suggested Structure

- `EVIDENCE_REGISTER.md`
- `YYYY-Q#/access-review-<date>.md`
- `YYYY-Q#/policy-signoff-<date>.md`
- `YYYY-Q#/restore-drill-<date>.md`
- `YYYY-Q#/incident-<incident-id>.md`

## Naming Rules

- Use ISO dates: `YYYY-MM-DD`
- Start filenames with the control area or evidence type
- Include the review period or incident ID when possible

Example:

- `2026-Q2/access-review-2026-04-30.md`
- `2026-Q2/restore-drill-2026-04-27.md`
