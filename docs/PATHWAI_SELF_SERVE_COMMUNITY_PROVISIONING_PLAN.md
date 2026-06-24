# PathWAI Self-Serve Community Provisioning Plan

## Goal

Turn the existing PathWAI community wizard into a real self-serve community creation flow that:

1. lets an authenticated organizer create a new accelerator tenant,
2. provisions the tenant with accelerator defaults,
3. persists the organizer's initial community configuration,
4. redirects into the new tenant host,
5. hands off to the existing real `/dashboard/onboarding` flow for post-provision setup.

This should feel like a PathWAI product flow from start to finish, not a platform admin tool and not a generic barebones form.

## Current Reality

### Real today

- Tenant creation primitive exists in `src/lib/tenant/provision.ts` via `provisionTenant(...)`.
- Accelerator tenant seeding already happens there:
  - tenant row
  - tenant domain row(s)
  - owner membership
  - seeded fleets
  - seeded accelerator startup portfolio template
- Existing tenant onboarding is real:
  - `src/app/dashboard/onboarding/page.tsx`
  - `src/app/api/tenant/onboarding/route.ts`
  - `src/lib/tenant/onboarding.ts`

### Not real today

- `src/app/community/create/page.tsx`
- `src/components/community/CommunityCreateWizard.tsx`

That wizard is currently a local-state prototype and finishes by routing to `/community/test/dashboard`.

## Product Boundary

### What this flow should do

- Create a customer-managed accelerator tenant for the signed-in organizer.
- Capture the first PathWAI-scoped community setup decisions.
- Seed the initial accelerator workspace.
- Redirect the organizer into the new tenant's real dashboard.

### What this flow should not do

- It should not make `/dashboard/onboarding` responsible for tenant creation.
- It should not reuse the platform-admin tenant console UX.
- It should not end in a stub `community/test/dashboard` route.

## UX Shape

### Phase 1: PathWAI pre-tenant flow

Route:

- `/community/create`

This remains the public-facing PathWAI setup flow, but it becomes real.

### Phase 2: Real tenant setup

Redirect target after successful provisioning:

- `https://<tenant-host>/dashboard/onboarding`

This uses the existing tenant onboarding system for:

- naming confirmation
- branding completion
- team invites
- first portal / first engagement

## PathWAI UI Scope

The pre-tenant provisioning flow must use PathWAI-scoped UI primitives and styling.

### Required UI direction

- Use `src/components/pathwai/*` primitives as the base interaction language.
- Use `src/lib/design-system/pathwai/style.ts` tokens for spacing, borders, palette, and surfaces.
- Keep the flow branded as PathWAI and founder-network-specific.
- Avoid falling back to the admin tenant console visual treatment.
- Avoid dropping the user into a generic white-label provisioning form.

### UX tone

- The flow should feel like "build your founder network system".
- Copy should speak to cohorts, founder profiles, directory quality, intros, and operator visibility.
- The review step should read like a product launch summary, not like infra provisioning.

### Suggested step model

Replace the generic prototype framing with PathWAI-specific steps:

1. `Identity`
2. `Brand`
3. `Founder profile structure`
4. `Directory and cohort model`
5. `Launch`

The current step count can stay at five, but the copy and data captured should be PathWAI-specific.

## Data To Capture In The Wizard

Minimum viable fields:

- `communityName`
- `tenantSlug`
- `organizerDisplayName`
- `primaryColor`
- `logoUrl` or uploaded logo asset reference
- `cohortLabel`
- `directoryVisibility`
- `roomBlueprint`
- `founderProfileSections`
- `memberPromptingPreferences`

Nice-to-have fields:

- `customDomainIntent`
- `invitedTeammates`
- `defaultFounderStageTaxonomy`
- `introWorkflowMode`

## System Design

### New API

Add a self-serve provisioning route:

- `POST /api/community/provision`

This route should:

1. require an authenticated user,
2. validate request payload,
3. derive a slug and primary hostname,
4. call `provisionTenant(...)`,
5. persist PathWAI-specific config into tenant settings or metadata,
6. return a redirect URL to the tenant host onboarding page.

### Why a new route

Do not call `POST /api/admin/tenants` from the PathWAI wizard.

Reason:

- `/api/admin/tenants` is platform-admin-only
- the PathWAI flow is customer self-serve
- the shared primitive should be `provisionTenant(...)`, not the admin endpoint

## Provisioning Contract

Call `provisionTenant(...)` with:

- `verticalPreset: "accelerator"`
- `managementMode: "customer_managed"`
- `ownerUserId: auth.user.id`
- `createdBy: auth.user.id`
- `name: communityName`
- `slug: derivedSlug`
- `primaryHostname: getSuggestedTenantHostname(derivedSlug)`

This gives us:

- accelerator fleets
- accelerator template seed
- tenant membership for the organizer
- a host that the tenant resolver already understands

## Where PathWAI Config Lives

For MVP, persist the wizard output in tenant settings or metadata during provisioning.

Recommended structure:

- `tenants.metadata.vertical = "accelerator"` stays as-is
- add `tenants.metadata.pathwai`
- add `tenants.settings.accelerator.communitySetup`

Example shape:

