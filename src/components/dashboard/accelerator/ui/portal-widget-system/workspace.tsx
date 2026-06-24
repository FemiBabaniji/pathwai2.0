import type { ReactNode } from "react";
import { workspacePreviewClassNames } from "../AcceleratorWorkspaceBuilderTokens";
import type {
  PortalWidgetRow,
  PortalWidgetTokenRender,
  PortalWidgetWorkspaceModel,
  PortalWidgetWorkspaceSection,
} from "./types";

export function PortalWidgetWorkspaceMechanism({
  model,
  renderToken,
}: {
  model: PortalWidgetWorkspaceModel;
  renderToken: PortalWidgetTokenRender;
}) {
  return (
    <article className={workspacePreviewClassNames.workspace}>
      <header className={workspacePreviewClassNames.workspaceHeader}>
        {model.avatar ? (
          <div className={workspacePreviewClassNames.workspaceAvatar}>{renderToken(model.avatar)}</div>
        ) : null}
        <div className={workspacePreviewClassNames.workspaceBody}>
          <div className={workspacePreviewClassNames.workspaceEyebrow}>{model.eyebrow}</div>
          <h1 className={workspacePreviewClassNames.workspaceName}>{renderToken(model.title)}</h1>
          {model.metaRows?.length ? (
            <div className={workspacePreviewClassNames.workspaceMeta}>
              {model.metaRows.map((row) => (
                <span key={row.label}>{renderToken(row.value)}</span>
              ))}
            </div>
          ) : null}
        </div>
      </header>
      {model.body ? (
        <section className={workspacePreviewClassNames.workspaceSummary}>
          <div className={workspacePreviewClassNames.workspaceSummaryText}>{renderToken(model.body)}</div>
          {model.tags?.length ? <PortalWorkspacePills rows={model.tags} renderToken={renderToken} /> : null}
        </section>
      ) : null}
      {model.sections.map((section) => (
        <PortalWorkspaceSection key={section.id} renderToken={renderToken} section={section} />
      ))}
    </article>
  );
}

function PortalWorkspaceSection({
  renderToken,
  section,
}: {
  renderToken: PortalWidgetTokenRender;
  section: PortalWidgetWorkspaceSection;
}) {
  return (
    <section className={workspacePreviewClassNames.workspaceSection}>
      <div className={workspacePreviewClassNames.workspaceSectionHeader}>
        <h2 className={workspacePreviewClassNames.workspaceSectionTitle}>{section.label}</h2>
        {section.meta ? <span className={workspacePreviewClassNames.workspaceSectionMeta}>{section.meta}</span> : null}
      </div>
      {renderWorkspaceSectionBody(section, renderToken)}
    </section>
  );
}

function renderWorkspaceSectionBody(
  section: PortalWidgetWorkspaceSection,
  renderToken: PortalWidgetTokenRender,
) {
  if (section.variant === "facts") return <PortalWorkspaceFacts rows={section.rows ?? []} renderToken={renderToken} />;
  if (section.variant === "links") return <PortalWorkspaceLinks rows={section.rows ?? []} renderToken={renderToken} />;
  if (section.variant === "pills") return <PortalWorkspacePills rows={section.rows ?? []} renderToken={renderToken} />;
  if (section.variant === "timeline") return <PortalWorkspaceTimeline rows={section.rows ?? []} renderToken={renderToken} />;
  return <PortalWorkspaceRows rows={section.rows ?? []} renderToken={renderToken} />;
}

function PortalWorkspaceFacts({ rows, renderToken }: PortalWorkspaceRowsProps) {
  return (
    <div className={workspacePreviewClassNames.workspaceFactGrid}>
      {rows.map((row) => (
        <div className={workspacePreviewClassNames.workspaceFactCard} key={row.label}>
          <div className={workspacePreviewClassNames.workspaceFactLabel}>{row.label}</div>
          <div className={workspacePreviewClassNames.workspaceFactValue}>{renderToken(row.value)}</div>
        </div>
      ))}
    </div>
  );
}

function PortalWorkspaceLinks({ rows, renderToken }: PortalWorkspaceRowsProps) {
  return (
    <div>
      {rows.map((row) => (
        <div className={workspacePreviewClassNames.workspaceLinkRow} key={row.label}>
          <span className={workspacePreviewClassNames.workspaceLinkIcon}>{row.label.slice(0, 1)}</span>
          <span className={workspacePreviewClassNames.workspaceRowLabel}>{row.label}</span>
          <span className={workspacePreviewClassNames.workspaceRowValue}>{renderToken(row.value)}</span>
        </div>
      ))}
    </div>
  );
}

function PortalWorkspacePills({ rows, renderToken }: PortalWorkspaceRowsProps) {
  return (
    <div className={workspacePreviewClassNames.workspacePills}>
      {rows.map((row) => (
        <span className={workspacePreviewClassNames.workspacePill} key={row.label}>
          {renderToken(row.value)}
        </span>
      ))}
    </div>
  );
}

function PortalWorkspaceRows({ rows, renderToken }: PortalWorkspaceRowsProps) {
  return (
    <div className={workspacePreviewClassNames.workspaceTable}>
      {rows.map((row) => (
        <div className={workspacePreviewClassNames.workspaceTableRow} key={row.label}>
          <span className={workspacePreviewClassNames.workspaceRowLabel}>{row.label}</span>
          <span className={workspacePreviewClassNames.workspaceRowValue}>{renderToken(row.value)}</span>
        </div>
      ))}
    </div>
  );
}

function PortalWorkspaceTimeline({ rows, renderToken }: PortalWorkspaceRowsProps) {
  return (
    <div className={workspacePreviewClassNames.workspaceTimeline}>
      {rows.map((row, index) => (
        <div className={workspacePreviewClassNames.workspaceTimelineRow} key={row.label}>
          <span className={workspacePreviewClassNames.workspaceTimelineLogo}>{index + 1}</span>
          <div className={workspacePreviewClassNames.workspaceTimelineBody}>
            <div className={workspacePreviewClassNames.workspaceTimelineTitle}>{row.label}</div>
            <div className={workspacePreviewClassNames.workspaceTimelineDesc}>{renderToken(row.value)}</div>
          </div>
        </div>
      ))}
    </div>
  );
}

type PortalWorkspaceRowsProps = {
  rows: readonly PortalWidgetRow[];
  renderToken: (value: string | undefined) => ReactNode;
};
