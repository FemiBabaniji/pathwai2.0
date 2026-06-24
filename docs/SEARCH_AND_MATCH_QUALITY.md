# Search And Match Quality

## Purpose

This document defines the search and match quality layer for the founder networking portal system.

It covers the next stage after the core architecture is stable:

- stronger heuristics
- semantic search
- intro recommendations
- mentor matching
- better reasons and confidence signals

This is not the foundational tenant-controller build.

It is the quality program that improves retrieval, ranking, recommendation usefulness, and operator trust once the system is already structurally sound.

## Relationship To Existing Docs

This document sits on top of:

- [FOUNDER_NETWORKING_PORTAL_SYSTEM_SPEC.md](/Users/femiade/CoArray/docs/FOUNDER_NETWORKING_PORTAL_SYSTEM_SPEC.md:1)
- [TENANT_CONTROLLER_PORTFOLIO_INTELLIGENCE_RFC.md](/Users/femiade/CoArray/docs/TENANT_CONTROLLER_PORTFOLIO_INTELLIGENCE_RFC.md:1)
- [OPERATOR_WORKSPACE.md](/Users/femiade/CoArray/docs/OPERATOR_WORKSPACE.md:1)
- [BACKGROUND_JOBS_AND_PERSISTENCE.md](/Users/femiade/CoArray/docs/BACKGROUND_JOBS_AND_PERSISTENCE.md:1)
- [TRUST_PERMISSIONS_AND_POLICY.md](/Users/femiade/CoArray/docs/TRUST_PERMISSIONS_AND_POLICY.md:1)

It should extend the current quality-capable runtime rather than replace it.

Relevant current implementation seams:

- founder match edges in [src/lib/accelerator/tenant-controller/build-founder-match-edges.ts](/Users/femiade/CoArray/src/lib/accelerator/tenant-controller/build-founder-match-edges.ts:1)
- cohort insights in [src/lib/accelerator/tenant-controller/build-cohort-insights.ts](/Users/femiade/CoArray/src/lib/accelerator/tenant-controller/build-cohort-insights.ts:1)
- controller recommendations in [src/lib/accelerator/tenant-controller/build-controller-recommendations.ts](/Users/femiade/CoArray/src/lib/accelerator/tenant-controller/build-controller-recommendations.ts:1)
- founder match composition in [src/lib/accelerator/founder-network.ts](/Users/femiade/CoArray/src/lib/accelerator/founder-network.ts:1)
- rule-based directory search in [src/lib/accelerator/network-directory/search.ts](/Users/femiade/CoArray/src/lib/accelerator/network-directory/search.ts:1)
- mixed controller + query ranking in [src/lib/accelerator/network-directory/build-surface-matches.ts](/Users/femiade/CoArray/src/lib/accelerator/network-directory/build-surface-matches.ts:1)
- AI-assisted directory inference in [src/lib/accelerator/network-directory/inference.ts](/Users/femiade/CoArray/src/lib/accelerator/network-directory/inference.ts:1)
- current mentor assignment stub in [src/app/api/mentor-assignments/route.ts](/Users/femiade/CoArray/src/app/api/mentor-assignments/route.ts:1)

## Problem

The system now has the right architecture for:

- canonical per-portal truth
- tenant-wide normalized projections
- tenant-controller capabilities
- operator workflows
- durable recomputation

But quality is still early.

Current capabilities are useful, but mostly first-pass:

- founder matching is rule-based and relies on a narrow signal set
- directory query search is weighted keyword retrieval with token expansion
- AI directory inference is layered on top, but only after a rules-based candidate shortlist
- intro recommendations are threshold-based
- mentor matching is not yet a real capability
- reasons are useful, but still shallow
- confidence is implicit rather than explicit

That means the system can work, but it does not yet feel like a deeply trustworthy, high-quality networking intelligence product.

## Product Definition

The search and match quality layer is the system that improves:

- who gets retrieved
- how candidates are ranked
- why they are recommended
- how confident the system is
- when a founder-to-founder or founder-to-mentor intro is worth surfacing

This should become the quality engine behind:

- founder AI search
- founder-to-founder match suggestions
- operator intro recommendations
- mentor recommendations
- cohort-quality insights about discoverability and weak matching

## Core Principles

1. Quality work should improve an existing typed capability stack, not bypass it.
2. Retrieval and ranking should be evaluated, not tuned blindly.
3. Semantic search should augment safe normalized projections, not replace trust boundaries.
4. Explainability matters almost as much as raw relevance.
5. Confidence should be explicit where possible.
6. Founder and operator surfaces may differ in detail, but should read from the same ranked capability outputs.
7. Mentor matching should reuse the same quality framework rather than becoming a separate ad hoc tool.

