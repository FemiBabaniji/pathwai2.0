# PR 7 — AI Consultant Toolkit

Status: Buildable design
Last Updated: 2026-04-26

This is the implementation plan for turning CoArray into a high-leverage AI consultant workstation. It maps each of the high-leverage consultant AI tools (Claude, NotebookLM, Granola, Gamma, Perplexity, Cursor, Manus) into specific CoArray features that extend PR 4's control room.

The framing: CoArray's operator (consultant) gets an integrated AI toolkit per client/case file, replacing the need to juggle 7+ external tools. Same operator, way more leverage.

## The mapping

| External tool | What it does | CoArray feature | Build effort |
|---|---|---|---|
| **Claude (Pro/Max)** | Chief-of-staff chat with full context | **Case File AI** — sidebar chat per record | 4 days |
| **NotebookLM** | Per-client knowledge base with citations | **Case File Knowledge Base** — vector search across all docs | 3 days |
| **Granola / Fathom** | Auto meeting transcripts + summaries | **Meeting Capture** — auto-record bookings, transcribe, summarize | 5 days |
| **Gamma** | AI presentation builder | **Auto Decks** — extend document generation to slide format | 3 days |
| **Perplexity** | Cited research | **Pre-Call Research Agent** — auto-brief 30 min before each call | 4 days |
| **Cursor / Claude Code** | Build small tools | **Custom Form Builder** — operator describes need, system generates | 5 days |
| **Manus / Devin** | Autonomous agents | **Background Research Tasks** — extends Observers (PR 4 design) | 3 days |

**Total build effort:** ~27 days (~5-6 weeks for a senior). Each feature is independent and shippable on its own.

---

## Feature 1: Case File AI (the Claude integration)

The single highest-leverage feature. Replaces "open Claude in another tab and paste the case context."

### What it does

In every case file, a sidebar chat panel. The chat has full context of the record: lifecycle data, all assessments, all events, all documents, all notes, all observations. The operator can ask anything:

- *"Summarize what's happening with this owner."*
- *"Draft a follow-up email about the bylaws issue."*
- *"What are the financial risks I should ask about on the call?"*
- *"Compare this owner's revenue projection to the three other Chelsea properties we've onboarded."*
- *"Generate the next-action recommendation."*

Claude has the full context loaded. Operator gets answers grounded in the actual case data, not generic responses.

### Architecture

```
┌─────────────────────────────────────────────────────────┐
│  Case File Page (PR 4)                                  │
│  ┌──────────────────┬──────────────────────────────┐    │
│  │  Existing tabs   │  AI Assistant tab (NEW)      │    │
│  │  Overview        │                              │    │
│  │  Qualification   │  Chat interface              │    │
│  │  Timeline        │  - Full case context loaded  │    │
│  │  Documents       │  - Streaming responses       │    │
│  │  Notes           │  - Citations to events       │    │
│  │  AI Assistant ●  │  - Save responses to record  │    │
│  └──────────────────┴──────────────────────────────┘    │
└─────────────────────────────────────────────────────────┘
                       ↓
         POST /api/records/:id/ai-chat
                       ↓
   Loads: lifecycle record + assessments + events
          + documents + notes + observations
                       ↓
            Sends to Claude with full context
                       ↓
       Streams response, saves as lifecycle event
       (event_type: 'ai_assistant_query')
```

### Files to add

```
src/lib/ai-assistant/
  case-context-loader.ts          # Loads full case context for prompt
  prompt-builder.ts                # Builds Claude prompts with context
  conversation-store.ts            # Persists chat history per case
  types.ts

src/app/api/records/[id]/ai-chat/
  route.ts                         # Streaming chat endpoint

src/components/control-room/
  AICaseAssistant.tsx              # Chat UI in sidebar
  AIMessageBubble.tsx              # Individual message rendering
  AISuggestedActions.tsx           # "Draft email," "Summarize," etc.
```

### Key design choices

- **Per-case conversations stored in lifecycle_events** — each query/response is a `ai_assistant_query` event. Audit trail unified.
- **Context window management** — for long-lived cases with 100+ events, summarize older events before sending to Claude. Use Claude's prompt caching to avoid re-tokenizing static context.
- **Suggested actions** — pre-built prompts as chips: "Summarize," "Draft follow-up email," "Identify risks," "Generate proposal." One click triggers the prompt.
- **Save responses** — operator can save useful responses as Operator Notes (already a lifecycle event type from PR 4).

