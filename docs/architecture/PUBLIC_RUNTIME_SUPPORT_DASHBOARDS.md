# Public Runtime Support Dashboards

This document is generated from `src/lib/public-runtime/shared/support-dashboards.ts`.
It defines the canonical support dashboards and queries for wrong-family hits, legacy seam hits, redirect counts, descriptor mismatches, and immigration document diagnostics.

## Standard Event Fields

Every public portal support event must carry: `runtimeFamily`, `tenantId`, `portalId`, `actorId`, `resourceId`, `routeFamily`, `canonicalPath`.

## Dashboard Registry

### Wrong-Family Hits

Dashboard id: `wrong_family_hits`

Goal: Show every request that hit the wrong public runtime namespace and where it should have gone instead.

Default window: `24h`

Event filter: `public_portal_family_rejected`

Primary group-by: `routeFamily`, `runtimeFamily`, `canonicalPath`, `tenantId`, `portalId`, `actorId`, `resourceId`, `pathname`, `statusCode`

Example query: `event = "public_portal_family_rejected"`

| Panel | Visualization | Event filter | Breakdown | Goal |
| --- | --- | --- | --- | --- |
| Reject Volume Over Time | `timeseries` | `public_portal_family_rejected` | `routeFamily`, `runtimeFamily`, `statusCode` | Track drift between requested and actual family by hour. |
| Top Wrong-Family Targets | `table` | `public_portal_family_rejected` | `pathname`, `canonicalPath`, `tenantId`, `portalId` | Explain which concrete requests are still hitting the wrong namespace. |

### Legacy Seam Hits

Dashboard id: `legacy_seam_hits`

Goal: Track every live fallback, redirect seam, and compatibility adapter that still serves traffic.

Default window: `7d`

Event filter: `legacy_seam_hit`

Primary group-by: `telemetryKey`, `legacySeamId`, `routeFamily`, `runtimeFamily`, `canonicalPath`, `tenantId`, `portalId`, `actorId`, `resourceId`, `pathname`

Example query: `event = "legacy_seam_hit"`

| Panel | Visualization | Event filter | Breakdown | Goal |
| --- | --- | --- | --- | --- |
| Legacy Hit Volume By Seam | `table` | `legacy_seam_hit` | `legacySeamId`, `telemetryKey`, `routeFamily`, `runtimeFamily` | Show which registered seam still needs traffic drained before deletion. |
| Legacy Hit Paths | `table` | `legacy_seam_hit` | `pathname`, `canonicalPath`, `tenantId`, `portalId` | Give support the original request path and canonical replacement for each seam hit. |

### Redirect Counts

Dashboard id: `redirect_counts`

Goal: Measure shared-boundary redirects that still bounce users from non-canonical page paths to the correct family surface.

Default window: `24h`

Event filter: `public_portal_family_redirect`

Primary group-by: `routeFamily`, `runtimeFamily`, `canonicalPath`, `tenantId`, `portalId`, `actorId`, `resourceId`, `pathname`, `statusCode`

Example query: `event = "public_portal_family_redirect"`

| Panel | Visualization | Event filter | Breakdown | Goal |
| --- | --- | --- | --- | --- |
| Redirect Volume Over Time | `timeseries` | `public_portal_family_redirect` | `routeFamily`, `runtimeFamily` | Track how often the shared page boundary is still correcting old links. |
| Top Redirect Sources | `table` | `public_portal_family_redirect` | `pathname`, `canonicalPath`, `tenantId`, `portalId` | Show which incoming paths still need caller cleanup or communication. |

### Descriptor Mismatches

Dashboard id: `descriptor_mismatches`

Goal: Track requests where persisted runtime metadata disagreed with the parsed current-contract runtime snapshot.

Default window: `7d`

Event filter: `public_portal_descriptor_mismatch`

Primary group-by: `routeFamily`, `runtimeFamily`, `reason`, `canonicalPath`, `tenantId`, `portalId`, `actorId`, `resourceId`, `pathname`, `statusCode`

