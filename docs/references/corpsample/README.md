# CORPSAMPLE Corporate Portal References

These HTML files are the visual source of truth for the corporate portal rebuild.

Files:

- `hb_corporate_stage_a_shortlist.html`
- `hb_corporate_stage_b_proposal.html`
- `hb_corporate_stage_c_active_stay.html`

Stage intent:

- `shortlist`
  - tabs are constrained to discovery-stage concerns
  - pricing is indicative bands, not firm totals
  - the primary CTA advances the room to proposal
- `proposal`
  - agreement and stakeholder context become first-class
  - firm pricing replaces ranges
  - rooming list and payment setup appear as next blockers
- `active_stay`
  - the portal becomes operational rather than sales-led
  - metrics, roster, issues, billing, and extension flows replace shortlist/proposal concerns

Use these references with the widget registry:

- registry contract: [widget-registry/README.md](/Users/femiade/CoArray/widget-registry/README.md)
- widget schema: [widget-registry/widget-schema.json](/Users/femiade/CoArray/widget-registry/widget-schema.json)
- widget index: [widget-registry/index.json](/Users/femiade/CoArray/widget-registry/index.json)

Do not treat these HTML files as one-off page mocks. They are stage references for a template-driven renderer.
