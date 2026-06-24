# Pilot Test Checklist

## Goal

Validate the landing-page promise against a real workflow:

- one engagement state
- source ingestion from Gmail and Notion
- approval into blocks
- renders updating from the same source of truth

## Setup

- Confirm env vars are set:
  - `GOOGLE_CLIENT_ID`
  - `GOOGLE_CLIENT_SECRET`
  - `NOTION_CLIENT_ID`
  - `NOTION_CLIENT_SECRET`
  - `INTEGRATION_ENCRYPTION_KEY`
  - `NEXT_PUBLIC_APP_URL`
  - `COMPOSIO_API_KEY` if Gmail still uses Composio in your deployment
- Confirm Supabase migration `023_notion_integrations.sql` is applied
- Start the app and sign in with a non-admin user

## Engagement Creation

- Open `/create`
- Confirm a fresh user lands in the create workspace
- Create or open an engagement
- Confirm the engagement loads rooms and empty render surfaces

## Gmail Ingestion

- Connect Gmail
- Add one or more client domains
- Run sync
- Confirm pending queue items appear from email
- Approve one queue item
- Confirm a block appears in the expected room

## Notion Ingestion

- Connect Notion
- Load shared pages/databases
- Select at least one page or database
- Run sync
- Confirm `document` queue items appear
- Approve one queue item
- Confirm a block appears in the expected room

## Block Sync Truth

- Edit or approve a block that changes the engagement state materially
- Confirm the block is visible in the room
- Confirm the same block content is reflected in multiple render previews
- Confirm there is no need to manually update each render separately

## Render Workflow

- Open each surface in Outputs:
  - `Prospect Mode`
  - `Proposal`
  - `Pitch Deck`
  - `Board Summary`
  - `Client Portal`
  - `Handover`
- For each surface:
  - preview render
  - confirm live block content appears
  - publish/share if applicable

## Template Workflow

- Upload a JSON template
- Confirm it appears in template selection
- Upload a PDF template
- Confirm a draft template is created
- Select the uploaded template for at least one surface
- Preview again and confirm the render uses the selected room sequence and structure

## Prospect Mode

- Select `Prospect Mode`
- Apply a proposal/prospect-style template
- Preview the render
- Publish the prospect link
- Open the shared link
- Confirm it reads lighter than a full demo render and is suitable for pre-engagement sharing

## Failure Handling

- Disconnect one integration
- Confirm the UI shows disconnected state
- Reconnect and sync again
- Confirm sync summary and error messaging are visible

## Ship Criteria

- Gmail sync works end-to-end
- Notion sync works end-to-end
- Approved queue items create blocks reliably
- At least three render surfaces preview correctly from the same engagement
- Prospect link can be shared externally
- One uploaded client template works end-to-end