Example query: `event = "public_portal_descriptor_mismatch"`

| Panel | Visualization | Event filter | Breakdown | Goal |
| --- | --- | --- | --- | --- |
| Mismatch Volume Over Time | `timeseries` | `public_portal_descriptor_mismatch` | `routeFamily`, `runtimeFamily`, `reason` | Show whether persisted runtime metadata drift is still entering the live public load path. |
| Mismatched Runtime Records | `table` | `public_portal_descriptor_mismatch` | `portalId`, `tenantId`, `routeFamily`, `runtimeFamily`, `reason` | Give support and migration operators the exact portal runtime records that need normalization. |

### Document Policy Denials

Dashboard id: `document_policy_denials`

Goal: Show unsafe immigration document access attempts by policy reason so support can explain exactly why a read was blocked.

Default window: `24h`

Event filter: `public_portal_document_access_denied`

Primary group-by: `routeFamily`, `runtimeFamily`, `reason`, `tenantId`, `portalId`, `actorId`, `resourceId`, `canonicalPath`

Example query: `event = "public_portal_document_access_denied" and runtimeFamily = "immigration"`

| Panel | Visualization | Event filter | Breakdown | Goal |
| --- | --- | --- | --- | --- |
| Denials By Reason | `table` | `public_portal_document_access_denied` | `reason`, `tenantId`, `portalId`, `routeFamily` | Separate unsafe states like retention expiry, missing scans, and owner-only enforcement. |
| Denied Resource Paths | `table` | `public_portal_document_access_denied` | `resourceId`, `canonicalPath`, `portalId`, `actorId` | Help support trace exactly which document request path was blocked. |

### Document Processing Failures

Dashboard id: `document_processing_failures`

Goal: Track immigration document processing failures, including replay attempts, from the same public-runtime event stream.

Default window: `7d`

Event filter: `public_portal_document_processed`

Primary group-by: `routeFamily`, `runtimeFamily`, `reason`, `tenantId`, `portalId`, `actorId`, `resourceId`, `jobId`, `replayOfJobId`, `canonicalPath`

Example query: `event = "public_portal_document_processed" and runtimeFamily = "immigration" and reason != null`

| Panel | Visualization | Event filter | Breakdown | Goal |
| --- | --- | --- | --- | --- |
| Failure Volume Over Time | `timeseries` | `public_portal_document_processed` | `runtimeFamily`, `routeFamily` | Show whether failures are coming from user-triggered processing or background worker recovery. |
| Replayable Failure Queue | `table` | `public_portal_document_processed` | `jobId`, `replayOfJobId`, `reason`, `portalId` | Expose which failed processing runs are first attempts versus replays. |

### Document Latency Breaches

Dashboard id: `document_latency_breaches`

Goal: Measure immigration document actions that exceeded their access, upload, or processing budgets.

Default window: `24h`

Event filter: `public_portal_document_access_granted`, `public_portal_document_uploaded`, `public_portal_document_processed`

Primary group-by: `routeFamily`, `runtimeFamily`, `operation`, `budgetStatus`, `tenantId`, `portalId`, `actorId`, `resourceId`, `canonicalPath`

Example query: `budgetStatus = "breached" and runtimeFamily = "immigration"`

| Panel | Visualization | Event filter | Breakdown | Goal |
| --- | --- | --- | --- | --- |
| Breaches By Operation | `timeseries` | `public_portal_document_access_granted`, `public_portal_document_uploaded`, `public_portal_document_processed` | `operation`, `routeFamily` | Tell whether the budget problem is access, upload, or background processing. |
| Slowest Runtime Paths | `table` | `public_portal_document_access_granted`, `public_portal_document_uploaded`, `public_portal_document_processed` | `resourceId`, `canonicalPath`, `portalId`, `operation` | Give support the exact document path and operation class behind slow requests. |
