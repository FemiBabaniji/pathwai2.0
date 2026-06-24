# Portal Architecture, User Journey, and UX Architecture

This document connects the portal system architecture to the actual user experience Fleets should deliver.

The goal is to make the portal system scalable across many clients and engagements without turning it into a widget-builder or a templating tool that users have to manually maintain.

## Core Framing

The product should not feel like:
- building a page
- editing widgets one by one
- wiring variables manually

The product should feel like:
- configuring a reusable client-facing room
- setting client and engagement context
- previewing the real output
- publishing a trustworthy portal

So the architecture and the UX need to align around one model:

`Template -> Context -> Resolution -> Preview -> Publish`

## Architecture

At a high level, the portal system should have these first-class objects:

### 1. Portal Template

Defines the reusable room structure.

It owns:
- section order
- section visibility rules
- allowed bindings
- default copy
- presentation rules
- publish rules

It should answer:
- what kind of room is this
- what sections exist
- what is configurable
- what is fixed

### 2. Portal Context

Defines the typed data available to the portal.

This should be separated into scopes:
- workspace context
- client context
- engagement context
- computed context
- system context

Examples:
- workspace brand name
- workspace booking link
- client name
- client logo
- client primary contact
- engagement stage
- engagement amount
- engagement next action
- computed progress label

It should answer:
- what is true
- where it came from
- whether it is editable
- whether it is safe to stay live

### 3. Portal Binding

Defines how a field in the portal resolves against context.

Bindings should support:
- direct value binding
- template string binding
- computed binding
- visibility binding

They should answer:
- what this field depends on
- what happens when data is missing
- what fallback applies
- whether the field is live or frozen at publish

### 4. Portal Override

Defines a deliberate exception for one client or one engagement.

Overrides are necessary because real client work is not perfectly uniform.

But overrides must stay controlled.

They should answer:
- what was inherited
- what was overridden
- who changed it
- why this portal differs from the template

### 5. Portal Preview

Defines the rendered portal output before publish.

This must support explicit modes:
- template preview
- client preview
- engagement draft preview
- published preview

Preview is not cosmetic. It is part of the trust system.

### 6. Portal Publication

Defines the client-visible published state.

It should support:
- publish time
- publisher
- frozen fields
- live-bound fields
- publication version
- diff from prior publication

This is where the portal stops being an editor and becomes a governed output.

## High-Level User Experience Model

The user should not think in terms of widget internals.

The visible product model should be:
- Templates
- Clients
- Engagements
- Published portals

Internal mechanisms like widgets, bindings, and computed values should exist, but they should not dominate the UX.

## User Journey

The system should support four main journeys.

### Journey 1: Set the system

User:
- consultant owner
- operations lead
- template admin

Goal:
- define how the firm’s portals work by default

Actions:
- create or select a portal template
- choose sections
- set default language and CTAs
- bind fields to allowed context
- define what freezes on publish
- preview with sample data

Success condition:
- the firm has one or more reusable portal templates that can safely scale

### Journey 2: Set the client

User:
- consultant
- account owner
- operations user

Goal:
- configure reusable client identity and relationship context once

Actions:
- set client name
- upload client logo
- add primary contact
- add contact email and role
- define any client-level defaults

Success condition:
- client identity flows automatically into all relevant portals

### Journey 3: Set the engagement

User:
- engagement lead
- advisor
- operator

Goal:
- configure what is specific to one engagement

Actions:
- choose or confirm template
- confirm stage
- review inherited values
- fix missing values
- apply engagement-specific overrides
- review validation issues
- preview the actual client-facing output

Success condition:
- the engagement portal is complete, accurate, and ready to publish

### Journey 4: Preview and publish

User:
- advisor
- approver
- owner

Goal:
- confirm what the client will actually see

Actions:
- switch between draft and published preview
- inspect missing, stale, or overridden values
- verify live vs frozen behavior
- publish
- later compare current draft vs published output

Success condition:
- the client-visible room is trusted and explainable

## Page-by-Page UX Architecture

The product should expose a clear page system.

### Page 1: Templates

Purpose:
- configure reusable room structures

Primary UI:
- template list
- template detail
- section navigation
- live preview
- right-side configuration panel

Core actions:
- create template
- duplicate template
- edit sections
- bind fields
- preview sample data
- define publish behavior

What users should understand:
- this is the reusable system layer

This page should not ask users to configure client-specific or engagement-specific facts.

### Page 2: Client Settings

Purpose:
- define reusable client identity and contact information

Primary UI:
- client profile card
- logo upload
- contact details
- client-level defaults
- related engagements

Core actions:
- upload logo
- edit client name
- set primary contact
- set client-specific defaults

What users should understand:
- this page controls shared client identity across portals

This page should not feel like a portal editor.

### Page 3: Engagement Setup

Purpose:
- prepare one engagement portal using inherited and overridden data

Primary UI:
- left: section list or stage list
- center: portal preview
- right: context, binding details, overrides, validation

Core actions:
- choose template
- review resolved values
- fill missing data
- add engagement-specific overrides
- switch preview mode

What users should understand:
- this page prepares the actual room for this specific engagement

This is the most important operational page.

### Page 4: Portal Preview

Purpose:
- show the portal exactly as the client sees it

Primary UI:
- bounded portal view
- details drawer on interaction
- optional stage navigation
- clear draft vs published state for internal viewers

Core actions:
- inspect portal output
- open field details
- compare draft and published
- open share/publish actions

What users should understand:
- this is the rendered client room, not the configuration layer

### Page 5: Published Portals

Purpose:
- manage the fleet of live client-facing portals

Primary UI:
- portfolio list
- status filters
- stale/missing validation indicators
- publication date
- template version
- client and engagement identity

Core actions:
- inspect status
- open portal
- identify stale rooms
- identify missing data
- republish

What users should understand:
- this page is for operating many portals at scale

This page is critical if Fleets is going to support hundreds of portals.

## Interaction Principles

The UX should follow these rules:

### 1. Show inheritance clearly

Every important field should communicate whether it is:
- inherited
- overridden
- missing
- frozen
- stale

### 2. Separate context from output

Users should always know whether they are:
- editing source context
- changing a binding
- overriding a resolved field
- viewing the final portal

### 3. Make preview explicit

Preview mode should always state what it is showing:
- sample
- client
- engagement draft
- published

### 4. Keep the portal itself calm

The client-facing room should not look like a builder.

The editor shell can expose configuration, but the portal body should remain a clean room.

### 5. Keep overrides controlled

Overrides are useful, but they should feel exceptional, not casual.

The system should not train users to manually patch every portal.

## What The User Should Feel

When this system is working well, the user should feel:
- I configure this once
- I reuse it safely
- I know what this portal is pulling from
- I can see what is missing
- I trust the preview
- I understand what the client will see
- I can operate many portals without maintaining each one by hand

## Failure Modes To Avoid

Avoid these UX and system traps:
- turning the portal into a raw widget editor
- exposing variable syntax as the main mental model
- mixing client settings, engagement overrides, and template editing into one place
- previews that do not reflect real publish behavior
- silent fallback that hides missing required data
- allowing uncontrolled overrides everywhere
- making the client-facing room feel like a settings screen

## Recommended Next Implementation Step

Build the first version of this system around:

1. a typed portal context registry
2. a portal binding resolver
3. explicit preview modes
4. client settings for identity fields including logo
5. engagement-level override and validation UI

That is the minimum architecture needed to connect scalable portal infrastructure to a usable product experience.
