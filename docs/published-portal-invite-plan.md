# Published Portal Invite Plan

## Goal

Complete the published Revenue Room flow so a consultant can click `Invite` from the dashboard preview at `/dashboard/portal-preview/[engagementId]?editor=1`, share a client-safe portal link, and the client signs in to see only the published version of the portal and its documents.

## Outcome For This 5-Hour Pass

By the end of this pass, the product should support:

- a top-right `Invite` action inside the dashboard portal preview shell
- invite creation against `participant_invitations`
- client sign-in through the branded portal access gate
- invite acceptance that links the client to `engagement_participants`
- public portal reads resolved from published data, not draft portal state
- a basic pending/accepted/revoked invite management loop

## Non-Goals

This pass does not include:

- a full customer account center across multiple clients
- a full email-template/marketing-email redesign
- analytics beyond basic invite/audit events
- a complete long-term published document versioning system for every artefact type

## Current Code Touchpoints

The work should stay centered on these files:

- Dashboard preview shell and top bar:
  - `src/components/dashboard/RevenueRoomClientPortal.tsx`
- Portal publish state:
  - `src/lib/portal-state.ts`
  - `src/app/api/engagements/[id]/portal-state/route.ts`
- Public portal access:
  - `src/lib/portal/access.ts`
  - `src/app/api/portal/[slug]/route.ts`
  - `src/app/api/portal/[slug]/context/route.ts`
  - `src/app/api/portal/[slug]/upload/route.ts`
  - `src/app/api/portal/[slug]/rooms/[roomKey]/route.ts`
- Portal auth gate:
  - `src/components/portal/CustomerPortalAccessGate.tsx`
  - `src/app/api/portal/[slug]/access/route.ts`
  - `src/app/portal/[slug]/page.tsx`
- Invite data model and participant linkage:
  - `participant_invitations`
  - `engagement_participants`

## Key Open Gap

The main remaining product risk is not auth. It is content safety.

The public portal shell now respects published revenue-room state, but room and document reads still need to be forced onto published-safe content. Without that, a signed-in client can still end up seeing draft-era data after publish.

## 5-Hour Execution Plan

### Hour 1: Invite API and Data Contract

**Objective**

Ship the backend invite creation contract so the UI has a real primitive to call.

**Tasks**

- Add `POST /api/engagements/[id]/portal-invites`
- Validate request body:
  - `name`
  - `email`
  - `role`
- Limit roles to:
  - `client_contact`
  - `client_observer`
- Reuse `participant_invitations` instead of inventing a parallel invite table
- Generate invite URL:
  - `/portal/{slug}?invite={token}`
- Decide expiry behavior:
  - default expiry window
  - duplicate invite handling
  - resend behavior on same email
- Return typed payload:
  - `id`
  - `name`
  - `email`
  - `role`
  - `status`
  - `expiresAt`
  - `inviteUrl`
- Add audit event:
  - `portal_invite_created`

**Files likely touched**

- `src/app/api/engagements/[id]/portal-invites/route.ts`
- participant invite helper in `src/lib/portal` or `src/lib/data`

**Deliverable**

A working create-invite API with stable response shape.

**Exit Criteria**

- route creates a valid `participant_invitations` row
- generated URL opens the branded portal gate
- duplicate/invalid input is handled cleanly

### Hour 2: Dashboard Preview Invite UX

**Objective**

Add a top-right invite entry point in the dashboard portal preview without disturbing edit-mode workflow.

**Tasks**

- Add `Invite` button to the dashboard preview top-right area in:
  - `src/components/dashboard/RevenueRoomClientPortal.tsx`
- Only show it when:
  - the portal is in preview mode
  - the portal has a published state or can be published safely
- Build a compact inline modal/slide-over in the same portal visual language
- Include fields:
  - name
  - email
  - role
- Include actions:
  - `Copy invite link`
  - `Send invite`
- Show feedback states:
  - idle
  - loading
  - success
  - validation error
- Keep the interaction lightweight:
  - no route change
  - no separate full-page invite flow for consultants

**Deliverable**

Consultants can create and copy a real invite from the preview shell.

**Exit Criteria**

- clicking `Invite` opens the form
- successful submit returns a valid invite URL
- copied link is usable immediately