## Non-Goals

- This is not permission to discard deterministic rules.
- This is not a generic vector-search platform for the whole company.
- This is not a rewrite of tenant-controller normalization.
- This is not “let the model decide everything” ranking.
- This is not a trust/policy bypass for semantic retrieval.

## Existing Quality Baseline

### Founder-to-founder rule edges

Current founder matching already uses:

- shared industries
- shared support areas
- shared open-to intent
- stage match
- location match

This is implemented in [src/lib/accelerator/tenant-controller/build-founder-match-edges.ts](/Users/femiade/CoArray/src/lib/accelerator/tenant-controller/build-founder-match-edges.ts:1).

### Query search

Current directory query search already uses:

- token normalization
- stop-word filtering
- query expansions
- weighted fields
- reason generation

This is implemented in [src/lib/accelerator/network-directory/search.ts](/Users/femiade/CoArray/src/lib/accelerator/network-directory/search.ts:1).

### AI-assisted inference

Current AI directory inference already exists as a second-pass reranker or selector over a shortlist in [src/lib/accelerator/network-directory/inference.ts](/Users/femiade/CoArray/src/lib/accelerator/network-directory/inference.ts:1).

### Intro recommendations

Current intro recommendations are currently threshold-based over match edges in [src/lib/accelerator/tenant-controller/build-controller-recommendations.ts](/Users/femiade/CoArray/src/lib/accelerator/tenant-controller/build-controller-recommendations.ts:1).

### Mentor path

Mentor-related surfaces exist, but mentor matching is not yet a real ranked capability.

The current assignment route is only stubbed in [src/app/api/mentor-assignments/route.ts](/Users/femiade/CoArray/src/app/api/mentor-assignments/route.ts:1).

## Quality Scope

This document covers five major quality programs:

1. stronger heuristic ranking
2. semantic search and hybrid retrieval
3. intro recommendation quality
4. mentor matching
5. reasons and confidence quality

## 1. Stronger Heuristic Ranking

The current founder-edge scorer is a good first pass, but it should become richer.

Potential next-pass signals:

- support-need to expertise-offered complementarity
- open-to intent aligned with the other founder’s strengths
- growth-area to mentor-expertise or peer-topic fit
- readiness-aware ranking
- freshness-aware ranking
- sparse-profile downranking
- intro fatigue or recent-intro suppression

Important distinction:

- overlap signals are useful
- complementary signals are often more valuable

The quality layer should move from:

`we both have the same label`

toward:

`you need help with what they can meaningfully offer`

## 2. Semantic Search And Hybrid Retrieval

Query search should improve from weighted lexical matching toward a hybrid model:

- lexical retrieval for exactness and deterministic field fit
- semantic retrieval for concept-level similarity
- controller/context match signals for relationship fit
- policy-safe reranking

Suggested retrieval posture:

```text
safe candidate projection
-> lexical retrieval
-> semantic retrieval
-> merged shortlist
-> deterministic reranking
-> optional AI explanation layer
```

Important rule:

Semantic search should operate on tenant-safe discovery projections, not unrestricted raw content.

## 3. Intro Recommendation Quality

Current intro recommendations are driven mostly by score threshold and reason text.

The next stage should factor in:

- complementarity quality
- mutual relevance
- current founder intent
- profile freshness
- low-signal penalties
- operator usefulness
- intro novelty

The system should aim to answer:

- is this match merely similar, or actually useful?
- is now a good time for this intro?
- is each side likely to understand the value?

## 4. Mentor Matching

Mentor matching should become a first-class tenant-controller capability, not a separate admin stub.

Suggested mentor matching targets:

- founder support areas to mentor expertise
- founder goals to mentor track record
- stage compatibility
- availability or capacity where modeled
- relationship constraints
- operator-configured mentor-fit rules

Suggested capability object:

```ts
type TenantMentorMatchEdge = {
  tenantId: string;
  founderPortalId: string;
  mentorId: string;
  score: number;
  reasons: string[];
  matchedSignals: string[];
  generatedAt: string | null;
  inferenceMode: "rules" | "ai" | "hybrid";
  confidence: number | null;
};
```

This should live beside founder matching, not inside a UI-only route.

## 5. Reasons And Confidence Quality

Reasons should become:

- shorter
- clearer
- more complementary
- less repetitive
- more action-oriented

Confidence should become explicit.

Suggested confidence axes:

- signal completeness confidence
- retrieval confidence
- ranking confidence
- intro usefulness confidence

Example:

