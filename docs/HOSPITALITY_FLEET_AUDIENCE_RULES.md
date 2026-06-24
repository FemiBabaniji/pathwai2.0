# Hospitality Fleet Audience Rules

Status: Active

This document defines the only valid meanings of `template`, `fleet`, and `portal` within the hospitality scope cascade.

## brand

Tenant-wide brand blueprint defaults and locks. Brand fields are template-owned and cannot be overridden at fleet or portal scope.

## audience

Audience cohort policy. Audience fields target the four seeded fleet audiences and may be defined at template scope only when fleet override remains possible.

## lifecycle

Lifecycle structure and per-engagement lifecycle state. Definitions live at template scope; per-engagement lifecycle state lives at portal scope; fleet is not part of this cascade.

## engagement

Single live engagement artifacts and operator work. Engagement fields are portal-owned and never participate in template or fleet override chains.

## property

Read-only engagement-attached property context. Property data is not layered, not stored in the ownership table, and never passed through the scope resolver.

## Audience Set

The only valid fleet audiences are:

- `corporate`
- `owners`
- `investors`
- `cleaners`

These values must stay aligned with the seeded fleet slugs in [supabase/migrations/053_hospitality_fleets.sql](../supabase/migrations/053_hospitality_fleets.sql).
