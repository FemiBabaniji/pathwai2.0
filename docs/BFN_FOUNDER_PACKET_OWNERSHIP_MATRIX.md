# BFN Founder Packet Ownership Matrix

This document defines who owns which BFN founder-profile fields once a founder portal exists, and how the packet merge layer should behave when multiple sources write into the same portal.

## Core Rule

- `Airtable` and `app intake` can create and seed a founder portal.
- The published `acceleratorDataPack` is the runtime object that widgets and renderers read.
- Once a founder has claimed/saved the portal, founder-managed profile fields stop accepting overwrites from Airtable ingestion.
- Program-admin fields can still flow in from Airtable after claim.

## Claim Signal

- A founder is treated as claimed once the portal has a `client_contact` participant with a real `user_id` that matches the founder email stored in the current packet.
- Code: [service.ts](/Users/femiade/CoArray/src/lib/accelerator/update-packet/service.ts)

## Ownership Matrix

| Source | Before founder claim | After founder claim |
| --- | --- | --- |
| `founder_intake` | Can seed founder profile, startup story, program goals, networking, team, and resources | Same behavior; this is mainly a create-time source |
| `accelerator_intake` | Can seed the same founder-facing fields plus cohort on staff-created records | Same behavior; staff-controlled path |
| `airtable_ingestion` | Can seed founder profile, startup story, program goals, networking, team, resources, and cohort | Can update `program.cohort` only; founder-facing fields are locked |
| `founder_portal_update` | Can update founder-facing fields and program goals | Can update founder-facing fields and program goals; cannot change `program.cohort` |
| `portal_upload` | Can add or replace document resources only | Can add or replace document resources only |
| `operator_update` | Can update any packet-backed field | Can update any packet-backed field |

## Founder-Managed Fields

- `founder.*`
- `startup.*`
- `pitch.*`
- `traction.*`
- `networking.*`
- `team.founders`
- `team.members`
- `team.advisors`
- `documents.deck`
- `documents.resources`
- `program.goals`
- `program.milestones`
- `program.challenges`
- `program.successDefinition`
- `program.expectations`

## Admin-Managed Fields

- `program.cohort`
- `fleet.*`
- `branding.*`

## Runtime Wiring

- Ownership policy implementation: [ownership.ts](/Users/femiade/CoArray/src/lib/accelerator/packet/ownership.ts)
- Packet merge enforcement: [build-packet.ts](/Users/femiade/CoArray/src/lib/accelerator/packet/build-packet.ts)
- Claimed-founder detection and source-aware packet rebuild: [service.ts](/Users/femiade/CoArray/src/lib/accelerator/update-packet/service.ts)
- Airtable ingestion source wiring: [route.ts](/Users/femiade/CoArray/src/app/api/intake/founder/airtable/route.ts)
- Public founder intake source wiring: [route.ts](/Users/femiade/CoArray/src/app/api/intake/founder/route.ts)
- Upload source wiring: [route.ts](/Users/femiade/CoArray/src/app/api/engagements/[id]/files/route.ts)

## Practical Effect For BFN

- Accepted founders can be provisioned automatically from intake or Airtable.
- Airtable remains useful for cohort/admin sync.
- Founder-managed networking/profile content stops getting reverted once the founder starts curating their own portal.
- Widgets still read a single packet boundary, so `tenant -> template -> fleet -> portal` stays intact.