### Cost

- Claude API: ~$0.10-$0.30 per typical query
- Per-operator usage: 50-200 queries/day = $5-60/day
- For 10 active clients: ~$50-200/month in Claude API costs
- Pass through to client tier pricing or absorb at lower tiers

---

## Feature 2: Case File Knowledge Base (the NotebookLM integration)

Documents in a case (HOA bylaws, photos, prior policies, transcripts, financial statements) become searchable. Operator asks questions; system answers with citations.

### What it does

> *"What did the bylaws say about HOA approval requirements?"*
> 
> Answer: *"HOA bylaws section 8.2 requires written approval from the board for any rental over 30 days. Source: HOA_bylaws.pdf, page 14."*

Citations are clickable — opens the document at the relevant page. This is exactly NotebookLM's pattern.

### Architecture

Requires **pgvector** (Postgres extension) for embedding storage:

```sql
-- supabase/migrations/083_document_embeddings.sql
CREATE EXTENSION IF NOT EXISTS vector;

ALTER TABLE engagement_files
  ADD COLUMN content_text text,                     -- extracted text
  ADD COLUMN content_embedding vector(1536);        -- OpenAI ada-002 dim

CREATE INDEX engagement_files_embedding_idx
  ON engagement_files
  USING ivfflat (content_embedding vector_cosine_ops);
```

When a document is uploaded:
1. Extract text (PDF parsing via `pdf-parse`, OCR via Tesseract for images)
2. Chunk into 500-token segments
3. Generate embedding per chunk via Anthropic embeddings (or OpenAI ada-002)
4. Store in `engagement_file_chunks` table with embedding

When operator asks a question:
1. Embed the question
2. Cosine similarity search across chunks for that case
3. Top 5 chunks → into Claude prompt as context
4. Claude generates answer with citations

### Files to add

```
src/lib/knowledge-base/
  text-extraction.ts               # PDF, image OCR
  chunking.ts                       # Text → 500-token chunks
  embedding.ts                      # Generate via API
  search.ts                         # Vector similarity search
  citation-renderer.ts             # Format with sources

src/app/api/records/[id]/knowledge-base/
  query/route.ts                    # Q&A endpoint
  reindex/route.ts                  # Force reindex on upload
```

### Background job

Document upload → enqueue `embed_document` job → background worker processes → updates `engagement_files` row. Done in ~30 seconds for typical PDFs.

---

## Feature 3: Meeting Capture (the Granola integration)

Auto-record discovery calls, transcribe, summarize, extract action items, add to timeline.

### What it does

Cal.com booking → Zoom/Meet link generated → operator joins → CoArray auto-joins via Recall.ai (or similar) → records → transcribes → posts:

1. Full transcript as a document attached to the case
2. Summary as a lifecycle event
3. Identified action items as new tasks
4. Highlighted objections / risks for next call prep
5. Suggested follow-up email draft

The operator never takes notes. The system does it. After the call, they get a Slack/email notification: *"Maria's discovery call ended. 3 action items identified. Draft follow-up ready."*

### Architecture

```
Cal.com booking confirmed
   ↓
Webhook → CoArray creates lifecycle event: "meeting_scheduled"
   ↓
Operator joins meeting at scheduled time
   ↓
Recall.ai bot auto-joins (signed up via Cal.com integration)
   ↓
Meeting ends → Recall.ai sends transcript via webhook
   ↓
CoArray:
  - Stores transcript as engagement_file
  - Generates embedding (knowledge base)
  - Calls Claude to generate summary + action items + risks
  - Creates lifecycle event: "meeting_completed" with summary
  - Generates draft follow-up email (saved, not sent)
  - Notifies operator in case file
```

### Cost considerations

- Recall.ai: ~$0.30 per meeting recorded
- Claude summarization: ~$0.20 per meeting
- 50 meetings/month × $0.50 = $25/month total
- At scale (100s of meetings): ~$50-100/month

### Files to add

