# Day In The Life of an FDE Using Artefact

## Framing

An FDE does not primarily use Artefact to monitor a live system all day. They use Artefact to set up, shape, and operationalize a client workflow so that the right inputs are captured, the right logic is applied, and the right outputs are produced.

Their work is closer to designing a working consultation system than managing a project board.

The real job is:

- understand how the client work actually happens
- decide what the system should pay attention to
- define how AI should interpret and transform inputs
- structure the workflow so it can be used by humans in practice
- configure outputs that fit different audiences and moments
- make the system robust enough that it continues to work after handoff

---

## A Full Day: Setup-Centered FDE Workflow

## 1. Morning: Understand the Client's Operating Reality

The FDE starts with the client workflow, not the product.

Before touching configuration, they need to answer:

- What is the client actually trying to accomplish?
- What kind of consultation is this?
- What decisions recur in this workflow?
- What work currently happens in meetings, inboxes, docs, chats, and spreadsheets?
- Where does confusion, delay, or rework usually come from?
- What information must persist over time?
- Which stakeholders need visibility, and at what level?
- What outputs make the workflow feel real and useful to the client?

At this stage, the FDE is mapping reality, not features.

### Example questions they ask

- Is this engagement mostly diagnostic, strategic, operational, or implementation-heavy?
- Is the client trying to coordinate people, preserve decisions, track execution, or produce recurring summaries?
- What gets lost today?
- What gets relitigated?
- What decisions need evidence later?
- What internal knowledge should never leak to external stakeholders?
- What outputs are currently rebuilt manually every week?

### What the FDE is trying to identify

- the core unit of work
- the decision points
- the workflow stages
- the evidence sources
- the trust boundaries
- the output requirements
- the failure points

If they get this wrong, the system will be elegant but useless.

---

## 2. Define the System Boundary

Before configuring inputs or prompts, the FDE decides what this system is and is not responsible for.

This matters because a consultation system becomes unusable if it tries to absorb everything.

### The FDE defines

- what belongs inside Artefact
- what remains external
- what should be referenced but not copied
- what becomes canonical state
- what is just supporting evidence

### Typical decisions

- Meeting transcripts may enter as evidence, but not as canonical truth.
- Signed approvals may be canonical.
- Internal working notes may be captured, but held in consultant-only rooms.
- CRM data may stay in the CRM and only sync selected fields.
- A project tracker may remain the execution system while Artefact becomes the decision and context system.

### Why this matters

Without clear boundaries:

- the system becomes cluttered
- important state is buried in noise
- users stop trusting what matters most
- AI behavior gets confused because everything looks equally important

The FDE is deciding what kind of system they are building:

- a decision memory system
- a consultation delivery system
- a trust and visibility system
- a reporting and render system
- or a combined workflow layer

Usually it is some combination, but the priorities need to be explicit.

---

## 3. Design the Input Model

Inputs are one of the highest-leverage parts of the setup. If the wrong things enter the system, everything downstream degrades.

The FDE has to decide not only which sources are connected, but how each source should be interpreted.

## Input source categories

### Human conversation inputs

- Zoom transcripts
- meeting notes
- workshop notes
- interview transcripts
- voice memos
- live facilitation notes

### Written communication inputs

- email threads
- Slack channels
- Teams messages
- WhatsApp exports
- forwarded messages
- comments on shared documents

### Document inputs

- statements of work
- proposals
- decks
- reports
- briefs
- policies
- operating docs
- SOPs
- contracts

### Structured system inputs

- CRM records
- project tracker items
- spreadsheets
- tickets
- forms
- application records
- survey data
- databases

### Manual inputs

- consultant notes
- stakeholder observations
- informal risk flags
- strategic hypotheses
- annotations
- room-level edits

---

## 4. Decide Source Trust and Source Role

Not all inputs should be treated equally. An FDE has to assign each source a role in the system.

For each source, they ask:

- Is this evidence, instruction, or truth?
- Is it noisy or high-signal?
- Is it authoritative?
- Is it complete or partial?
- Is it stable or likely to change?
- Can it trigger writes, or only suggestions?
- Should it be read broadly or narrowly?

