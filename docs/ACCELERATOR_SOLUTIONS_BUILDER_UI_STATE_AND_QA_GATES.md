# Solutions Builder UI State And QA Gates

## Principle

The UI cannot invent confidence. Every status, count, metric, and action state
must come from durable data or display an explicit unknown state.

## Allowed State Labels

Use only:

```text
draft
ready
blocked
publishing
published
instantiated
warning
failed
rolled_back
unknown
not configured
not run
```

## Forbidden Labels

Forbidden unless backed by persisted evidence and approved by product review:

```text
passed
complete
live
connected
synced
verified
production ready
done
healthy
```

Use `ready`, `published`, `instantiated`, or `not run` instead.

## Evidence Rules

Visible status must map to at least one:

- solution draft record
- solution release record
- metric contract record
- connector binding record
- primitive run record
- workflow run record
- workflow event
- runtime snapshot
- lineage timeline
- projection status
- source event
- explicit unknown fallback

If no evidence exists, the UI says `unknown`, `not configured`, or `not run`.

## Readiness Rules

Publish readiness requires:

- tenant binding exists
- object class selected
- at least one source binding exists
- source mapping hash exists
- block list exists
- all required blocks have projection bindings
- metric contracts exist
- permissions policy exists
- preview run completed
- rollback pointer is resolved or explicitly null

Publish button stays disabled until every required row is satisfied.

## Action Rules

Required confirmations:

- publish
- roll back
- replay failed run
- rotate connector binding
- delete draft
- clone template into another tenant

Action disabled reasons:

- missing tenant binding
- missing source binding
- preview not run
- failed readiness row
- permission denied
- workflow still running
- release already current

No disabled action may appear without reason text or tooltip.

## Accessibility Gates

Required:

- icon-only buttons have `title` or `aria-label`
- row selection is keyboard reachable
- drawer focus enters on open and returns on close
- status is not color-only
- tables have column labels
- search has accessible label
- destructive confirmations are keyboard reachable
- text does not overlap or clip at `375px`, `768px`, and `1440px`

## Browser Screenshot Gates

Run browser checks for:

- internal Solutions table
- selected solution detail drawer
- Solution detail page with right readiness rail
- Blocks editor table
- Release evidence drawer
- Run failure drawer
- tenant runtime Solutions page

Viewports:

```text
375x812
768x1024
1440x900
```

Each screenshot must pass:

- no text overlap
- no horizontal page overflow except intended table scroll
- sticky bars visible
- selected row state visible
- drawer width correct
- primary action visible
- status labels readable
- no nested card visual stack

## Static Gates

Every PR must pass:

```text
wc -l changed files
rg "from .*Solutions.*Builder" tenant runtime route
rg "passed|production ready|synced|verified|healthy" changed UI files
rg "#[0-9A-Fa-f]{3,8}" changed UI files
rg "rounded-\\[(1[1-9]|[2-9][0-9])px\\]" changed UI files
```

Rules:

- no file over 350 lines
- no tenant runtime import of builder edit components
- no forbidden status language
- no new hex colors outside token file
- no radius above `10px`

## Unit Gates

Required tests:

- table state filters rows by tab and search
- selected row resolves from filtered rows
- tenant runtime model excludes builder controls
- release readiness disables publish when evidence is missing
- failed workflow event opens replay drawer model
- unknown evidence renders unknown state

## Visual Review Checklist

Reviewer must reject if:

- the page has a hero
- there is a card grid where a table should exist
- there is a fake status
- controls feel larger than Accelerator workspace controls
- a new color appears without token approval
- spacing uses arbitrary values
- a drawer looks like a modal
- tenant runtime looks like an editor
- the UI hides evidence behind vague copy

## Implementation Order

Build in this order:

1. table model and state helpers
2. internal Solutions table
3. detail drawer
4. readiness list
5. release panel
6. runs table
7. failure drawer
8. tenant runtime read-only page

Do not start drag controls before this sequence is complete.
