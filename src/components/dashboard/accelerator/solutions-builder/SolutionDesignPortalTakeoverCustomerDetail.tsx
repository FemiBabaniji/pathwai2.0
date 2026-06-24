import { buildPortalWidgetCompactDraft, buildPortalWidgetWorkspaceModel } from "./SolutionDesignPortalWidgetRegistry";
import { PortalTakeoverDocumentsWorkspace } from "./SolutionDesignPortalTakeoverDocumentsWorkspace";
import { memberFacingLabel, sampleText } from "./SolutionDesignPortalTakeoverSamples";
import type { ReadyDesignData } from "./questionnaire/SolutionDesignWorkspaceState";

type PreviewBlock = ReadyDesignData["builder"]["previewBlocks"][number];
type PreviewTokenValues = Record<string, string>;

export function PortalTakeoverCustomerDetail({
  block,
  tokenValues,
}: {
  block: PreviewBlock;
  tokenValues: PreviewTokenValues;
}) {
  if (isDocumentsBlock(block)) {
    return <PortalTakeoverDocumentsWorkspace block={block} tokenValues={tokenValues} />;
  }

  const detail = customerDetailModel(block, tokenValues);
  return (
    <div className={`portal-takeover-detail is-${detail.surface}`} aria-label={`${block.title} details`}>
      <div className="portal-takeover-detail-body">
        <div className="portal-takeover-detail-primary">
          <section className="portal-takeover-workspace-hero">
            <div className="portal-takeover-detail-label">{detail.eyebrow}</div>
            <h3>{detail.title}</h3>
            <p>{detail.summary}</p>
            {detail.highlights.length ? (
              <div className="portal-takeover-detail-highlights">
                {detail.highlights.map((row) => (
                  <span key={row.label}>{row.value}</span>
                ))}
              </div>
            ) : null}
            {detail.callout ? (
              <div className="portal-takeover-workspace-callout">
                <span>{detail.callout.label}</span>
                <strong>{detail.callout.value}</strong>
              </div>
            ) : null}
          </section>
          <div className="portal-takeover-detail-section-grid">
            {detail.sections.map((section) => (
              <PortalTakeoverDetailSection key={section.id} section={section} tokenValues={tokenValues} />
            ))}
          </div>
        </div>
        <aside className="portal-takeover-mapping-panel" aria-label={`${block.title} mapping`}>
          <div className="portal-takeover-detail-label">{detail.mapping.label}</div>
          <div className="portal-takeover-mapping-summary">
            <strong>{detail.mapping.summary}</strong>
          </div>
          {detail.mapping.rows.length ? (
            <div className="portal-takeover-mapping-fields">
              {detail.mapping.rows.map((row, index) => (
                <span key={`mapping.${index}.${row.label}`}>{row.value}</span>
              ))}
            </div>
          ) : null}
        </aside>
      </div>
    </div>
  );
}

function PortalTakeoverDetailSection({
  section,
  tokenValues,
}: {
  section: ReturnType<typeof customerDetailModel>["sections"][number];
  tokenValues: PreviewTokenValues;
}) {
  return (
    <section className={`portal-takeover-detail-section is-${section.variant}`}>
      <div className="portal-takeover-detail-label">{section.label}</div>
      <div className={`portal-takeover-detail-list is-${section.variant}`}>
        {section.rows.map((row, index) => (
          <div className="portal-takeover-detail-line" key={`${section.id}.${index}.${row.label}`}>
            <span>{memberFacingLabel(row.label)}</span>
            <strong>{sampleText(row.value, tokenValues)}</strong>
          </div>
        ))}
      </div>
    </section>
  );
}

function customerDetailModel(block: PreviewBlock, tokenValues: PreviewTokenValues) {
  const compact = buildPortalWidgetCompactDraft(block);
  const workspace = buildPortalWidgetWorkspaceModel(block);
  const customerCopy = customerWorkspaceCopy(block, compact, workspace, tokenValues);
  const mappingRows = (block.mappingItems?.length ? block.mappingItems : compact.rows)
    .slice(0, 5)
    .map((row) => ({ label: memberFacingLabel(row.label), value: sourceFieldLabel(row.value) }));
  const sections = workspace.sections
    .filter((section) => !isOperatorSection(section.label))
    .map((section) => ({
      id: section.id,
      label: customerSectionLabel(section.label),
      rows: (section.rows ?? []).map((row) => ({ label: sampleText(row.label, tokenValues), value: row.value })),
      variant: section.variant,
    }))
    .filter((section) => section.rows.length);
  const key = `${block.widgetId} ${block.title}`.toLowerCase();
  const customerSections = key.includes("metric") || key.includes("venture")
    ? ventureWorkspaceSections(compact.rows, tokenValues)
    : sections;
  return {
    callout: customerCallout(key, tokenValues),
    eyebrow: "Workspace",
    highlights: (workspace.tags ?? compact.chips ?? []).slice(0, 3)
      .map((row) => ({ label: row.label, value: sampleText(row.value, tokenValues) })),
    mapping: {
      label: "Populates",
      rows: mappingRows,
      summary: `${block.title} workspace`,
    },
    sections: customerSections.length ? customerSections : [{
      id: "details",
      label: "Details",
      rows: compact.rows.map((row) => ({ label: row.label, value: row.value })),
      variant: "rows",
    }],
    summary: customerCopy.summary,
    surface: "standard",
    title: customerCopy.title,
  };
}