## Example source-role distinctions

### Zoom transcript

Use for:

- detecting candidate decisions
- capturing participant language
- surfacing action items
- identifying tensions or unresolved questions

Do not use as:

- automatic canonical truth without review

### Signed SOW

Use for:

- scope baseline
- dates
- terms
- explicit deliverable boundaries

This may be:

- authoritative for contractual structure

### Slack thread

Use for:

- surfacing approvals
- identifying blockers
- detecting scope drift
- catching client questions

Be careful:

- many Slack messages are conversational noise, not durable state

### Internal note

Use for:

- preserving consultant interpretation
- holding sensitive context
- tracking political risk
- capturing hypotheses

Do not use as:

- client-visible truth unless intentionally promoted

---

## 5. Define What the System Must Capture

This is where the FDE moves from raw inputs to operational objects.

The system should not just store content. It should capture meaningful units that matter for consultation.

## Common object types an FDE may configure

- decisions
- recommendations
- action items
- risks
- blockers
- assumptions
- stakeholder positions
- approvals
- objections
- scope changes
- milestones
- deliverables
- outcomes
- supporting evidence
- unresolved questions
- implementation tasks
- dependencies
- compliance events
- review checkpoints

The FDE has to decide which of these are first-class in this client system.

### Example

For a strategy engagement, the important objects may be:

- decisions
- assumptions
- research findings
- recommendations
- deliverables
- stakeholder tensions
- scope changes

For an implementation workflow, the important objects may be:

- blockers
- dependencies
- milestones
- approvals
- escalations
- handoff items
- status summaries

For a board reporting workflow, the important objects may be:

- metrics
- narrative updates
- changes since last report
- flagged risks
- decisions requiring approval

The key principle is that the system should reflect the logic of the consultation, not a generic content bucket.

---

## 6. Configure the System Structure

Once the FDE knows what matters, they define the structure in Artefact.

This includes:

- rooms or sections
- workflow stages
- visibility rules
- block/object types
- naming conventions
- sequencing
- relationship between internal and external views

## Structural questions the FDE answers

- What top-level spaces does this workflow need?
- What should be visible to the client?
- What should remain internal?
- What should be chronologically organized versus thematically organized?
- What needs a dedicated room versus a typed block inside another room?
- What are the stages of progression?
- What changes when the engagement moves from one phase to another?

## Example room design for a client consultation system

- `Scope & Objectives`
- `Discovery / Evidence`
- `Decisions`
- `Recommendations`
- `Deliverables`
- `Risks & Dependencies`
- `Implementation`
- `Outcomes`
- `Internal Notes`
- `Documents`

But the FDE should not create rooms because they sound complete. They should create only the spaces that make the workflow easier to run.

### Good structure feels like

- obvious
- low-friction
- easy to explain
- aligned with the client's actual operating rhythm
- stable enough to persist
- flexible enough to adapt

### Bad structure feels like

- over-designed
- academic
- generic
- redundant
- difficult to navigate
- difficult to populate consistently

---

## 7. Design Trust Boundaries

This is critical for consultation.

The FDE must decide what different parties can see and what they must not see.

This is not just a permissions task. It is part of the consultation model.

## Typical audiences

- FDE / consultant
- internal delivery team
- client working team
- client executive team
- external reviewer
- future operator
- prospect viewing a demo render

## Typical trust layers

- internal-only diagnostic thinking
- internal delivery coordination
- client-readable engagement memory
- client-editable collaboration space
- externally shareable summary or masked demo

## Questions the FDE has to answer

- Which notes are sensitive?
- Which stakeholder observations should remain private?
- Which decisions need client visibility?
- Which evidence is useful internally but inappropriate externally?
- Which outputs should executives see versus operators?
- Can the client edit, comment, or only read?
- What should be maskable at render time?

If this layer is weak, the system becomes dangerous. If it is too strict, the system becomes sterile and unhelpful.

---

## 8. Design Prompt Behavior

This is where many systems fail.

The FDE should not think about prompts as isolated strings. They should think about prompts as operational behavior rules inside a workflow.

The question is not "What prompt should I write?"
The question is "How should the system behave when this kind of input enters this kind of workflow?"