```
src/lib/meetings/
  recall-integration.ts             # Recall.ai webhook handlers
  transcript-processor.ts          # Process raw transcripts
  summary-generator.ts             # Claude prompts for summarization
  action-extractor.ts              # Extract action items
  risk-flagger.ts                  # Identify objections/risks

src/app/api/webhooks/recall/route.ts   # Recall.ai webhook receiver
src/app/api/records/[id]/meetings/route.ts  # Meeting management
```

### New lifecycle event types

```
meeting_scheduled       # Booked via Cal.com
meeting_started         # Bot joined
meeting_completed       # Transcript ready
meeting_summary_generated # AI processed
```

---

## Feature 4: Auto Decks (the Gamma integration)

Extend PR 4's document generation to produce full slide decks. One-click "Generate proposal deck" produces a branded, prospect-specific 12-slide presentation in 60 seconds.

### What it does

Operator clicks "Generate Sales Deck" on a case file. System:

1. Loads case context (record, assessments, evidence)
2. Selects a deck template based on `lifecycle_definitions.deckTemplates`
3. Calls Claude to fill in every slide with case-specific content
4. Renders as HTML or PDF with branded styling
5. Returns shareable URL or download

Templates already exist in PR 4's design (proposal, viability summary, onboarding brief). This adds **slide-format** as a `renderTo` option:

```json
{
  "key": "proposal_deck",
  "label": "Proposal Slide Deck",
  "audience": "customer",
  "renderTo": "slide_deck",
  "slideTemplate": "hospitality.proposal_deck.v1"
}
```

### Implementation

Use one of:
- **Reveal.js** + custom templates (free, full control)
- **Gamma API** (~$16/month, polished out of the box)
- **Slidesgpt API** (cheaper alternative)

Recommendation: **Reveal.js with branded templates**. CoArray controls the output; no external dependency.

### Files to add

```
src/lib/decks/
  templates/
    hospitality-proposal-deck.ts    # Slide structure
    hospitality-viability-deck.ts
  renderer.ts                       # Reveal.js HTML generation
  pdf-export.ts                     # Headless Chrome → PDF

src/app/api/records/[id]/decks/
  generate/route.ts                 # Generate deck from template
  [deckId]/route.ts                 # View/download
```

---

## Feature 5: Pre-Call Research Agent (the Perplexity integration)

30 minutes before a scheduled call, agent runs autonomously:

1. Pulls public data on the property (address lookup, market data, comparable rentals)
2. Scrapes the owner's LinkedIn / company website
3. Searches for relevant news (HOA disputes in their building, market trends)
4. Identifies similar past cases in CoArray (vector search across historical records)
5. Generates a 5-bullet pre-call brief
6. Sends to operator via email or Slack

The operator walks into the call already informed.

### Architecture

```
Cron job runs every 15 min
   ↓
Find scheduled meetings starting in 30 min
   ↓
For each: trigger ResearchAgent
   ↓
ResearchAgent:
  - Calls Brave Search / Perplexity API for web research
  - Calls vector search for similar historical cases
  - Calls Claude to synthesize into 5 bullets
  - Stores result as lifecycle event: "research_briefing"
  - Notifies operator
```

### Cost

- Brave Search API: ~$0.005/query, ~10 queries per briefing = $0.05
- Claude synthesis: ~$0.10 per briefing
- Per case: ~$0.15
- Per operator (5 meetings/week): ~$3/month

### Files to add

```
src/lib/research-agent/
  web-search.ts                     # Brave/Perplexity integration
  similar-cases-finder.ts          # Vector search historical
  briefing-generator.ts            # Claude synthesis
  scheduler.ts                     # Cron logic

src/app/api/research-briefings/
  generate/route.ts                # Manual trigger
  cron/route.ts                    # Auto-trigger via Vercel cron
```

---

## Feature 6: Custom Form Builder (the Cursor integration — lite)

Operator describes what they need; system generates a custom form/portal configuration.

### What it does

In the lifecycle definition editor:

> Operator types: *"I need a custom intake form for properties in Aspen — capture ski-in/ski-out access, hot tub status, garage capacity, and seasonal availability."*

System:
1. Generates a JSON form schema
2. Adds fields to the lifecycle_definition's intake config
3. New owner inquiries from Aspen properties get this custom form
4. AI proposers automatically incorporate the new fields into qualification logic

