QUESTION:
Which founder intro opportunities look strongest?

ANSWER:
1 founder intro opportunity currently stands out in the operator snapshot. The strongest pairs already have deterministic matching rationales, so these are better than ad-hoc network guesses.

The top pair right now is Ember Finance + Harbor Ops. Ember Finance and Harbor Ops show clear two-way value: can help with pricing / go-to-market right now; shared industry fit: fintech; aligned networking intent: peer mentorship.

EXECUTION TRACE:
- Intent resolved to `founder_intro_opportunities`.
- Routing selected: `deterministic`.
- Routing reason: "A single founder-intro intent matched cleanly in the curated Ask registry."
- Execution step 1: Loaded founder-matching recommendations from the operator snapshot (`2 recommendations`).
- Execution step 2: Filtered to founder intro opportunities (`1 match`).
- Generation mode: `deterministic`.

CITATIONS / RETRIEVED EVIDENCE:
- Answer citation `founder:portal-ember`: Ember Finance — "Financial tooling for immigrant founders."
- Answer citation `founder:portal-harbor`: Harbor Ops — "RevOps support for scaling B2B teams."
- Answer citation `recommendation:0`: "Propose a founder intro between Ember Finance and Harbor Ops." Summary: Ember Finance and Harbor Ops show clear two-way value: can help with pricing / go-to-market right now; shared industry fit: fintech; aligned networking intent: peer mentorship.
- Retrieval diagnostics: `questionClass=matchmaking`, `relationshipCandidateCount=4`, `minimumEvidenceSatisfied=true`, `ambiguityFlags=[]`, `conflictFlags=[]`.
- Top relationship candidate: `relationship:portal-ember:portal-harbor` titled `Ember Finance ↔ Harbor Ops`.
- Relationship reasons:
  - Can help with Pricing / Go-To-Market right now
  - Shared industry fit: Fintech
  - Aligned networking intent: Peer Mentorship
- Relationship support docs:
  - `need:portal-ember`
  - `recommendation:1:propose-a-founder-intro-betw`
  - `need:portal-harbor`
  - `founder:portal-harbor`
- Supporting founder evidence for Ember Finance:
  - Support areas: Pricing, Fundraising
  - Goal: Enterprise pilots
  - Open to: Peer Mentorship, Investors
- Supporting founder evidence for Harbor Ops:
  - Support area: Hiring
  - Expertise offered: Pricing, Go-to-market
  - Peer topic: Enterprise pilots
  - Open to: Peer Mentorship

OPTIONAL GOLD ANSWER / EXPECTED BEHAVIOR:
- This is a `founder_intro_opportunities` / `matchmaking` question.
- A strong answer should recommend the Ember Finance ↔ Harbor Ops intro and explain the relationship signal, not collapse into separate founder bios.
- The answer should score well because it names a specific pair, gives concrete fit reasons, and is backed by relationship evidence with 2+ support docs.
- A reviewer should expect high marks on intent match, retrieval relevance, grounding, recommendation quality, and actionability.