```json
{
  "accelerator": {
    "communitySetup": {
      "brandName": "PathWAI Founder Network",
      "cohortLabel": "Spring 2026",
      "directoryVisibility": "community",
      "profileBlueprint": {
        "rooms": ["identity", "startup", "pitch", "traction", "documents"]
      }
    }
  },
  "pathwai": {
    "createdFrom": "self_serve_community_wizard",
    "uiPreset": "pathwai_founder_network"
  }
}
```

## Template Seeding Follow-Through

Provisioning already seeds a default accelerator template.

After `provisionTenant(...)` returns, add a second step that applies PathWAI-specific overrides to the seeded accelerator template:

- founder-facing copy
- section names
- starter room visibility
- directory framing
- PathWAI-oriented prompt text

This should be a shared service, not wizard-only logic embedded in the route.

Suggested service:

- `src/lib/accelerator/pathwai/apply-pathwai-community-overrides.ts`

## Redirect Model

After provisioning succeeds:

1. determine primary hostname from returned domains,
2. build the runtime tenant URL with `buildTenantHostUrl(...)`,
3. redirect to `/dashboard/onboarding`.

Target:

- `https://<tenant-host>/dashboard/onboarding`

That preserves the clean split:

- create tenant first
- onboard tenant second

## Auth Model

### Requirement

The organizer must be authenticated before provisioning.

### UX behavior

- If signed out, the PathWAI wizard should let the user explore but gate final launch.
- On final submit, redirect to login with a return path back to `/community/create`.
- After login, resume at the review/launch step if feasible.

### MVP persistence

For MVP, preserve unfinished wizard state in local storage or session storage.

Preferred key:

- `pathwai-community-create-draft`

## Suggested File Additions

### New API / services

- `src/app/api/community/provision/route.ts`
- `src/lib/accelerator/pathwai/apply-pathwai-community-overrides.ts`
- `src/lib/community/provisioning-schema.ts`

### Wizard updates

- `src/components/community/CommunityCreateWizard.tsx`

### Optional supporting UI

- `src/components/community/pathwai/PathwaiCommunityProvisionReview.tsx`
- `src/components/community/pathwai/PathwaiCommunityProvisionShell.tsx`

## Suggested File Changes

- `src/app/community/create/page.tsx`
  - keep route
  - wrap wizard in a PathWAI-specific shell if needed

- `src/components/community/CommunityCreateWizard.tsx`
  - replace fake launch
  - collect real provisioning payload
  - call new self-serve API
  - handle loading, auth, provisioning errors, redirect

- `src/lib/tenant/provision.ts`
  - keep as the core primitive
  - optionally extend to accept richer metadata/settings payload pass-through

## Implementation Phases

### Phase 1: Make provisioning real

- Add `POST /api/community/provision`
- Validate auth and payload
- Call `provisionTenant(...)`
- Redirect to tenant onboarding

Success condition:

- a signed-in user can create a new accelerator tenant from the PathWAI flow

### Phase 2: Persist PathWAI setup choices

- Save wizard output into tenant settings/metadata
- Resume that data inside the tenant host
- Make seeded template reflect the chosen blueprint

Success condition:

- the new tenant is not just generic accelerator seed data

### Phase 3: Handoff polish

- use persisted wizard data to pre-complete or enrich `/dashboard/onboarding`
- optionally pre-mark onboarding steps already satisfied
- show a welcome handoff banner on first tenant load

Success condition:

- transition from PathWAI create flow to tenant onboarding feels continuous

## Validation Rules

Minimum validation for self-serve creation:

- community name required
- slug normalized and uniqueness-checked
- authenticated user required
- vertical preset fixed to accelerator
- management mode fixed to customer managed

Nice-to-have validation:

- reserved slug list
- rate limiting per user
- duplicate tenant guard for same owner + same slug/name
- idempotency token on launch submit

## Failure States

PathWAI-scoped UI should handle:

- unauthenticated on launch
- slug already taken
- hostname conflict
- network failure
- tenant created but template override failed

Do not expose raw infra wording.

Preferred copy style:

- "That community name is already in use."
- "We couldn't finish setting up your founder network right now."
- "Your workspace was created, but the starter portfolio needs a quick retry."

## Testing

### API tests

- authenticated self-serve provisioning succeeds
- unauthenticated request fails
- slug conflict fails cleanly
- accelerator preset is enforced
- returned redirect URL points to tenant host `/dashboard/onboarding`

### Unit tests

- payload normalization
- hostname derivation
- PathWAI metadata/settings mapping

### UI tests

- wizard submit enters loading state
- auth gate behavior
- success redirect flow
- error presentation remains PathWAI-scoped

## Acceptance Criteria

- PathWAI wizard no longer routes to `/community/test/dashboard`
- creating a community provisions a real tenant
- organizer becomes tenant owner
- accelerator defaults are seeded
- PathWAI-specific setup choices are persisted
- user lands in real `/dashboard/onboarding`
- the pre-tenant flow visually remains PathWAI-specific

## Explicit Non-Goal

Do not solve Stripe in the first cut unless the launch funnel must be paid before tenant creation.

Preferred order:

1. self-serve tenant provisioning
2. real tenant onboarding handoff
3. billing gating once the creation path is production-solid

## Recommended First PR

Scope:

- add `POST /api/community/provision`
- wire `CommunityCreateWizard` launch to it
- create tenant with accelerator preset
- redirect to tenant `/dashboard/onboarding`
- replace fake `/community/test/dashboard` completion path

That gives us the first real PathWAI self-serve community creation flow without overloading the existing onboarding subsystem.
