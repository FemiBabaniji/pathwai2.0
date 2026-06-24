# Incoming HTML Source: Solutions Builder Walkthrough

This document preserves the pasted HTML as a normalized source reference for
implementation. The original HTML is treated as untrusted source material:
structure can be retained, styling is rejected unless mapped through the strict
UI rule pack.

## Source Metadata

- Title: `Solutions builder walkthrough`
- Source kind: static HTML/CSS walkthrough
- Icon system in source: Tabler webfont
- Target icon system: `lucide-react`
- Target UI system: Accelerator workspace primitives
- Wiring instruction: do not wire into the current Solutions route

## Original CSS Tokens To Reject

```text
--bg #FAFAF8 -> Accelerator canvas #FBFBFA
--surface #FFFFFF -> Accelerator surface
--muted #F2F1ED -> Accelerator surfaceMuted #F6F5F2
--hover #EAE9E3 -> Accelerator hover #F1F0EC
--text #1A1A19 -> Accelerator text #1B1B18
--r-lg 12px -> reject above 10px
--r-card 20px -> reject
green/amber/red/blue/purple/coral literals -> map to workspace tones
Tabler icons -> replace with lucide-react
custom table/search/tabs/pills -> replace with workspace primitives
modal/canvas/widget cards -> adapt to drawer/table/settings primitives
```

## Step 1: Solutions Table

```html
<div class="step">
  <span class="step-title">Open the Solutions table</span>
  <div class="app-shell">
    <div class="topbar">Superadmin / Accelerator / Solutions</div>
    <aside class="sidebar">Solutions, Releases, Runs, Tenants, Connectors</aside>
    <main class="content">
      <h1>Solutions</h1>
      <button>New solution</button>
      <div class="tabs">All, Drafts, Published, Running</div>
      <div class="search">Search</div>
      <table>
        <thead>Solution, Tenant, Status, Release, Last run, Freshness</thead>
        <tbody>
          Member portfolio / Northwind LLC / Published / v12
          Client engagement room / Brightwater Advisors / Instantiating / v8
          Portfolio overview / Apex Capital / Published / v7
          Document room / Halsten Wealth / Degraded / v4
        </tbody>
      </table>
    </main>
  </div>
</div>
```

## Step 2: Create Draft

```html
<div class="modal">
  <h3>New solution</h3>
  <input value="Cedar Trust member portfolio" />
  <div class="template-grid">
    Member portfolio, Client engagement, Portfolio overview, Blank
  </div>
  <div>Tenant: Cedar Trust</div>
  <div>Member class: Individual investor</div>
  <button>Create draft</button>
</div>
```

## Step 3: Design Blocks

```html
<div class="builder-split">
  <div class="builder-main">
    <section>Audience: tenant, member class, portal type, object class</section>
    <section>Data sources: Airtable, portal upload, manual edit</section>
    <section>
      Visible blocks:
      Open requests, Portfolio balance, Request throughput,
      Member tasks, Recent documents
    </section>
  </div>
  <aside class="preview">Read-only member preview widgets</aside>
</div>
```

## Step 4: Metric Contracts

```html
<div class="contract-list">
  Source freshness <= 15m
  Projection freshness <= 2m
  Document coverage >= 95%
  Request completion >= 90%
  Citation accuracy >= 90%
  Operator replay rate <= 5%
</div>
```

## Step 5: Release Review

```html
<div class="release-grid">
  <section>Readiness: 5 of 5 checks passing</section>
  <section>Diff summary: v0 draft to v1</section>
  <section>Approvals: Maya Rodriguez approved 14m ago</section>
  <button>Publish release v1</button>
</div>
```

## Step 6: Temporal Run

```html
<div class="run-state">
  Instantiating Cedar Trust member portfolio
  workflow.solution_instantiation
  run_2k9x
</div>
<div class="activity-list">
  load_solution_release done
  validate_connector_bindings done
  bind_release_graph done
  instantiate_portal_solution done
  materialize_initial_projections running
  create_initial_requests pending
  write_solution_run_event pending
  write_metric_snapshot pending
</div>
```

## Step 7: Installed Link

```html
<div class="install-banner">
  Cedar Trust member portfolio is live
  cedar-trust.accelerator.app/portal/member
</div>
<table>
  Cedar Trust member portfolio / Cedar Trust / Installed / v1
</table>
```

## Step 8: Tenant Runtime

```html
<div class="tenant-shell">
  <h1>Good morning, Sarah</h1>
  Open requests: 3
  Balance: $284k
  Request throughput
  My tasks
  Recent documents
</div>
```

