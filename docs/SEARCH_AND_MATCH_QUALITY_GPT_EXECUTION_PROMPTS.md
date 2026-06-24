# Search And Match Quality GPT Execution Prompts

## Purpose

This document provides phased GPT prompts for implementing the search and match quality program for the founder networking portal system.

Use these prompts after reading:

- [SEARCH_AND_MATCH_QUALITY.md](/Users/femiade/CoArray/docs/SEARCH_AND_MATCH_QUALITY.md:1)
- [TENANT_CONTROLLER_PORTFOLIO_INTELLIGENCE_RFC.md](/Users/femiade/CoArray/docs/TENANT_CONTROLLER_PORTFOLIO_INTELLIGENCE_RFC.md:1)
- [TRUST_PERMISSIONS_AND_POLICY.md](/Users/femiade/CoArray/docs/TRUST_PERMISSIONS_AND_POLICY.md:1)

## Shared Execution Contract

Every quality phase should follow this loop:

1. inspect the current ranking and retrieval behavior
2. implement the current phase only
3. audit whether quality actually improved and whether trust boundaries stayed intact
4. fix issues found during the audit
5. verify before moving on

Do not skip the audit loop.

## Shared Requirements

Before every phase, confirm:

- tenant-controller remains the owner of cross-portal matching logic
- tenant-safe discovery boundaries are already defined
- founder and operator surfaces are consuming shared capability outputs rather than recomputing local ranking logic
- quality changes have a measurable harness

## Shared Non-Negotiables

- Do not reintroduce raw `portal_state` scans for retrieval or matching.
- Do not build semantic search on unrestricted private fields.
- Do not tune ranking constants without fixtures and regression checks.
- Do not let UI components become the owner of ranking logic.
- Do not degrade explainability while improving scores.

## Shared Harness

Required verification:

- `./node_modules/.bin/tsc --noEmit --incremental false`

Preferred targeted tests after each phase:

- ranking primitive unit tests
- founder-match fixture tests
- search query golden tests
- intro recommendation regression tests
- mentor-match fixture tests
- reason/confidence snapshot tests

If Vitest is blocked locally, keep tests in place and report the exact blocker.

## Prompt 1: Evaluation Harness And Baseline

```md
<objective>
Implement phase 1 of the search and match quality roadmap.

Goal:
Create the evaluation harness and baseline fixtures so quality work can be measured instead of guessed.
</objective>

<context>
Repo root: `/Users/femiade/CoArray`

Read first:
- `docs/SEARCH_AND_MATCH_QUALITY.md`
- `src/lib/accelerator/tenant-controller/build-founder-match-edges.ts`
- `src/lib/accelerator/network-directory/search.ts`
- `src/lib/accelerator/network-directory/inference.ts`
- `src/lib/accelerator/founder-network.ts`
</context>

<tasks>
1. Create a dedicated quality evaluation area if needed.
2. Add founder-match fixtures, search-query fixtures, and negative cases.
3. Add deterministic tests for ranking and tie-breaking.
4. Add reason/output snapshots for representative scenarios.
</tasks>

<audit>
Audit for:
- fixture gaps
- unstable assertions
- poor coverage of low-signal and no-match cases
- missing baseline documentation
</audit>

<deliverable>
Report:
1. fixture sets added
2. evaluation harness added
3. baseline quality gaps identified for phase 2
</deliverable>
```

## Prompt 2: Stronger Founder Heuristic Ranking

```md
<objective>
Implement phase 2 of the search and match quality roadmap.

Goal:
Improve founder-to-founder ranking using richer deterministic heuristics and complementarity signals.
</objective>

<context>
Repo root: `/Users/femiade/CoArray`

Read first:
- `docs/SEARCH_AND_MATCH_QUALITY.md`
- phase-1 evaluation harness
- `src/lib/accelerator/tenant-controller/build-founder-match-edges.ts`
- `src/lib/accelerator/tenant-controller/capability-helpers.ts`
</context>

<tasks>
1. Expand founder match scoring to include stronger deterministic signals.
2. Add complementarity-aware scoring where one founder’s needs align with another’s strengths or expertise.
3. Add freshness/readiness/low-signal considerations if appropriate.
4. Preserve deterministic ordering and explainable reasons.
</tasks>

<audit>
Audit for:
- degraded determinism
- score inflation without usefulness improvement
- unreadable reasons
- regressions in negative/no-match cases
</audit>

<deliverable>
Report:
1. heuristic improvements added
2. fixture outcomes improved
3. remaining retrieval work for phase 3
</deliverable>
```

## Prompt 3: Hybrid Search