function ventureWorkspaceSections(
  sourceRows: ReturnType<typeof buildPortalWidgetCompactDraft>["rows"],
  tokenValues: PreviewTokenValues,
) {
  const rows = sourceRows.map((row) => ({
    label: memberFacingLabel(row.label),
    value: sampleText(row.value, tokenValues),
  }));
  const [primary, secondary, tertiary] = rows;
  return [
    {
      id: "company-snapshot",
      label: "Company snapshot",
      rows: [
        { label: primary?.label ?? "Stage", value: primary?.value ?? sampleText("{datapack.startup.stage}", tokenValues) },
        { label: "Market", value: sampleText("{datapack.startup.industry}", tokenValues) },
        { label: secondary?.label ?? "Revenue", value: secondary?.value ?? "Not shared" },
      ],
      variant: "rows",
    },
    {
      id: "operating-context",
      label: "Operating context",
      rows: [
        { label: "Focus", value: sampleText("{datapack.startup.oneLiner}", tokenValues) },
        { label: "Customer", value: "Community clinics" },
        { label: tertiary?.label ?? "Program", value: tertiary?.value ?? "Not shared" },
      ],
      variant: "rows",
    },
    {
      id: "current-needs",
      label: "Current needs",
      rows: [
        { label: "Looking for", value: sampleText("{datapack.networking.openTo}", tokenValues) },
        { label: "Support ask", value: sampleText("{datapack.networking.supportQuestions}", tokenValues) },
        { label: "Next action", value: sampleText("{workflow.open_to_connection_request}", tokenValues) },
      ],
      variant: "rows",
    },
    {
      id: "program-signals",
      label: "Program signals",
      rows: [
        { label: "Profile status", value: "Ready for intros" },
        { label: "Last synced", value: sampleText("{projection.updatedAt}", tokenValues) },
      ],
      variant: "rows",
    },
  ];
}

function customerCallout(key: string, tokenValues: PreviewTokenValues) {
  if (key.includes("metric") || key.includes("venture")) {
    return {
      label: "Currently seeking",
      value: sampleText("{datapack.networking.openTo}", tokenValues),
    };
  }
  if (key.includes("open")) {
    return {
      label: "Next action",
      value: sampleText("{workflow.open_to_connection_request}", tokenValues),
    };
  }
  return null;
}

function customerWorkspaceCopy(
  block: PreviewBlock,
  compact: ReturnType<typeof buildPortalWidgetCompactDraft>,
  workspace: ReturnType<typeof buildPortalWidgetWorkspaceModel>,
  tokenValues: PreviewTokenValues,
) {
  const key = `${block.widgetId} ${block.title}`.toLowerCase();
  if (key.includes("metric") || key.includes("venture")) {
    return {
      summary: sampleText("{datapack.startup.oneLiner}", tokenValues),
      title: sampleText("{datapack.startup.name}", tokenValues),
    };
  }
  if (key.includes("open")) {
    return {
      summary: "Current asks and support opportunities for the member.",
      title: "Mentors and pilot partners",
    };
  }
  return {
    summary: sampleText(workspace.body ?? compact.body ?? compact.caption ?? block.mappingSummary, tokenValues),
    title: sampleText(workspace.title || compact.title || block.title, tokenValues),
  };
}

function humanizeMapping(value: string) {
  return value.replace(/[_-]/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function sourceFieldLabel(value: string) {
  const token = value.match(/\{([^{}]+)\}/)?.[1] ?? value;
  const words = (token.split(".").at(-1) ?? token)
    .replace(/\[\d+\]/g, "")
    .replace(/([a-z])([A-Z])/g, "$1 $2");
  return humanizeMapping(words).replace(/\bTo\b/g, "to");
}

function isOperatorSection(label: string) {
  return /runtime|contract|render/i.test(label);
}

function customerSectionLabel(label: string) {
  if (/venture brief/i.test(label)) return "Company details";
  if (/program signals/i.test(label)) return "Program signals";
  if (/currently seeking/i.test(label)) return "Support needed";
  if (/document shelf/i.test(label)) return "Documents";
  if (/portal events/i.test(label)) return "Recent activity";
  return label;
}

function isDocumentsBlock(block: PreviewBlock) {
  return `${block.widgetId} ${block.title}`.toLowerCase().includes("document");
}
