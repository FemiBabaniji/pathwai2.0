# Subprocessor Register

## Scope

This is the working vendor and subprocessor list for the services currently visible in the CoArray repository.

The `contract status` column is intentionally conservative.

For this v1 pass:

- `agreement` means whether a signed contract packet, order form, or equivalent commercial agreement was verified from repo-local evidence.
- `DPA` means whether a data processing agreement was verified from repo-local evidence.
- `owner` means whether a named internal owner is assigned in this register.

If a contract or DPA exists off-repo but is not linked here, treat the status as `unverified in repo` until the evidence location is recorded.

Public-source check note:

- The rows below were updated on `2026-04-30` using repo-local evidence plus current vendor legal pages.
- `public terms found` or `public DPA found` means the vendor publishes those documents publicly.
- It does **not** by itself prove that CoArray has accepted, countersigned, or archived the operative legal packet for that vendor.

## Register

| Vendor | Purpose | Data involved | Owner | Contract status | Notes |
| --- | --- | --- | --- | --- | --- |
| Supabase | primary database, auth, storage, cron-adjacent platform services | account data, tenant data, founder data, engagement data, uploads, audit data | Femi Babaniji | agreement: public terms found ([Terms](https://supabase.com/terms)); DPA: public DPA found ([DPA PDF](https://supabase.com/downloads/docs/Supabase%2BDPA%2B260317.pdf)); local execution: not evidenced in repo; owner: assigned | Primary application data platform. |
| Vercel | application hosting and runtime execution | request metadata, app responses, environment-hosted secrets, operational logs | Femi Babaniji | agreement: public terms found ([Terms](https://vercel.com/legal/terms)); DPA: public DPA found ([DPA](https://vercel.com/legal/dpa)); local execution: not evidenced in repo; owner: assigned | Production app hosting. |
| Cloudflare | DNS, WAF, request filtering, rate limits, edge routing | IP addresses, request metadata, security event data | Femi Babaniji | agreement: public self-serve agreement found ([Self-Serve Subscription Agreement](https://www.cloudflare.com/terms/)); DPA: public DPA found ([Customer DPA](https://www.cloudflare.com/cloudflare-customer-dpa/)); local execution: not evidenced in repo; owner: assigned | Security perimeter and traffic controls. |
| Resend | transactional email and webhook feedback | recipient email, message metadata, delivery/bounce events | Michael Pereira and Femi Babaniji | agreement: public terms found ([Terms of Service](https://resend.com/legal/terms-of-service)); DPA: public DPA found ([DPA](https://resend.com/legal/dpa)); local execution: not evidenced in repo; owner: assigned | Used for invites, campaigns, and email events. |
| Stripe | billing and subscription processing | billing contacts, subscription identifiers, invoice and payment metadata | Michael Pereira and Femi Babaniji | agreement: public agreement found ([Stripe Services Agreement](https://stripe.com/legal/ssa)); DPA: public DPA found ([DPA](https://stripe.com/dpa/legal)); local execution: not evidenced in repo; owner: assigned | Card PAN data should stay inside Stripe-managed flows. |
| OpenAI | AI completions and structured extraction | selected customer or founder text, prompts, model outputs, usage metadata | Femi Babaniji | agreement: public agreement found ([Services Agreement PDF](https://cdn.openai.com/osa/openai-services-agreement.pdf)); DPA: public DPA found ([DPA](https://openai.com/policies/data-processing-addendum)); local execution: not evidenced in repo; owner: assigned | Review model settings and retention terms before broader use. |
| Anthropic | AI completions and structured extraction fallback or primary path | selected customer or founder text, prompts, model outputs, usage metadata | Femi Babaniji | agreement: public commercial terms referenced ([API access help](https://support.anthropic.com/en/articles/8114521-how-can-i-access-the-anthropic-api), [terms update note](https://privacy.anthropic.com/en/articles/9190861-terms-of-service-updates)); DPA: public DPA acceptance path found ([DPA help](https://privacy.anthropic.com/en/articles/7996862-how-do-i-view-and-sign-your-data-processing-addendum-dpa)); local execution: not evidenced in repo; owner: assigned | Same review requirements as OpenAI. |
| Sentry | error monitoring and incident debugging | stack traces, request context, limited operational metadata | Femi Babaniji | agreement: public customer terms referenced in Sentry legal materials ([Data Privacy Overview PDF](https://sentry.io/astro-assets/resources/legal/Data_Privacy_Overview_-_Seer_2026_01_21.pdf)); DPA: public DPA acceptance path found ([Help Center](https://sentry.zendesk.com/hc/en-us/articles/23856572755611-How-do-I-sign-your-Data-Processing-Addendum), [GDPR guide PDF](https://sentry.io/astro-assets/resources/legal/how-to-comply-with-gdpr-october-2024.pdf)); local execution: not evidenced in repo; owner: assigned | Avoid sending secrets or full customer payloads. |
| Tally | form intake for workflows | form submissions, contact data, intake responses | Michael Pereira | agreement: public terms found ([Terms & Conditions](https://tally.so/help/terms-conditions)); DPA: public DPA found ([DPA](https://tally.so/help/data-processing-agreement)); local execution: not evidenced in repo; owner: assigned | Tally’s GDPR guidance says professional users accept the DPA by agreeing to the terms when creating an account; local account-level acceptance evidence is still not stored in repo. |
| Composio | connector and automation bridge | connector account metadata, synced workflow context, integration tokens | Femi Babaniji | agreement: public terms found ([Terms of Service](https://composio.dev/terms-of-service/), [Privacy Policy](https://composio.dev/privacy)); DPA: no public DPA found in sources checked on 2026-04-30; local execution: not evidenced in repo; owner: assigned | Treat as higher-risk because it brokers other systems. Follow up directly with vendor if production use continues. |
| Twilio | messaging and WhatsApp-style communication when enabled | phone numbers, message metadata, message content when configured | Michael Pereira | agreement: public terms found ([Legal / Terms](https://www.twilio.com/legal)); DPA: public DPA found ([Data Protection Addendum](https://www.twilio.com/en-us/legal/data-protection-addendum)); local execution: not evidenced in repo; owner: assigned | Only approve for tenants that need messaging workflows. |
| n8n | automation orchestration | workflow payloads, transformed records, webhook payloads | Femi Babaniji | agreement: public terms found ([Self-Serve Terms](https://n8n.io/legal/self-serve-terms/), [Master Enterprise Terms](https://n8n.io/legal/master-enterprise-terms/)); DPA: public DPA found ([Data Processing Agreement](https://n8n.io/legal/data-processing-agreement/)); local execution: hosting model and acceptance still need off-repo verification; owner: assigned | If self-hosted, review the underlying hosting vendor instead of n8n as a processor. |

## Change Rules

- Do not enable a new production integration until it has a row in this register.
- Add a link to the signed contract packet, DPA, or approval memo when available.
- Replace `unverified in repo` with the actual evidence location once legal or ops confirms it.
- If a vendor is optional, document which tenants or workflows use it before the next quarterly review.
