# Consultant Use Case Matrix

## Purpose

This document maps 10 consultant-led use cases to the room stages, widget stack, and publish model that a relationship workspace should support.

The goal is not to create 10 separate portal products. The goal is to define one room engine that renders the right blocks by use case and stage.

## Core Principle

Each room should be managed as a rendered relationship workspace, not as a loose widget board.

The stable room jobs are:

- orient the client
- summarize the current situation
- show what is needed next
- expose relevant documents and resources
- align stakeholders
- support approval and start
- preserve continuity into delivery

## Universal Widget Families

These widget families should be reusable across most consultant rooms:

- `client_summary_header`
- `consultation_summary`
- `next_steps`
- `documents`
- `free_resource_shelf`
- `proof_library`
- `faq`
- `payment`
- `timeline`
- `delivery_dashboard`
- `required_documents`
- `pathway_under_review`
- `financial_snapshot`
- `priorities`
- `proposed_workstreams`
- `stakeholder_map`

## Use Case Matrix

| Consultant type | Main room job | Typical stages | Core widgets | Specialized widgets | Primary source inputs | Suggested publish mode |
|---|---|---|---|---|---|---|
| Immigration lawyer | Turn intake and consultation into a client-safe case orientation room | `consultation` -> `pathway_review` -> `engagement_decision` -> `matter_active` | `consultation_summary`, `next_steps`, `documents`, `free_resource_shelf`, `payment` | `pathway_under_review`, `required_documents`, `faq` | intake forms, consultation notes, call transcripts, follow-up email, uploaded records, billing/contracts | review legal analysis and pathway framing; auto-publish status, documents, simple next steps |
| Family / estate lawyer | Help the client understand the matter, required records, and next legal step | `intake` -> `matter_review` -> `retainer_decision` -> `active_matter` | `client_summary_header`, `next_steps`, `documents`, `payment` | `required_documents`, `stakeholder_map`, `faq` | meeting notes, intake questionnaires, family structure notes, uploaded legal docs, email | review legal conclusions and risk framing; auto-publish logistics and document status |
| Fractional CFO | Turn discovery into a diagnosis, commercial recommendation, and delivery workspace | `discovery` -> `diagnosis` -> `proposal` -> `delivery` | `client_summary_header`, `financial_snapshot`, `priorities`, `next_steps`, `payment` | `proposed_workstreams`, `proof_library`, `delivery_dashboard` | discovery calls, CRM, spreadsheets, finance uploads, proposal docs, email, billing | review diagnosis, pricing, and recommendations; auto-publish missing items, updates, and resource matches |
| Management consultant | Explain the business situation, the recommended work, and the decision path | `intake` -> `assessment` -> `recommendation` -> `kickoff` | `client_summary_header`, `priorities`, `next_steps`, `documents`, `payment` | `proposed_workstreams`, `proof_library`, `timeline` | meetings, briefs, CRM, workplans, decks, email, contracts | review recommendations and scope language; auto-publish progress, docs, and scheduling |
| Operations consultant | Organize process issues, requested inputs, and implementation sequence | `discovery` -> `process_review` -> `implementation_plan` -> `execution` | `client_summary_header`, `next_steps`, `documents`, `timeline`, `delivery_dashboard` | `priorities`, `proposed_workstreams`, `required_documents` | workshop notes, SOPs, process maps, uploaded docs, tasks, calendar | review operational diagnosis; auto-publish task movement, milestones, and file shelves |
| Revenue operations consultant | Coordinate stakeholders around pipeline, tooling, and go-live work | `audit` -> `gap_analysis` -> `plan` -> `rollout` | `client_summary_header`, `priorities`, `next_steps`, `documents`, `delivery_dashboard` | `stakeholder_map`, `proposed_workstreams`, `proof_library` | CRM data, sales calls, RevOps docs, email threads, project tasks, dashboards | review system recommendations and KPI framing; auto-publish tasks, docs, and milestone updates |
| Marketing consultant / agency strategist | Move from briefing to campaign plan with clear assets and approvals | `briefing` -> `audit` -> `proposal` -> `campaign_active` | `client_summary_header`, `next_steps`, `documents`, `proof_library`, `payment` | `free_resource_shelf`, `timeline`, `stakeholder_map` | kickoff calls, briefs, analytics exports, brand docs, email, contracts, billing | review strategic recommendations and claims; auto-publish assets, feedback requests, and progress |
| HR / people consultant | Align leadership on people issues, policy inputs, and rollout steps | `intake` -> `assessment` -> `program_recommendation` -> `implementation` | `client_summary_header`, `next_steps`, `documents`, `timeline`, `delivery_dashboard` | `stakeholder_map`, `required_documents`, `faq` | interviews, HR forms, org charts, policy docs, email, task systems | review sensitive people/risk interpretation; auto-publish checklists, schedules, and approved resources |
| Grant / proposal consultant | Orient the client around eligibility, missing materials, and submission path | `eligibility_review` -> `application_plan` -> `submission_prep` -> `active_submission` | `consultation_summary`, `next_steps`, `required_documents`, `documents`, `timeline` | `free_resource_shelf`, `faq`, `payment` | intake forms, opportunity criteria, client docs, notes, calendar deadlines, email | review eligibility and win-strategy statements; auto-publish missing items, deadlines, and file status |
| Executive coach / leadership advisor | Create a private client-safe room that tracks goals, reflections, and next actions | `intake` -> `goal_setting` -> `engagement_active` -> `review_cycle` | `client_summary_header`, `next_steps`, `documents`, `timeline`, `delivery_dashboard` | `free_resource_shelf`, `faq`, `stakeholder_map` | intake forms, session notes, journals, calendar, email, worksheets | review coaching summaries and sensitive reflections; auto-publish session dates, worksheets, and simple next steps |

