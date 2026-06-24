# Accelerator Public Runtime

Owns the accelerator founder-facing public portal runtime.

What this folder owns

- Accelerator page handlers for `/t/portal/...`
- Accelerator public read, access, and assistant handlers for `/api/t/portal/...`
- Accelerator published runtime loading
- Accelerator mutation inventory
- Accelerator public document journey under `documents/`

Canonical routes

- Pages: `src/app/t/portal/[slug]/...`
- APIs: `src/app/api/t/portal/[slug]/...`
- Logic: `src/lib/public-runtime/accelerator/...`
- UI: `src/components/portal/accelerator/...`

Entrypoints

- `page.tsx`
- `mentors-page.tsx`
- `room-page.tsx`
- `read-route.ts`
- `access-route.ts`
- `assistant-route.ts`
- `access.ts`
- `loader.ts`
- `mutations.ts`

User-journey folders

- `documents/`
  Public document access, upload, delete, and processing handlers for the founder portal

Key data contracts

- `PortalRuntimeFamily = "accelerator"`
- Accelerator published snapshot
- Accelerator portal access result
- Founder portal document access URL contract

Forbidden imports

- Do not import `@/lib/hospitality/*`
- Do not import `@/lib/immigration/*` from accelerator-owned files
- Do not put request-time runtime inference in this folder; boundary resolution belongs in `shared/`

Rule of thumb

- If the change affects accelerator founder public behavior, start here before looking anywhere else.
- `src/app/api/t/portal/...` should mostly re-export or delegate into this folder.
