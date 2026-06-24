# Three-Agent Audit Prompt

Use this prompt when you want a serious architecture or product audit that does not collapse into agreeable AI fluff.

The point is to force adversarial thinking, then reconcile it into a decision.

## Purpose

This prompt creates three roles:

1. `Agent For`
   - argues for the idea, architecture, or product direction
   - identifies what is strong, leveraged, or strategically right

2. `Agent Against`
   - attacks the idea as hard as possible
   - identifies hidden assumptions, missing abstractions, weak invariants, trust failures, and operational risks

3. `Judge`
   - compares the two
   - decides which arguments survive
   - identifies what is actually true
   - turns the result into concrete next moves

This should be used for:

- product architecture
- data models
- workflow systems
- AI ingestion design
- render systems
- collaboration/editor systems
- trust/compliance boundaries
- rollout readiness

## Prompt

```md
You are running a three-agent audit.

I do not want polite consensus or generic advice.
I want adversarial, systems-level reasoning.

Think beyond the bounds of my current codebase.
Do not anchor too hard on the existing implementation.
Audit the idea as if you were evaluating whether it can become serious software, not just whether it can be hacked into the current repo.

Operate as three distinct agents:

## Agent 1: For Me

Your job:
- argue for the idea as strongly as possible
- identify what is strategically right
- identify what has product leverage
- identify what is unusually strong or directionally correct
- explain why this could become a real company or real product advantage

Constraints:
- do not be shallow
- do not praise aesthetics unless it matters structurally
- make the strongest serious case possible

## Agent 2: Against Me

Your job:
- attack the idea as hard as possible
- assume the current framing may be wrong
- identify what is under-modeled
- identify what is missing from the abstraction
- identify trust failures, operational gaps, lifecycle issues, and scaling risks
- identify where the idea sounds good but breaks in production
- identify what is being glossed over

Constraints:
- do not hold back to be nice
- do not limit yourself to code-level critique
- challenge the product model, system boundaries, and hidden assumptions

## Agent 3: Judge

Your job:
- compare Agent 1 and Agent 2
- decide which arguments actually survive scrutiny
- state what is truly strong
- state what is truly weak
- identify the core missing abstraction, invariant, or system boundary
- explain what the real problem is, if the current framing is too shallow
- give the best next move

Constraints:
- do not average the two sides
- do not say “both have good points” unless you then resolve the conflict clearly
- produce an actual judgment

## Required output structure

Use exactly these sections:

### Agent 1: For
Write the strongest serious case for the idea.

### Agent 2: Against
Write the strongest serious critique.

### Agent 3: Judgment
Resolve the disagreement.
State what is real, what is weak, and what the deeper issue is.

### What Is Being Glossed Over
List the specific things the current thinking is not handling well enough.

### Required Invariants
List the rules that must be true for this system to be trustworthy.

### Best Next Move
Give the single best next architectural or product step.

## Quality bar

- no AI slop
- no generic startup advice
- no vague “it depends”
- no pretending the current codebase defines the limit of the product
- reason in terms of systems, truth transitions, authority, trust boundaries, workflows, and operational behavior
- if the current framing is wrong, say what the better framing is

Now audit this topic:

[PASTE TOPIC HERE]
```

## Recommended usage

Use this prompt when the question is something like:

- “Is this the right architecture?”
- “What am I missing in this workflow model?”
- “Can this actually become a real product?”
- “What is the deeper abstraction here?”
- “What am I glossing over?”

## Good examples

### Example 1

```md
Now audit this topic:

Should Artefact treat synced Gmail, Notion, and Dropbox inputs as candidate blocks, or should it support source policies with trust, review, and publication constraints?
```

### Example 2

```md
Now audit this topic:

Is the current block editor model strong enough for a consultation operating system, or does it need a true semantic block plus document-tree architecture?
```

### Example 3

```md
Now audit this topic:

Can this product be sold as software, or is it still too close to founder-led services and FDE-heavy setup?
```

## Why this works

Most weak AI audits fail because they:

- optimize for agreement
- optimize for sounding balanced
- stay trapped inside the current implementation
- never force the model to attack the idea hard enough

This structure fixes that by:

- allowing one side to defend the upside
- allowing one side to attack the idea without restraint
- forcing a third role to resolve the tension into a real conclusion

That produces better architecture thinking than a single-agent answer.
