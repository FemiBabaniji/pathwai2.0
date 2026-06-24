# Portal Editor Product Brief

This document explains the portal editor in product terms so the team is clear on:

- what the portal editor is today
- what it needs to do in V1
- what product decisions are still required
- what should explicitly wait until after V1

## TL;DR

The canonical portal editor for V1 is the engagement-level builder used in the portal preview flow.

It is:

- a single-engagement editor
- a draft/live preview and publish flow
- a stage-based room builder
- a widget-based client surface with an embedded action checklist

It is not yet:

- a reusable template system
- a full context and binding engine
- a generic CMS
- a marketplace of arbitrary widgets

Product should treat V1 as:

`edit one engagement portal -> preview it -> publish it -> share it -> let the client respond`

Not:

`design a universal portal platform before customer one`

## What The Portal Editor Is Today

Today, the real portal editor is the builder used for a specific engagement.

The editor lets an operator:

- open one engagement
- see the client-facing portal draft
- edit stage content and presentation
- add, remove, and reorder widgets
- configure client-facing action steps
- preview live vs draft
- publish the portal
- share or invite the client into it

Under the hood, the editor is managing:

- a draft portal state
- a published portal state
- a stage-based widget layout
- presentation overrides like workspace/client naming and labels
- client-edit rooms for uploads and written responses

That means the real product object is currently:

`Engagement Portal`

not:

`Portal Template`

and not:

`Generic Widget Studio`

## What Product Should Assume For V1

For V1, product should assume the portal editor exists to help an operator deliver a polished client-facing deal room or delivery room for one live engagement.

The editor needs to support seven practical jobs:

1. Let the operator shape what the client sees right now.
2. Keep the portal aligned to the engagement stage.
3. Let the operator define the next actions the client should take.
4. Let the client respond inside the portal with files or written context.
5. Let the operator compare draft vs published state.
6. Let the operator publish safely.
7. Let the team share the portal without leaving the engagement workflow.

That is enough to support the Sarah-style flow:

- room exists
- portal looks client-ready
- proposal or delivery context is visible
- client can upload or reply
- operator can publish and share

## What Product Should Not Assume For V1

There are several things the docs describe that are still future-state architecture, not current product truth.

Product should not assume V1 includes:

- a first-class template library with inheritance and override management
- structured field bindings with typed context scopes
- live/frozen field controls at the field level
- reusable page-level composition across many portal types
- a full multi-object model of template, context, binding, override, publication version, and diff history
- a separate action engine independent from widgets

Those are valid V2 directions, but they are not the current runtime.

## The Core Product Model For V1

If product needs a simple mental model, use this:

### 1. Engagement Portal

The client-facing surface for one engagement.

It has:

- a draft version
- a published version
- a current stage
- a share state

### 2. Stage

The portal changes by stage.

Current stages are effectively:

- discovery
- recommendation
- decision
- delivery

Each stage has:

- default structure
- default copy
- stage-appropriate widgets
- stage-appropriate actions

### 3. Widget

A client-facing content block.

In the current V1 builder, the important widget families are:

- summary
- next steps
- documents
- FAQ
- timeline
- payment
- updates
- data grid
- action registry

These are not infinitely flexible. That is acceptable for V1.

### 4. Action Registry

This is the most important special widget in the current editor.

It lets the operator configure client actions such as:

- open a room section
- upload a file
- submit a written response
- open an external link

This is the current product version of the “mutual action plan.”

### 5. Publish

Publishing means:

- the current draft becomes the client-visible published portal
- client-visible rooms are snapshotted for publication
- the public portal resolves from that published state

### 6. Client Contribution

The portal is not just read-only.

Clients can currently contribute by:

- uploading files
- submitting text responses

Those contributions need to feel like part of the portal workflow, not like a separate internal room model.

## What The Portal Editor Must Let The User Do

From a product perspective, the canonical portal editor needs to support the following flows cleanly.

### Draft Editing

The operator must be able to:

- edit portal presentation
- edit widget copy
- add or remove widgets
- reorder widgets
- change stage defaults when needed
- configure the action checklist

### Preview

The operator must be able to:

- preview the draft state
- preview the published/live state
- understand whether they are editing draft or looking at live

### Publish And Restore

The operator must be able to:

- publish the current draft
- know when the portal has been published
- restore draft from the last published state if needed

### Client Interaction

The operator must be able to configure:

- what the client should do next
- where uploads should go
- where written responses should go
- what section a given CTA opens

The client must be able to:

- open the published portal
- review the current portal state
- complete the requested actions

## Product Decisions Still Needed

These are the main questions product still needs to answer.

### 1. What Is Editable Versus Derived?

For each widget area, product should decide:

- what is manually edited
- what is generated from engagement state
- what is suggested by the system but requires approval

Without this, the editor becomes muddy and unpredictable.

### 2. What Freezes On Publish?

Product should define the V1 rule for:

- what stays live after publish
- what is frozen into the published view
- what client contributions can appear after publish

The current system already supports a hybrid model. Product should make that explicit.

### 3. What Is The Canonical Entry Point?

Product should decide that portal editing lives in one place.

Recommended V1 answer:

- engagement portal preview/editor is canonical
- other surfaces may link to it
- other surfaces should not run their own editor logic

### 4. How Much Template Behavior Exists In V1?

Recommended V1 answer:

- stage defaults exist
- use-case presets exist
- presentation defaults exist
- true reusable template authoring is deferred

This keeps V1 small and honest.

### 5. What Is The Product Language?

Product should settle the user-facing language around:

- portal
- room
- stage
- next steps
- action plan
- publish
- live

Recommendation:

- externally: “portal”
- internally: rooms can remain an implementation detail
- product UI should not make users think in database/storage concepts

## What Was Just Fixed

The old portal editor has been removed from live mounts and the shared portal-state write path has been hardened.

This matters because:

- there were two different portal editors active in the product
- the older one could overwrite newer revenue-room portal state
- product now has one practical editor path to treat as canonical

So product planning should proceed as if:

- the legacy editor is deprecated
- the revenue-room portal builder is the V1 editor

## Recommended V1 Acceptance Criteria

Product should consider the portal editor “good enough for V1” when all of the following are true:

1. There is one canonical place to edit an engagement portal.
2. Draft editing is reliable and autosave does not destroy other portal fields.
3. Operators can configure the client-facing action checklist.
4. Clients can complete file and text submissions from the published portal.
5. Draft vs live state is understandable.
6. Publish and restore both work.
7. Sharing/invite flow works from the published portal.

If those seven are true, the portal editor is ready to support early clients.

## What Should Wait Until After V1

These are good follow-on projects, but they should not block shipping:

- reusable portal template authoring
- typed context and binding system
- per-field freeze/live controls
- first-class action objects outside widget config
- richer publication history and diffing
- broader widget taxonomy cleanup
- deletion of all remaining legacy editor code

## Product Summary

The portal editor is not a blank-page designer.

It is a guided engagement portal builder that lets a team:

- shape the client-facing room
- keep it aligned to the engagement stage
- define what the client should do next
- publish it safely
- keep the deal or delivery process moving inside one shared surface

That is the product to ship now.
