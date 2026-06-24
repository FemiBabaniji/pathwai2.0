# Accelerator Widget Platform

This module is the generic widget-platform front door.

Today it wraps the existing portfolio-era widget manifests, projection
contracts, and portal-builder blocks. New app authors should import from this
folder instead of discovering generic widget behavior through
`src/lib/accelerator/portfolio`.

Long term, generic widget definitions should move here and portfolio should be
only one product-specific consumer.