## Prompt behavior design includes

- what context the model reads
- what objects it is allowed to extract
- what it should ignore
- what level of evidence is required
- how conservative it should be
- what tone outputs should use
- whether it can summarize, classify, infer, or recommend
- how it should handle ambiguity
- when it should abstain
- what format it should write back in

---

## 9. Prompt Layers an FDE Usually Needs

A strong consultation system usually has multiple prompt layers.

## Global system layer

Defines non-negotiable behavior across the system.

Examples:

- preserve auditability
- do not invent commitments
- distinguish evidence from inference
- preserve attribution
- do not expose internal notes in client-facing contexts
- prefer explicitness over fluency when confidence is low

## Workflow layer

Defines behavior for a particular workflow.

Examples:

- in stakeholder interviews, prioritize decision signals, objections, and recurring themes
- in implementation updates, identify blockers, ownership gaps, and timeline risk
- in board summary generation, compress aggressively and foreground business impact

## Input-type layer

Defines behavior by source type.

Examples:

- for transcripts, extract only decisions with clear support
- for emails, capture approvals only when explicit
- for Slack, detect likely risks and scope questions, but downgrade casual phrasing

## Room or object layer

Defines how content should land in a specific area.

Examples:

- `Decisions` room requires title, rationale, participants, date, source
- `Risks` room requires severity, owner, mitigation, source
- `Outcomes` room requires measurable effect or stated evidence
- `Internal Notes` may allow hypothesis and interpretation

## Render layer

Defines how outputs should be phrased for audience and purpose.

Examples:

- executive summary should use concise, non-technical language
- handoff document should preserve chronology and traceability
- client portal copy should be clear, stable, and confidence-weighted
- demo render should apply masks and remove identifying specifics

---

## 10. Decide What the Model Is Allowed to Infer

This is a major consultation quality issue.

Many failures happen because the system is too eager to convert weak signals into strong statements.

The FDE has to specify the line between:

- extraction
- interpretation
- inference
- recommendation
- speculation

## Example distinctions

### Safe extraction

"Client approved Option B in the March 3 meeting."

If explicitly stated in transcript:

- acceptable

### Moderate interpretation

"Client concern appears to center on implementation complexity."

If supported by repeated comments:

- maybe acceptable as a note
- not acceptable as a formal decision

### Risky inference

"Client is likely to reduce budget next quarter."

If not directly supported:

- should not become canonical state

The FDE has to define these thresholds because consultation systems need trust more than creativity.

---

## 11. Set Confidence and Review Policies

Effective systems do not automate everything equally.

The FDE decides what happens automatically, what becomes a suggestion, and what requires explicit approval.

## Example review policy categories

### High-risk items

Usually require review:

- approvals
- contractual changes
- scope shifts
- financial implications
- executive decisions
- public-facing outputs
- sensitive stakeholder claims

### Medium-risk items

Often suggestion-first:

- action item extraction
- meeting summaries
- risk flags
- recommendation drafts
- issue clustering

### Lower-risk items

May be more automated:

- tagging
- room routing
- draft notes
- chronology updates
- metadata enrichment

## Review policy questions

- What happens when confidence is low?
- Can the system create a pending candidate?
- What evidence should be attached?
- Can users see source excerpts?
- Can the system suggest merge versus create-new?
- Who is the approver?
- What happens if two inputs conflict?

This is core system design, not UI garnish.

---

## 12. Handle Ambiguity, Conflict, and Exception Cases

Consultation work is full of ambiguity.

A strong FDE anticipates edge cases during setup.

## Common ambiguity scenarios

- a client sounds supportive but does not explicitly approve
- two stakeholders express conflicting directions
- a Slack message contradicts a meeting decision
- a document changes the interpretation of previous scope
- an action item has no owner
- a recommendation is discussed but not adopted
- the client language is vague or politically softened

The FDE has to define how the system behaves in these cases.

## Possible system behaviors

- create an unresolved question instead of a decision
- flag conflict between sources
- route item to internal review
- append context without mutating canonical state
- preserve both positions and mark status as unresolved
- require human assignment of owner or deadline

