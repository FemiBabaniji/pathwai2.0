# Legacy Deprecation Register

This document is generated from the canonical register in `src/lib/portal/legacy-deprecation-register.ts`.
Every legacy public-runtime seam must have telemetry, an owner, a current phase, and an explicit deletion condition.

Telemetry event: `legacy_seam_hit`.
Use `telemetryKey` to segment route redirects, fallbacks, and adapters in logs or dashboards.

## Phase Guide

- `observe`: telemetry is live and the seam is still needed while backfill or migration work drains usage.
- `drain`: the canonical replacement is live; no new callers allowed; remove after a zero-hit window.
- `delete`: there should be no live callers left; remove in the next scheduled cleanup change.

## Register

No active legacy seams remain.