This is "Cursor for non-engineers" — natural language → working configuration.

### Implementation

Doesn't write arbitrary code. Generates structured JSON within a defined schema:

```ts
type FormFieldSchema = {
  key: string;
  label: string;
  type: "text" | "number" | "boolean" | "select" | "date" | "file";
  required: boolean;
  validation?: ValidationRule[];
  qualificationDomain?: string;  // ties to AI proposer
};
```

Claude generates valid JSON within this schema. Validated server-side. Applied to lifecycle_definition.

### Files to add

```
src/lib/form-builder/
  schema-generator.ts               # NL → form schema
  schema-validator.ts              # Validate against allowed fields
  applicator.ts                    # Apply to lifecycle_definition

src/app/api/lifecycle-definitions/[id]/form-builder/
  generate/route.ts                # NL prompt → schema preview
  apply/route.ts                   # Commit to definition
```

---

## Feature 7: Background Research Tasks (the Manus integration)

Already designed in PR 4 as **Observers**. This feature extends Observers with operator-triggered ad-hoc tasks.

### What's new beyond PR 4

PR 4's observers run on triggers (events). This adds **operator-initiated** tasks:

- *"Research this property's HOA history"* → spawns observer-style task
- *"Compile market comps for this address"*
- *"Check this owner's social presence and any red flags"*
- *"Find three operators who managed similar properties"*

Each task runs async, posts result as a timeline observation when done.

### Implementation

Extends PR 4's Observer interface with a manual trigger:

```ts
// src/lib/lifecycle/observers/manual-tasks.ts
export async function delegateToObserver(args: {
  recordId: string;
  taskType: "research_property" | "find_comps" | "background_check" | "find_similar_cases";
  prompt: string;
  operatorId: string;
}): Promise<{ taskId: string }> {
  // Spawns the observer
  // Returns task ID; operator gets notified when done
}
```

### Files to add

```
src/lib/lifecycle/observers/
  manual-tasks.ts                   # Operator-initiated tasks
  task-registry.ts                  # Available task types
  task-runners/
    research-property.ts
    find-comps.ts
    background-check.ts
    find-similar-cases.ts

src/app/api/records/[id]/observer-tasks/
  delegate/route.ts                 # Trigger task
  [taskId]/route.ts                 # Check status
```

---

## Build sequence

In order of leverage per build day:

| Sprint | Feature | Days | Why first |
|---|---|---|---|
| 1 | **Case File AI** | 4 | Highest daily-use leverage; replaces Claude tab-switching |
| 2 | **Meeting Capture** | 5 | Eliminates note-taking labor; transcripts feed everything else |
| 3 | **Knowledge Base** | 3 | Once transcripts + docs are flowing, semantic search 10× usefulness |
| 4 | **Pre-Call Research Agent** | 4 | Compounds with knowledge base + transcripts |
| 5 | **Auto Decks** | 3 | Replaces hours of slide work per week |
| 6 | **Custom Form Builder** | 5 | Self-service vertical adapter for clients |
| 7 | **Background Research Tasks** | 3 | Already mostly designed in PR 4 |

**Total: 27 days.** Each sprint is independently shippable.

## Files added (summary)

```
src/lib/ai-assistant/                # Sprint 1
src/lib/knowledge-base/              # Sprint 3
src/lib/meetings/                    # Sprint 2
src/lib/decks/                        # Sprint 5
src/lib/research-agent/              # Sprint 4
src/lib/form-builder/                # Sprint 6
src/lib/lifecycle/observers/manual-tasks.ts  # Sprint 7

src/app/api/records/[id]/
  ai-chat/                           # Sprint 1
  knowledge-base/                    # Sprint 3
  meetings/                          # Sprint 2
  decks/                              # Sprint 5
  observer-tasks/                    # Sprint 7

src/app/api/webhooks/recall/         # Sprint 2
src/app/api/research-briefings/      # Sprint 4
src/app/api/lifecycle-definitions/[id]/form-builder/  # Sprint 6

src/components/control-room/
  AICaseAssistant.tsx                # Sprint 1
  KnowledgeBaseSearch.tsx           # Sprint 3
  MeetingCaptureControls.tsx        # Sprint 2
  AutoDeckGenerator.tsx              # Sprint 5
  ResearchBriefingPanel.tsx         # Sprint 4
  FormBuilderDialog.tsx              # Sprint 6
  ObserverTaskDelegator.tsx         # Sprint 7

supabase/migrations/
  083_document_embeddings.sql        # Sprint 3
  084_meeting_records.sql            # Sprint 2
  085_research_briefings.sql         # Sprint 4
  086_observer_tasks.sql             # Sprint 7
```