This is where the difference between a toy AI workflow and a real consultation system becomes obvious.

---

## 13. Design the Render System

Renders are not just outputs. They are the interfaces through which different people experience the underlying state.

The FDE should design renders based on audience, purpose, timing, and trust level.

## Common render types

- live client portal
- weekly status update
- executive briefing
- board summary
- workstream snapshot
- implementation tracker
- handoff document
- decision log
- post-engagement case study source
- masked demo render
- internal strategist view

## For each render, the FDE defines

- audience
- purpose
- cadence
- included rooms or objects
- ordering
- level of detail
- tone
- formatting expectations
- hidden content
- mask rules
- whether it is live or pinned to a revision

## Example render considerations

### Client portal

Needs:

- clarity
- confidence
- stable structure
- visible progress
- no confusing internal noise

### Executive briefing

Needs:

- compression
- headline decisions
- top risks
- business impact
- minimal operational detail

### Handoff document

Needs:

- chronology
- context preservation
- open items
- rationale trail
- ownership continuity

### Demo render

Needs:

- masking
- polished structure
- representative value
- no sensitive leakage
- enough realism to sell the workflow

---

## 14. Configure Prompt-to-Render Continuity

This is a subtle but important FDE job.

The output quality of renders depends on how the system captures state upstream.

If prompts extract vague or bloated content, renders will be vague or bloated.
If prompts fail to preserve rationale, renders will show conclusions without explanation.
If prompts do not distinguish internal and external content, renders will be unsafe.

So the FDE has to make sure that the object model, prompt logic, and render logic all align.

## Good continuity looks like

- inputs produce structured, typed objects
- typed objects preserve source and attribution
- rooms organize those objects coherently
- render configs know what to surface and what to suppress
- audience-specific prompts translate state into useful language without changing the underlying meaning

## Bad continuity looks like

- inputs dump giant notes
- prompts over-summarize
- rooms become content graveyards
- renders require manual cleanup every time
- users stop trusting automated outputs

---

## 15. Design for Reuse Across Clients

If Artefact is a system FDEs use repeatedly, the setup work should compound.

The FDE should identify what is reusable:

- room schemas
- workflow stages
- prompt playbooks
- extraction rules
- render templates
- mask rules
- review policies
- object types
- naming conventions

## Reuse questions

- Is this setup specific to one client, or reusable for a class of engagements?
- Can this become a practice template?
- Which prompts are universal versus domain-specific?
- Which render types recur across similar work?
- Where should flexibility remain, and where should defaults be standardized?

This matters because a good FDE system should get easier with each new implementation.

---

## 16. Think About Consultation Quality, Not Just System Correctness

A technically correct system can still be a poor consultation system.

The FDE has to judge whether the setup actually improves client work.

## Quality questions

- Does this reduce rework?
- Does this reduce context reconstruction?
- Does this preserve decision rationale?
- Does this make stakeholder alignment easier?
- Does this surface risk early?
- Does this produce sharper outputs faster?
- Does this strengthen trust?
- Does this make handoff easier?
- Does this create reusable practice knowledge?

If the setup only creates more structure without improving these things, it is not good consultation design.

---

## 17. Prepare the System for Handoff

Because the FDE sets up rather than constantly monitors, they need to leave behind an operable system.

That means they must configure the system so another person can use it without deep retraining.

## Handoff requirements

- clear room structure
- clear object definitions
- clear review rules
- understandable prompts or playbooks
- clear render purposes
- stable naming
- explicit trust boundaries
- visible workflow stages
- examples of good inputs and outputs
- escalation path for ambiguity

The best setup is not the most sophisticated.
It is the one that another operator can run confidently.

---

## 18. What a Good FDE Day Actually Produces

By the end of a strong setup day, the FDE has not just filled in configuration.

They have produced:

- a mapped consultation workflow
- a defined input model
- a source trust hierarchy
- a typed state model
- clear rooms and stages
- prompt behavior rules
- review thresholds
- trust boundaries
- client-facing and internal renders
- reusable defaults
- a handoff-ready operating system

That is the actual deliverable.

---

## Detailed Breakdown by Category

