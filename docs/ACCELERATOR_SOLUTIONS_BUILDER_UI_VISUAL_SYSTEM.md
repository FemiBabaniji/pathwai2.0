# Solutions Builder UI Visual System Contract

## Principle

The builder must look like a disciplined internal control surface. It should
feel closer to Stripe Dashboard, Airtable Interface Designer, and the existing
Accelerator workspace than to a landing page, kanban board, or custom design
tool.

No visual flourish may compete with the data.

## Width

Allowed widths:

| Element | Width |
| --- | --- |
| Normal page content | `1120px` max |
| Wide operational page | `1180px` max |
| Absolute page ceiling | `1240px` max |
| Detail drawer | `420px` |
| Failure/release drawer | `480px` |
| Focus workflow panel | `720px` to `840px` |
| Table min width | `860px` |
| Form control in row | `360px` max |
| Explanatory text | `56ch` max |

Rules:

- no full-bleed builder canvas
- no centered narrow marketing column
- no content wider than `1240px`
- no drawer wider than `520px`
- no uncontrolled `w-full` forms inside wide rows

## Spacing

Allowed spacing scale:

```text
2, 4, 6, 8, 10, 12, 16, 20, 24, 28, 32, 40, 48
```

Required defaults:

| Surface | Value |
| --- | --- |
| Desktop page padding | `24px` or `28px` |
| Mobile page padding | `16px` |
| Sticky bar padding | `12px 24px` |
| Section gap | `24px` |
| Toolbar gap | `8px` to `10px` |
| Form row vertical padding | `12px` |
| Table cell padding | `12px 16px` |
| Drawer header/footer padding | `16px` |
| Drawer body gap | `16px` |
| Button internal gap | `6px` to `8px` |

Forbidden:

- arbitrary spacing values outside the scale
- stacked page sections with more than `32px` gap
- table rows taller than `64px` unless a secondary line is required
- dense controls below `28px` height

## Type

Allowed sizes:

```text
10.5, 11, 11.5, 12, 12.5, 13, 14, 15, 16, 18, 20, 22, 26
```

Required hierarchy:

| Role | Size | Weight | Line height |
| --- | --- | --- | --- |
| Page title | `20px` or `22px` | `500` or `600` | `1.2` |
| Section title | `13px` to `15px` | `500` | `1.35` |
| Table primary | `13px` or `14px` | `500` | `1.35` |
| Table secondary | `11.5px` or `12px` | `400` | `1.4` |
| Metadata | `11px` to `12px` | `400` | `1.35` |
| Label | `10.5px` or `11px` | `500` | `1.2` |
| Metric | `20px` to `26px` | `500` | `1.05` |
| Button | `12px` or `12.5px` | `500` | `1.15` |

Rules:

- no hero typography
- no viewport-scaled type
- no serif headings in the builder
- no arbitrary negative tracking
- labels may use uppercase with `0.04em` to `0.10em`
- numbers in metrics, counts, duration, and versions must use tabular numbers

## Color

Allowed tokens:

```text
canvas: #FBFBFA
surface: #FFFFFF
surfaceMuted: #F6F5F2
hover: #F1F0EC
text: #1B1B18
textMuted: #46443E
textSoft: #87857C
textFaint: #B6B3A8
line: rgba(27, 27, 24, 0.08)
lineStrong: rgba(27, 27, 24, 0.14)
accentBlue: #2F5DD7
accentPurple: #5B3FCC
success: #1F7A4D
warning: #B07300
danger: #B43A3A
```

Rules:

- one accent family per screen
- status colors must map to state semantics
- no gradients
- no decorative blobs
- no one-off color literals
- no dark panels except menus/tooltips where existing primitives require them

## Radius And Shadow

Allowed radius:

| Element | Radius |
| --- | --- |
| Table shell | `8px` |
| Drawer/panel | `8px` to `10px` |
| Buttons | `6px` or `7px` |
| Inputs/search | `6px` or `7px` |
| Menu rows | `4px` |
| Badges | `4px` |
| Status pills | full radius |

Rules:

- no production card radius above `10px`
- no nested rounded cards
- use border before shadow
- max shadow: `0 1px 2px rgba(27,27,24,0.06)`
- drawer shadow may use existing workspace drawer shadow only

## Icons

Rules:

- use `lucide-react`
- icon-only buttons are `28px` square
- normal action icons are `13px` to `15px`
- section icons are `14px` to `16px`
- never draw custom SVG icons when lucide has an equivalent
- every icon-only button needs `title` or `aria-label`

## Density

Required feel:

- compact, not cramped
- table-first, not card-first
- three information layers max in a row:
  primary text, secondary metadata, status/action
- every row must be scannable in under one second
- avoid paragraphs inside tables