## Schema additions

```sql
-- Sprint 2: meetings
CREATE TABLE meeting_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid REFERENCES tenants(id),
  lifecycle_record_id uuid REFERENCES lifecycle_records(id) ON DELETE CASCADE,
  cal_booking_id text,
  recall_bot_id text,
  scheduled_at timestamptz NOT NULL,
  ended_at timestamptz,
  transcript_url text,
  summary_json jsonb,
  action_items jsonb,
  status text DEFAULT 'scheduled',
  created_at timestamptz DEFAULT now()
);

-- Sprint 4: research briefings
CREATE TABLE research_briefings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid REFERENCES tenants(id),
  lifecycle_record_id uuid REFERENCES lifecycle_records(id),
  meeting_record_id uuid REFERENCES meeting_records(id),
  bullets jsonb,
  sources jsonb,
  generated_at timestamptz DEFAULT now()
);

-- Sprint 7: observer tasks
CREATE TABLE observer_tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid REFERENCES tenants(id),
  lifecycle_record_id uuid REFERENCES lifecycle_records(id),
  task_type text NOT NULL,
  prompt text NOT NULL,
  status text DEFAULT 'queued',
  result_json jsonb,
  triggered_by uuid REFERENCES auth.users(id),
  triggered_at timestamptz DEFAULT now(),
  completed_at timestamptz
);
```

## Cost projections

| Feature | API cost per case/month | At 10 active cases |
|---|---|---|
| Case File AI | $5-20 (Claude) | $50-200 |
| Knowledge Base | $0.50 (embeddings, one-time) | $5 |
| Meeting Capture | $5 (Recall + Claude) | $50 |
| Auto Decks | $1 (Claude) | $10 |
| Pre-Call Research | $1 (search + Claude) | $10 |
| Custom Forms | $0.20 (Claude, infrequent) | $2 |
| Observer Tasks | $2 (Claude per task) | $20 |
| **Total per operator/month** | | **~$350** |

This is the all-in API cost for running the full AI consultant toolkit on 10 active cases. Pass through to clients in pricing or absorb at $4k+/owner pricing.

## Acceptance criteria

PR 7 is done when:

1. ✅ Case File AI sidebar appears in every case file with full case context loaded
2. ✅ Operator can ask any question about the case and get cited responses
3. ✅ Documents uploaded to a case are auto-embedded and searchable within 60 seconds
4. ✅ Cal.com bookings auto-trigger Recall.ai meeting recording
5. ✅ Meeting transcripts auto-summarize within 5 minutes of meeting end
6. ✅ Action items extracted from meetings appear as lifecycle events
7. ✅ "Generate Deck" button produces a branded slide deck in <60 seconds
8. ✅ 30 minutes before any scheduled meeting, a research briefing is generated and sent
9. ✅ Operator can describe a custom form in natural language and apply it to lifecycle definition
10. ✅ Operator can delegate ad-hoc research tasks that complete async with timeline output
11. ✅ All AI usage is logged as lifecycle events for audit
12. ✅ All features respect the multi-tenant + asymmetry boundaries from PR 4

## What this unlocks

- **Solo operator effectively becomes a 5-person consulting team.** Claude handles writing, NotebookLM-style search handles institutional memory, meeting capture removes note-taking, decks generate themselves, research happens in the background.
- **Operator capacity per client doubles.** From 50 records → 100 because the AI handles the operational load.
- **Solo $50k/month becomes solo $100k/month with the same effort.**
- **The product becomes way more defensible.** Competitors using off-the-shelf tools can't replicate this integration.

## What's NOT in PR 7

- Multi-language support for translations
- Mobile app for any of these features (mobile-responsive web only)
- Voice interface (talk to AI assistant)
- Real-time collaborative editing on decks/documents
- AI-generated video content

These are post-PR-7 features.
