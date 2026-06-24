# Search And Match Quality Execution Order

## Purpose

This document defines the execution order for the search and match quality program for the founder networking portal system.

It is the loopable runbook for improving search, retrieval, ranking, intros, mentor matching, and explanations without destabilizing the architecture or breaking trust boundaries.

Use this alongside:

- [SEARCH_AND_MATCH_QUALITY.md](/Users/femiade/CoArray/docs/SEARCH_AND_MATCH_QUALITY.md:1)
- [SEARCH_AND_MATCH_QUALITY_GPT_EXECUTION_PROMPTS.md](/Users/femiade/CoArray/docs/SEARCH_AND_MATCH_QUALITY_GPT_EXECUTION_PROMPTS.md:1)

## Pre-Start Requirements

Before starting this runbook, the following should already be true:

1. the portfolio system is stable enough that matching inputs are trustworthy
2. the tenant-controller system owns cross-portal matching and recommendation logic
3. trust and discovery boundaries are defined
4. operator workspace and background jobs have a stable enough direction to consume improved quality outputs

In practice, these upstream docs should already exist and be treated as prerequisites:

- [BFN_PORTFOLIO_WIDGET_SYSTEM_RFC.md](/Users/femiade/CoArray/docs/BFN_PORTFOLIO_WIDGET_SYSTEM_RFC.md:1)
- [TENANT_CONTROLLER_PORTFOLIO_INTELLIGENCE_RFC.md](/Users/femiade/CoArray/docs/TENANT_CONTROLLER_PORTFOLIO_INTELLIGENCE_RFC.md:1)
- [TRUST_PERMISSIONS_AND_POLICY.md](/Users/femiade/CoArray/docs/TRUST_PERMISSIONS_AND_POLICY.md:1)
- [OPERATOR_WORKSPACE.md](/Users/femiade/CoArray/docs/OPERATOR_WORKSPACE.md:1)
- [BACKGROUND_JOBS_AND_PERSISTENCE.md](/Users/femiade/CoArray/docs/BACKGROUND_JOBS_AND_PERSISTENCE.md:1)

## Core Rule

Quality work should improve the current capability stack, not bypass it.

Do not use this program as a reason to invent:

- a separate search truth model
- a UI-owned ranking engine
- a semantic retrieval path that ignores trust policy
- an unmeasured “feels better” tuning cycle

## Execution Loop

Every stage in this runbook follows the same pattern:

1. inspect the current baseline
2. implement the current stage only
3. audit the results against fixtures, trust boundaries, and downstream consumers
4. fix the issues found during the audit
5. verify
6. only then move to the next stage

## Stage 0: Baseline Quality Audit

Goal:

- understand the current search and match behavior before changing it

Audit:

- current founder-match heuristics
- current directory search quality
- current AI inference behavior
- current intro recommendation quality
- current mentor-related gaps
- current reason quality

Done when:

- the existing quality baseline is explicit enough to improve safely

Loop-back rules:

- if matching is still architecturally unstable -> loop back to tenant-controller completion
- if discoverability boundaries are unclear -> loop back to trust/policy enforcement
- if founder portal truth is still unstable -> loop back to portfolio-system cleanup

## Stage 1: Evaluation Harness And Baseline

Use prompt 1 from [SEARCH_AND_MATCH_QUALITY_GPT_EXECUTION_PROMPTS.md](/Users/femiade/CoArray/docs/SEARCH_AND_MATCH_QUALITY_GPT_EXECUTION_PROMPTS.md:1).

Goal:

- make quality measurable

Output:

- fixture sets
- deterministic search and match tests
- baseline snapshots

Do not proceed until:

- founder-match goldens exist
- search-query goldens exist
- negative/no-match cases exist
- deterministic tie-break coverage exists

## Stage 2: Stronger Founder Heuristic Ranking

Use prompt 2.

Goal:

- improve founder match quality with better deterministic heuristics

Primary dependency:

- stage 1 harness must already be in place

Loop-back rule:

If stage 2 improvements cannot be measured clearly, loop back to stage 1 and strengthen the fixture harness first.

## Stage 3: Hybrid Search

Use prompt 3.

Goal:

- improve retrieval quality using a safe hybrid search approach

Primary dependency:

- trust-safe discovery policy must already be clear

Loop-back rule:

If stage 3 reveals unsafe field usage or unclear discoverability boundaries, loop back to trust/policy enforcement before continuing.

## Stage 4: Intro Recommendation Quality

Use prompt 4.

Goal:

- improve how and when the system recommends founder intros

Primary dependency:

- stronger founder match edges should already exist

Loop-back rule:

If intro quality still depends mostly on naive edge thresholds, loop back to stage 2 rather than compensating with recommendation hacks.

## Stage 5: Mentor Matching

Use prompt 5.

Goal:

- make mentor matching a real capability with ranked outputs

Primary dependency:

- the quality harness should already exist

Loop-back rule:

If mentor matching lacks normalized mentor signals or clean ownership, loop back to capability design before wiring UI consumers.

## Stage 6: Reasons And Confidence

Use prompt 6.

Goal:

- make outputs easier to trust and easier to act on

Primary dependency:

- retrieval and ranking quality should already be directionally improved

Loop-back rule:

If reasons become verbose or confidence becomes arbitrary, loop back to the underlying ranking stages instead of papering over weak signals with presentation logic.

## Stage 7: End-To-End Quality Audit

Use prompt 7.

Goal:

- confirm the quality program improved usefulness, not just complexity

Audit dimensions:

- retrieval quality
- founder-match quality
- intro usefulness
- mentor-match quality
- explanation quality
- confidence usefulness
- trust/policy compliance
- maintainability

Done when:

- the system is materially better and still understandable

## Loop-Back Rules

When the final audit finds a problem, loop back to the earliest broken layer:

- fixture or measurement gap -> Stage 1
- heuristic ranking weakness -> Stage 2
- retrieval weakness -> Stage 3
- intro-quality weakness -> Stage 4
- mentor-capability weakness -> Stage 5
- explanation/confidence weakness -> Stage 6

Do not patch late-stage symptoms if the underlying ranking layer is weak.

## Recommended Full Run Order

1. Stage 0 baseline quality audit
2. Stage 1 evaluation harness and baseline
3. Stage 2 stronger founder heuristic ranking
4. Stage 3 hybrid search
5. Stage 4 intro recommendation quality
6. Stage 5 mentor matching
7. Stage 6 reasons and confidence
8. Stage 7 end-to-end quality audit

## Completion Standard

This runbook is complete when:

- quality is measured with a durable harness
- founder matching is stronger than first-pass overlap scoring
- search retrieval is materially better and still trust-safe
- intro recommendations are more actionable
- mentor matching is a real capability
- reasons are clearer
- confidence is explicit enough to support user trust
- downstream founder and operator surfaces can consume quality outputs without recomputing local logic

## What Comes After This

After this runbook is green, the next maturity step should be operational improvement:

- continuous quality monitoring
- offline evaluation dashboards
- configurable ranking experiments
- safe A/B testing for retrieval and recommendation changes

But do not start experimentation until the first full quality harness is stable.
