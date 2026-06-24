# BFN Accelerator Sidebar HTML Reference

This file preserves the user-provided shared sidebar reference for accelerator surfaces.

Implementation note: this sidebar is not directory-only. Use it as the shared accelerator shell for directory-adjacent admin surfaces wherever that shell now appears.

## Reference Summary

- Narrow left rail with near-white background and subtle divider
- Workspace switcher at the top
- Primary navigation:
  - Directory
  - Campaigns
  - Matches
  - Activity
- Saved searches section in the middle
- Settings section separated below
- Compact signed-in account row in the footer

## Visual Direction

- Background: `#FBFBFA`
- Surface hover: `#F1F0EC`
- Text: `#1B1B18`
- Muted text: `#87857C`
- Divider: `rgba(27, 27, 24, 0.08)`
- Active item surface: `#FFFFFF`

## Interaction Summary

- Active nav item should read as a quiet filled row
- Saved searches should route back into the directory with prefilled queries
- The footer should preserve signed-in user awareness
- The shell should be reusable across accelerator pages, not custom to a single screen

## Reference Source

The exact HTML was provided directly in the thread as the canonical design reference for the shared accelerator sidebar.
