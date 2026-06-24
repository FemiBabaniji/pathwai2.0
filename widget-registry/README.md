# HB Widget Registry

The registry is the source of truth for every widget the portal rendering engine can compose. Templates reference widgets through it. Data packs declare their schema against it. Rules target widgets listed in it. If something is not here, it does not exist.

This registry is intentionally machine-parseable, self-validating, and framework-agnostic. It is not the render layer. It is the contract the render layer must obey.

## File layout

```text
widget-registry/
├── widget-schema.json
├── registry-index-schema.json
├── index.json
├── widgets/
│   ├── revenue_projection.json
│   ├── nda_gate.json
│   ├── team_roster.json
│   └── testimonials.json
```

`widget-schema.json` defines the shape every widget file must conform to.

`registry-index-schema.json` defines the root index shape so the index can be validated independently.

`index.json` is the version-pinned list of widgets that actually exist and are available to the rest of the system.

`widgets/*.json` are the individual widget definitions. One file per widget keeps diffs readable and ownership clear.

## Validation contract

Every widget file must validate against `widget-schema.json`. The root index must validate against `registry-index-schema.json`.

Example:

```bash
npx ajv-cli validate -s widget-registry/widget-schema.json -d "widget-registry/widgets/*.json"
npx ajv-cli validate -s widget-registry/registry-index-schema.json -d widget-registry/index.json
```

Validation should catch:

- missing required fields such as `id`, `name`, `version`, `family`, or `status`
- invalid enum values for families, stages, customer types, and statuses
- malformed pack field paths
- malformed `conditional_render` expressions
- root index entries that point at files that do not exist in the registry

If a widget file does not validate, it cannot be published to the registry.

## Adding a widget

1. Create `widgets/{id}.json`.
2. Fill every required field. If `required_pack_fields` is not clear, the widget is not ready to ship.
3. Validate the widget file against `widget-schema.json`.
4. Add the widget to `index.json` with the pinned file, version, family, and status.
5. Recompute `family_counts` and `status_counts`.
6. Only after that should templates or rules reference the widget ID.

The index must only contain widget entries that have real definition files. Future or planned widgets belong in docs until their file exists.

## Upgrading a widget

Widgets follow semver.

- patch: copy or text fixes, default tweaks, non-breaking clarifications
- minor: new optional fields or config options
- major: renamed required fields, removed required fields, breaking config changes

Breaking changes should publish a new widget file and deprecate the old one rather than silently rewriting the existing definition.

## Rendering flow

1. Load the client data pack.
2. Resolve `customer_type` and `stage`.
3. Load the stage template recipe for `(customer_type, stage)`.
4. Resolve each widget ID through `index.json`.
5. For each widget:
   - validate `customer_type`
   - validate `stage`
   - validate all `required_pack_fields`
   - evaluate `conditional_render` if present
6. Compose the surviving widgets in template order.
7. Apply rule-engine adjustments.
8. Render.

Widgets do not know about other widgets. Cross-widget coordination lives at the template or rule layer.

## Conditional render language

Widgets may declare a `conditional_render` expression using a serialized JSON-logic-style object. The registry stores data, not code.

Supported operators:

- `eq`
- `neq`
- `gt`
- `gte`
- `lt`
- `lte`
- `in`
- `contains`
- `all`
- `any`
- `not`
- `var`

Expressions that reference unknown variables should evaluate to falsy so the safe default is "do not render."

## Status lifecycle

Widgets move through four statuses:

```text
reserved -> experimental -> active -> deprecated
```

- `reserved`: known shape, not yet active in the system
- `experimental`: implemented but not production-default
- `active`: production widget
- `deprecated`: still supported for compatibility but removed from new templates

## What this registry does not include

Deliberately excluded:

- rendering code
- tenant theming
- template definitions
- permissions and access control
- analytics event payloads
- i18n copy catalogs

Those belong in adjacent layers. This registry stays boring on purpose so additions are cheap and diffs are auditable.