### Hour 3: Invite Acceptance and Customer Sign-In Completion

**Objective**

Finish the client-side auth path so the invite URL actually grants participant access after sign-in.

**Tasks**

- Keep canonical invite URL format:
  - `/portal/{slug}?invite={token}`
- In `src/lib/portal/access.ts`, ensure invite resolution:
  - validates token
  - validates expiry
  - validates publication state
  - validates signed-in email matches invite email
- On successful acceptance:
  - create or update `engagement_participants`
  - backfill `user_id` if missing
  - set `joined_at`
  - mark `participant_invitations.accepted_at`
- Keep the branded gate flow in:
  - `CustomerPortalAccessGate.tsx`
  - `portal/[slug]/page.tsx`
- Handle failure cases:
  - expired invite
  - wrong signed-in email
  - revoked invite
  - portal unpublished
- Add audit event:
  - `portal_invite_accepted`

**Deliverable**

An invited client can sign in and access the portal without needing a share token.

**Exit Criteria**

- invited user lands in the portal after sign-in
- wrong-email sign-in is blocked cleanly
- accepted invite cannot be ambiguously reused

### Hour 4: Published-Only Portal and Document Safety

**Objective**

Prevent the public portal from showing live draft room content after publish.

**Tasks**

- Audit all public portal reads still coming from live tables:
  - `engagement_rooms`
  - `engagement_blocks`
  - any file/document source tied to mutable draft state
- Define short-term published-safe rule:
  - revenue-room shell always from published snapshot
  - unsupported live room/document areas hidden or replaced
- Define preferred rule for this pass:
  - create a minimal published room/document snapshot for client-visible content
  - or gate all document reads through a published-only resolver
- Ensure “document preview” means published document preview, not latest draft
- Re-test publish/restore behavior in:
  - `src/lib/portal-state.ts`
  - `src/app/api/engagements/[id]/portal-state/route.ts`

**Deliverable**

Client-visible portal content stays stable until the consultant republishes.

**Exit Criteria**

- change draft copy after publish
- client still sees the old published version
- republish updates what the client sees

### Hour 5: Invite Management, QA, and Hardening

**Objective**

Make the flow operationally usable, not just technically possible.

**Tasks**

- Add invite list/read endpoint for the preview shell
- Show statuses:
  - pending
  - accepted
  - expired
  - revoked
- Add actions:
  - resend
  - revoke
  - copy link again
- Add audit events:
  - `portal_invite_sent`
  - `portal_invite_revoked`
- Run manual QA against these scenarios:
  - published portal + share token
  - published portal + signed-in participant
  - invite token + sign-in
  - expired invite
  - revoked invite
  - wrong-email sign-in
  - publish, then change draft, then verify client still sees published snapshot

**Deliverable**

A usable first-version invite system ready for internal testing or pilot rollout.

**Exit Criteria**

- consultant can create, resend, revoke, and verify invites
- client sees published-safe content only
- no obvious auth or content leakage path remains

## Recommended Build Order

1. Create invite API
2. Add preview-shell `Invite` UI
3. Complete invite acceptance and participant linkage
4. Lock public portal onto published-safe document/content reads
5. Add invite management and run QA

## Risks

- Biggest risk: public portal still reads live room/block/document data after publish
- Duplicate participant creation if email matching is too loose
- Invite UX can look complete even if email delivery is still manual
- Published document handling can sprawl if the scope is not kept to the client-visible subset

## Minimum Viable Cut If Time Slips

If the 5 hours compress badly, the minimum acceptable cut is:

- `POST /portal-invites`
- preview-shell `Invite` button
- copyable invite link
- branded sign-in gate
- invite acceptance that links `engagement_participants`
- published revenue-room shell only
- published-safe suppression of unsupported draft document areas

That version is enough to validate the workflow with real consultants before building resend/revoke polish.

## Final Acceptance Checklist

- Consultant sees `Invite` in the preview shell
- Invite creates a working `/portal/{slug}?invite=...` URL
- Client signs in through branded gate
- Invite links customer to the engagement
- Public portal only resolves published content
- Draft changes stay invisible until republish
- Consultant can view invite status and revoke/resend if needed