```md
<objective>
Implement phase 3 of the search and match quality roadmap.

Goal:
Upgrade query search from lexical-only toward a hybrid retrieval stack while preserving safe discovery boundaries.
</objective>

<context>
Repo root: `/Users/femiade/CoArray`

Read first:
- `docs/SEARCH_AND_MATCH_QUALITY.md`
- `docs/TRUST_PERMISSIONS_AND_POLICY.md`
- phase-1 harness
- `src/lib/accelerator/network-directory/search.ts`
- `src/lib/accelerator/network-directory/inference.ts`
- tenant discovery policy modules if they exist
</context>

<tasks>
1. Introduce a hybrid retrieval strategy:
   - lexical retrieval
   - semantic retrieval or embedding-backed candidate signals
   - merged shortlist
   - deterministic reranking
2. Ensure retrieval runs only on discoverable-safe fields.
3. Improve query-match quality without breaking current trust boundaries.
</tasks>

<audit>
Audit for:
- semantic retrieval on restricted fields
- degraded exact-match behavior
- unexplained score shifts
- duplicated retrieval logic between routes and controller modules
</audit>

<deliverable>
Report:
1. hybrid retrieval pieces added
2. trust-safe field boundaries preserved
3. remaining intro-quality work for phase 4
</deliverable>
```

## Prompt 4: Intro Recommendation Quality

```md
<objective>
Implement phase 4 of the search and match quality roadmap.

Goal:
Improve founder intro recommendations so they reflect usefulness, timing, and mutual fit rather than simple edge thresholds.
</objective>

<context>
Repo root: `/Users/femiade/CoArray`

Read first:
- `docs/SEARCH_AND_MATCH_QUALITY.md`
- `src/lib/accelerator/tenant-controller/build-controller-recommendations.ts`
- improved founder-edge outputs from phase 2
- operator workspace recommendation consumers
</context>

<tasks>
1. Upgrade intro recommendation logic to use stronger match quality features.
2. Add suppression or downranking for weak, stale, or low-signal intros.
3. Improve recommendation rationale quality.
4. Preserve explainability and deterministic behavior.
</tasks>

<audit>
Audit for:
- intros that are high-score but low-value
- repeated or duplicate intros
- rationales that do not explain why now
- drift between founder-facing and operator-facing recommendation quality
</audit>

<deliverable>
Report:
1. intro recommendation logic improved
2. recommendation quality evidence from fixtures
3. remaining mentor-matching work for phase 5
</deliverable>
```

## Prompt 5: Mentor Matching

```md
<objective>
Implement phase 5 of the search and match quality roadmap.

Goal:
Make mentor matching a real tenant-controller capability with ranked edges, reasons, and reusable outputs.
</objective>

<context>
Repo root: `/Users/femiade/CoArray`

Read first:
- `docs/SEARCH_AND_MATCH_QUALITY.md`
- mentor-related routes and components
- tenant-controller schema
- operator workspace docs
</context>

<tasks>
1. Define mentor-match edge types and matching logic.
2. Normalize mentor-side signals if needed.
3. Add ranked founder-to-mentor match capability outputs.
4. Add tests and adapters for current mentor assignment consumers where appropriate.
</tasks>

<audit>
Audit for:
- mentor matching hidden inside UI or route stubs
- missing mentor signal normalization
- low explainability
- trust/policy issues around mentor visibility
</audit>

<deliverable>
Report:
1. mentor matching capability added
2. current mentor consumers updated or staged
3. remaining reasons/confidence work for phase 6
</deliverable>
```

## Prompt 6: Reasons And Confidence

```md
<objective>
Implement phase 6 of the search and match quality roadmap.

Goal:
Improve explanation quality and make confidence signals explicit across search, founder matching, intro recommendations, and mentor matching.
</objective>

<context>
Repo root: `/Users/femiade/CoArray`

Read first:
- `docs/SEARCH_AND_MATCH_QUALITY.md`
- all prior phase outputs
- founder-facing and operator-facing match consumers
</context>

<tasks>
1. Add structured reason-building helpers where needed.
2. Add confidence scoring or confidence components for quality outputs.
3. Ensure founder-facing explanations are simpler and operator-facing explanations can be richer.
4. Keep reasons and confidence policy-safe.
</tasks>

<audit>
Audit for:
- confidence signals that are not explainable
- verbose or repetitive reasons
- founder surfaces exposing too much internal scoring detail
- inconsistent explanation behavior across surfaces
</audit>

<deliverable>
Report:
1. reason-generation improvements added
2. confidence model added
3. remaining audit work for phase 7
</deliverable>
```

## Prompt 7: End-To-End Quality Audit

```md
<objective>
Run the end-to-end search and match quality audit after phases 1-6 are complete.

Goal:
Verify that search, matching, intros, mentor recommendations, reasons, and confidence all improved while preserving determinism, trust boundaries, and maintainability.
</objective>

<context>
Repo root: `/Users/femiade/CoArray`

Read:
- `docs/SEARCH_AND_MATCH_QUALITY.md`
- all quality implementation modules
- relevant founder, operator, and route consumers
</context>

<tasks>
1. Audit retrieval quality.
2. Audit ranking quality.
3. Audit intro recommendation quality.
4. Audit mentor matching quality.
5. Audit explanation and confidence quality.
6. Fix structural quality gaps found during the audit.
</tasks>

<deliverable>
Report:
1. final quality completion status
2. major gains achieved
3. remaining risks or follow-up work
4. verification summary
</deliverable>
```

## Recommended Order

Run the prompts in this order:

1. evaluation harness and baseline
2. stronger founder heuristic ranking
3. hybrid search
4. intro recommendation quality
5. mentor matching
6. reasons and confidence
7. end-to-end quality audit

Do not start hybrid search before phase 1 is complete.

The harness is the load-bearing first step.