## Widget Recommendations By Room Job

| Room job | Recommended widgets | Why it matters |
|---|---|---|
| Orient the client after a call | `consultation_summary`, `client_summary_header` | Gives the client a clean recap of the situation, current objective, and next move |
| Show what is needed from the client | `next_steps`, `required_documents` | Keeps momentum by clarifying exactly what the client owes and by when |
| Expose the relevant assets | `documents`, `proof_library`, `free_resource_shelf` | Separates matter-specific files from trust-building educational assets |
| Support stakeholder alignment | `stakeholder_map`, `next_steps`, `timeline` | Helps multiple decision makers stay coordinated in one shared room |
| Move to commercial approval | `payment`, `documents`, `faq` | Keeps pricing, agreement, and objection-handling in the same workspace |
| Continue after close | `delivery_dashboard`, `timeline`, `documents` | Preserves continuity from pre-sale or assessment into delivery |

## Auto-Render Guidance

### Good candidates for auto-render

- document shelf changes
- next meeting or milestone
- checklist progress
- uploaded file status
- free resources matched by topic
- low-risk summary refreshes based on approved state

### Usually require review before publish

- legal recommendations
- immigration pathway framing
- financial diagnosis
- strategic recommendations
- commercial language
- risk interpretation
- compliance conclusions

## Room Design Pattern By Stage

Across most consultant types, the room should converge on this structure:

### Early stage

- `consultation_summary` or `client_summary_header`
- `next_steps`
- `free_resource_shelf`

### Mid stage

- `client_summary_header`
- `priorities` or domain diagnosis widget
- `documents`
- `next_steps`
- `proof_library`

### Decision stage

- `client_summary_header`
- `documents`
- `faq`
- `payment`

### Active delivery stage

- `delivery_dashboard`
- `next_steps`
- `documents`
- `timeline`

## Implementation Notes

Each widget family should use a strict schema rather than a generic content editor. For example:

- `consultation_summary`
  - `summary`
  - `assessment`
  - `missing_items[]`
  - `next_steps[]`
  - `status`
- `next_steps`
  - `items[]`
  - `owner`
  - `due`
  - `waiting_on`
- `payment`
  - `price`
  - `invoice_status`
  - `agreement_status`
  - `primary_cta`
- `free_resource_shelf`
  - `intro`
  - `resources[]`
  - `sales_bridge`
  - `actions`

## Product Read

The durable product idea is:

- one room link
- stage-aware rendering
- structured source ingestion
- client-safe summaries
- mutual action plan continuity
- seamless movement from pre-sale or intake into delivery

That means the system should be positioned as a room engine that turns meetings, emails, CRM data, files, and tasks into structured workspaces for consultant-led relationships.