## Inputs: Detailed Considerations

### 1. Input relevance

- Does this source affect decisions, progress, or outputs?
- Is this source worth persistent storage?
- Is this source essential, supportive, or mostly noise?

### 2. Input frequency

- Does this arrive hourly, daily, weekly, or ad hoc?
- Should it trigger real-time processing or batch processing?

### 3. Input format

- free text
- transcript
- structured form
- tabular data
- document
- message thread

### 4. Input quality

- complete or partial
- raw or cleaned
- user-authored or machine-generated
- ambiguous or explicit

### 5. Input authority

- legally binding
- operationally authoritative
- advisory only
- speculative
- contextual only

### 6. Input sensitivity

- internal
- client-safe
- executive-safe
- requires masking
- requires redaction

### 7. Input lifecycle role

- seed state
- update state
- challenge state
- verify state
- archive evidence

### 8. Input routing

- which room should it influence?
- should it create a candidate or update an existing object?
- should it trigger a render refresh?
- should it alert someone?

---

## Prompts: Detailed Considerations

### 1. Task definition

- extract
- classify
- summarize
- compare
- route
- suggest
- rewrite
- generate structured object
- draft audience-specific render text

### 2. Context window design

- what prior state is read?
- how much event history is relevant?
- should the model read only room context or full engagement context?
- should it see prior decisions before classifying the new input?

### 3. Constraint design

- no invented approvals
- no invented metrics
- preserve names or mask names depending on context
- preserve source attribution
- use only explicit evidence for certain object types

### 4. Confidence design

- what does high confidence mean?
- what kinds of weak evidence should force abstention?
- how should uncertain items be phrased?

### 5. Output schema

- title
- summary
- rationale
- participants
- source
- confidence
- room destination
- visibility
- recommendation
- unresolved fields

### 6. Tone and consultation style

- executive
- operational
- neutral
- persuasive
- diagnostic
- internal candid
- external polished

### 7. Failure handling

- abstain
- create unresolved question
- flag for review
- request clarification
- preserve as note rather than decision

### 8. Prompt governance

- who can edit prompts?
- should operators see raw prompts or higher-level controls?
- should prompts be versioned?
- should prompt variants exist by workflow template?

---

## Systems: Detailed Considerations

### 1. Structural design

- rooms
- object types
- stages
- transitions
- ownership
- participant model

### 2. Workflow logic

- what enters automatically?
- what waits for review?
- what can be published?
- what pins to a revision?
- what updates live renders?

### 3. Permission logic

- internal-only
- client-readable
- client-editable
- executive-only
- masked external

### 4. Auditability

- source linkage
- actor attribution
- timestamps
- revision history
- restore path
- rationale preservation

### 5. Adaptability

- can rooms evolve?
- can prompts change without breaking prior state?
- can render rules be adjusted mid-engagement?
- can the system absorb new stakeholder types?

### 6. Usability

- minimal setup friction
- understandable labels
- low review burden
- no unnecessary taxonomy
- fast path to first useful render

### 7. Reliability

- what happens when ingestion fails?
- what happens when sources disagree?
- what happens when render generation fails?
- what is the fallback path?

### 8. Reusability

- templates
- cloned setups
- shared playbooks
- reusable render configs
- reusable trust patterns

---

## What Effective Client Consultation Requires From the FDE

An effective FDE is doing four jobs at once:

### 1. Interpreter

They understand messy client reality and convert it into system structure.

### 2. Governor

They set rules for what the system can conclude, publish, or expose.

### 3. Designer

They make the system usable for real people with different needs and trust levels.

### 4. Consultant

They ensure the system improves the actual quality of delivery, trust, memory, and decision-making.

If any one of these is weak, the setup will underperform.

---

## Compact Summary

```md
An FDE uses Artefact to turn a client workflow into a working consultation system.

They define:
- what inputs matter
- how trustworthy each source is
- what objects the system should preserve
- how prompts should interpret and transform inputs
- what needs review versus automation
- how trust boundaries are enforced
- how the same state should render for different audiences

Their work is not primarily monitoring.
It is designing a system that can carry consultation quality into day-to-day operations.
```