```ts
type MatchConfidence = {
  overall: number;
  signalCoverage: number;
  complementarityStrength: number;
  freshness: number;
  explanationQuality: number;
};
```

This does not need to be mathematically perfect on day one.

It does need to be:

- consistent
- explainable
- comparable
- safe to display in founder or operator surfaces at the appropriate detail level

## Evaluation And Harnesses

This quality program should not be developed by intuition alone.

It needs a harness.

### Required harness categories

1. golden search queries
2. golden founder-to-founder match cases
3. golden founder-to-mentor match cases
4. low-signal and stale-profile cases
5. negative cases where the system should not recommend a match
6. deterministic tie-break cases
7. explanation quality snapshots

### Suggested evaluation modes

- unit tests for scoring and ranking primitives
- fixture-based regression tests for search and match outputs
- old-vs-new parity snapshots where behavior should remain stable
- offline quality review fixtures for operators
- optional AI evaluation later, after deterministic baselines are stable

### Important rule

Do not start semantic ranking work before the harness exists.

Otherwise quality changes will become impossible to reason about.

## Suggested Module Areas

```text
src/lib/accelerator/search-quality/
  schema.ts
  heuristic-ranking.ts
  hybrid-retrieval.ts
  confidence.ts
  reasons.ts
  evaluation-fixtures.ts
  evaluation.ts

src/lib/accelerator/tenant-controller/
  build-founder-match-edges.ts
  build-mentor-match-edges.ts
  build-controller-recommendations.ts
```

This does not require a brand-new subsystem immediately.

It defines the direction for organizing quality logic so it does not dissolve into score constants spread across routes and components.

## Suggested Phased Implementation

## Phase 1: Evaluation Harness And Baseline

Create:

- representative fixtures
- deterministic ranking tests
- query-search goldens
- founder-match goldens
- explanation snapshots

Done when:

- current quality is measurable enough to upgrade safely

## Phase 2: Stronger Founder Heuristics

Improve founder match edges with:

- complementarity signals
- freshness
- readiness
- sparse penalties
- better tie-breaking

Done when:

- founder matches are materially more useful without breaking determinism

## Phase 3: Hybrid Search

Add:

- semantic retrieval or embedding-backed candidate signals
- hybrid lexical + semantic shortlist
- safe reranking over policy-compliant projections

Done when:

- search quality improves without violating trust boundaries

## Phase 4: Better Intro Recommendations

Upgrade recommendation generation with:

- timing and usefulness signals
- mutual-fit logic
- low-signal suppression
- operator-value framing

Done when:

- intros feel more actionable than “high score means intro”

## Phase 5: Mentor Matching

Introduce:

- mentor profile normalization
- founder-to-mentor match edges
- mentor recommendation surfaces and API adapters

Done when:

- mentor matching is a real controller capability, not a stub route

## Phase 6: Reasons And Confidence

Add:

- structured reason building
- confidence scoring
- safe surface-specific explanation policies

Done when:

- reasons are better and confidence is explicit enough to support trust

## Phase 7: End-To-End Quality Audit

Audit:

- retrieval quality
- ranking stability
- explanation quality
- trust/policy alignment
- operator usefulness
- founder-facing usefulness

Done when:

- the quality system is strong enough to scale without constant manual tuning

## Product Surface Impact

### Founder AI search

Should improve through:

- better candidate retrieval
- clearer reasons
- safer confidence presentation

### Founder networking recommendations

Should improve through:

- complementary matching
- timing-sensitive intro suggestions
- lower false positives

### Operator workspace

Should improve through:

- better intro proposals
- stronger mentor recommendations
- clearer low-signal or low-confidence explanations

### Background jobs

Should support:

- recomputing match edges
- recomputing mentor edges
- search-index refresh or semantic index refresh if added
- quality evaluation jobs later if needed

## Trust And Policy Constraints

All search and match quality work must still respect:

- tenant-discovery safety
- founder-visible vs operator-visible differences
- approval rules for introductions or outbound actions
- auditability of AI-assisted ranking or explanation flows

This quality layer should improve intelligence, not relax trust boundaries.

## Acceptance Criteria

This program is complete when:

- ranking quality is measured, not guessed
- founder matching uses richer signals than the first-pass overlap model
- semantic or hybrid search improves retrieval quality safely
- intro recommendations are more actionable and less naive
- mentor matching is a real ranked capability
- reasons are stronger and confidence is explicit
- quality work remains grounded in tenant-controller contracts and trust policy

## Next Step

The first implementation step should be the evaluation harness.

Do not begin semantic search or large ranking changes until:

- the fixtures exist
- the baseline is measurable
- and the trust/policy-safe retrieval boundaries are explicit
