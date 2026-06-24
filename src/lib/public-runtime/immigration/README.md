# Immigration Public Runtime

Owns the immigration workspace public portal runtime.

What this folder owns

- Immigration page handlers for `/i/portal/...`
- Immigration public read, access, and assistant handlers for `/api/i/portal/...`
- Immigration published runtime loading
- Immigration mutation inventory
- Immigration public document journey under `documents/`

Canonical routes

- Pages: `src/app/i/portal/[slug]/...`
- APIs: `src/app/api/i/portal/[slug]/...`
- Logic: `src/lib/public-runtime/immigration/...`
- UI: `src/components/portal/immigration/...`

Entrypoints

- `page.tsx`
- `mentors-page.tsx`
- `read-route.ts`
- `access-route.ts`
- `assistant-route.ts`
- `access.ts`
- `loader.ts`
- `mutations.ts`

User-journey folders

- `documents/`
  Public document access, upload, delete, and processing handlers for the immigration workspace portal

Key data contracts

- `PortalRuntimeFamily = "immigration"`
- Immigration published snapshot
- Immigration portal access result
- Founder portal document access URL contract for the immigration namespace

Forbidden imports

- Do not import `@/lib/hospitality/*`
- Do not import `@/lib/accelerator/*` from immigration-owned files
- Do not put request-time runtime inference in this folder; boundary resolution belongs in `shared/`

Rule of thumb

- If the change affects immigration public behavior, start here before looking anywhere else.
- `src/app/api/i/portal/...` should mostly re-export or delegate into this folder.
