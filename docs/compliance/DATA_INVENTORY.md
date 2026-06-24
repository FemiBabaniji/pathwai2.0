# Data Inventory

## Scope

This is a simple v1 inventory of the main data domains visible in the CoArray codebase as of 2026-04-30.

It covers the production systems and integrations that appear in the repo today:

- Supabase
- Vercel / Next.js runtime
- Cloudflare
- Resend
- Stripe
- OpenAI
- Anthropic
- Sentry
- Tally
- Composio
- Twilio
- n8n

## Data Classes

Use these labels consistently across product, ops, and evidence reviews:

- `public`: information intended for open or tenant-safe sharing.
- `internal`: operational information meant for staff and trusted operators only.
- `confidential`: customer, founder, engagement, and business data that should not be publicly disclosed.
- `sensitive personal data`: personal data that raises elevated privacy risk because it can identify a person directly or reveal preferences, private contact details, schedules, or other sensitive context.

## Inventory

| Data domain | Example data | Data class | Primary location | Internal users | Notes |
| --- | --- | --- | --- | --- | --- |
| Identity and access | user email, display name, auth identifiers, tenant role, login/session metadata | confidential | Supabase Auth and application tables in Supabase Postgres | engineering, support admins, tenant owners/admins | Core account and access-control data. |
| Tenant and workspace configuration | tenant slug, workspace settings, domains, feature flags, branded copy, workflow settings | internal | Supabase Postgres | engineering, product ops, tenant owners/admins | Needed to render tenant-specific experiences. |
| Founder networking profiles | founder name, company, bio, location, website, networking intent, support areas, growth areas, current tools, schedule links | public to sensitive personal data depending on field | Supabase Postgres | founders themselves, accelerator operators, approved tenant members on discovery-safe fields | Discovery-safe views are narrower than canonical profile truth. |
| Client and engagement records | engagement names, client contacts, notes, proposals, room state, portal content, references, meeting summaries | confidential | Supabase Postgres | delivery teams, support admins, selected portal participants | Core consulting and workspace collaboration data. |
| Uploaded files and generated artifacts | evidence uploads, decks, PDFs, images, exported files, signed documents | confidential | Supabase Storage and generated artifacts in app workflows | delivery teams, clients or founders with granted access, support admins | File access should follow portal or workspace permissions. |
| Communications and notifications | invite emails, campaign content, notification history, email bounce events, delivery metadata | confidential | Supabase Postgres plus Resend | ops, support admins, tenant owners/admins | Includes founder campaigns and portal invites. |
| Billing and subscriptions | customer ID, subscription ID, billing state, invoices, dunning events | confidential | Stripe plus mirrored billing tables in Supabase Postgres | finance, founders, tenant owners/admins, support admins | Card PAN data should remain with Stripe, not in app storage. |
| Audit and approval history | policy decisions, proposal reviews, operator actions, append-only audit events, evidence hashes | internal to confidential | Supabase Postgres plus immutable audit archive storage | engineering, security/compliance owner, limited admins | Long-lived evidence set for accountability and forensics. |
| Security and operational telemetry | error traces, request metadata, WAF events, job failures, webhook verification events | internal | Sentry, Cloudflare, Vercel logs, Supabase logs | engineering, on-call, security/compliance owner | Avoid placing secrets or full customer payloads into logs. |
| AI processing inputs and outputs | prompts, selected engagement/founder text, structured model outputs, token/usage metadata | confidential or sensitive personal data | Application runtime, provider processing by OpenAI/Anthropic, selected records persisted in Supabase | engineering, feature owners, end users through product features | Promoted outputs follow the retention of the record they update. |
| Intake and workflow automation data | Tally submissions, n8n workflow payloads, Composio connector metadata, Twilio/WhatsApp events when configured | confidential or sensitive personal data | Supabase Postgres plus relevant vendor systems | ops, automation owners, support admins | Some connectors are optional and only exist when a tenant enables them. |
| Public website and demo content | landing page copy, public docs, public assets, demo-safe sample content | public | Git repo, Vercel static assets | engineering, marketing, product | Should not contain live customer data. |

## Notes

- This inventory is intentionally high level. A later version can expand into table-by-table and bucket-by-bucket coverage.
- If a single record contains multiple field classes, classify the record according to the highest-risk field it contains.
- New integrations should not be enabled in production until they are added here and added to the subprocessor register.
