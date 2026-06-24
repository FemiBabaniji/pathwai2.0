import { useMemo, useState, type KeyboardEvent } from "react";
import { portalCardContent, type PreviewTokenValues } from "./SolutionDesignPortalTakeoverCardContent";
import { buildPortalWidgetCompactDraft } from "./SolutionDesignPortalWidgetRegistry";
import { PortalTakeoverCustomerDetail } from "./SolutionDesignPortalTakeoverCustomerDetail";
import { sampleText } from "./SolutionDesignPortalTakeoverSamples";
import type { ReadyDesignData } from "./questionnaire/SolutionDesignWorkspaceState";

type PreviewBlock = ReadyDesignData["builder"]["previewBlocks"][number];
type PortalPreviewFrame = ReadyDesignData["builder"]["portalPreview"];

export function SolutionDesignPortalTakeoverPreview({
  data,
  onBackToBuilder,
}: {
  data: ReadyDesignData;
  onBackToBuilder: () => void;
}) {
  const blocks = data.builder.previewBlocks;
  const frame = data.builder.portalPreview;
  const tokenValues = useMemo(() => buildPreviewTokenValues(data.previewObject), [data.previewObject]);
  const [activeWorkspaceId, setActiveWorkspaceId] = useState<string | null>(null);
  const activeBlock = useMemo(() => (
    blocks.find((block) => block.widgetId === activeWorkspaceId) ?? null
  ), [activeWorkspaceId, blocks]);
  const activeSubtitle = activeBlock ? routeSubtitleForBlock(activeBlock) : frame.subtitle;

  return (
    <div className={`portal-takeover ${activeBlock ? "has-widget-detail" : ""}`} data-portal-preview-mode="takeover" id="member-preview">
      <PortalTakeoverSidebar
        activeBlock={activeBlock}
        blocks={blocks}
        frame={frame}
        onSelectWorkspace={setActiveWorkspaceId}
      />
      <main className="portal-takeover-main">
        <PortalTakeoverHeader
          activeBlock={activeBlock}
          activeSubtitle={activeSubtitle}
          frame={frame}
          onBackToBuilder={onBackToBuilder}
          onHome={() => setActiveWorkspaceId(null)}
        />
        {!activeBlock ? <p className="portal-takeover-subtitle">{frame.subtitle}</p> : null}
        {activeBlock ? (
          <section className="portal-takeover-workspace-shell" aria-label={`${activeBlock.title} workspace`}>
            <PortalTakeoverCustomerDetail
              block={activeBlock}
              tokenValues={tokenValues}
            />
          </section>
        ) : blocks.length ? (
          <section className="portal-takeover-grid" aria-label="Portal widgets">
            {blocks.map((block) => (
              <PortalTakeoverCard
                block={block}
                key={block.id}
                onSelect={() => setActiveWorkspaceId(block.widgetId)}
                selected={false}
                tokenValues={tokenValues}
              />
            ))}
          </section>
        ) : (
          <section className="portal-takeover-empty">
            Add widget questions to preview the member portal.
          </section>
        )}
      </main>
    </div>
  );
}

function PortalTakeoverSidebar({
  activeBlock,
  blocks,
  frame,
  onSelectWorkspace,
}: {
  activeBlock: PreviewBlock | null;
  blocks: readonly PreviewBlock[];
  frame: PortalPreviewFrame;
  onSelectWorkspace: (widgetId: string | null) => void;
}) {
  const documentsBlock = blocks.find(isDocumentsBlock) ?? null;
  const activityBlock = blocks.find(isActivityBlock) ?? null;
  const portfolioBlocks = blocks.filter((block) => (
    block.widgetId !== documentsBlock?.widgetId && block.widgetId !== activityBlock?.widgetId
  ));

  return (
    <aside className="portal-takeover-sidebar">
      <div className="portal-takeover-brand">{frame.tenantName}</div>
      <nav className="portal-takeover-nav" aria-label="Portal navigation">
        <button className={!activeBlock ? "active" : ""} onClick={() => onSelectWorkspace(null)} type="button">Home</button>
        <button type="button">Workspace</button>
        <button
          className={activeBlock?.widgetId === documentsBlock?.widgetId ? "active" : ""}
          disabled={!documentsBlock}
          onClick={() => documentsBlock ? onSelectWorkspace(documentsBlock.widgetId) : undefined}
          type="button"
        >
          Documents
        </button>
        <button
          className={activeBlock?.widgetId === activityBlock?.widgetId ? "active" : ""}
          disabled={!activityBlock}
          onClick={() => activityBlock ? onSelectWorkspace(activityBlock.widgetId) : undefined}
          type="button"
        >
          Updates
        </button>
      </nav>
      {portfolioBlocks.length ? (
        <nav className="portal-takeover-widget-nav" aria-label="Portfolio sections">
          <div>Portfolio</div>
          {portfolioBlocks.map((block) => (
            <button
              className={activeBlock?.widgetId === block.widgetId ? "active" : ""}
              key={block.id}
              onClick={() => onSelectWorkspace(block.widgetId)}
              type="button"
            >
              <span>{block.title}</span>
            </button>
          ))}
        </nav>
      ) : null}
      <div className="portal-takeover-profile">
        <span className="portal-takeover-avatar">{sampleText(String(frame.memberInitials ?? "AO"))}</span>
        <span>{sampleText(String(frame.memberName ?? ""))}</span>
        <small>{frame.memberRole}</small>
      </div>
    </aside>
  );
}

function isDocumentsBlock(block: PreviewBlock) {
  return `${block.widgetId} ${block.title}`.toLowerCase().includes("document");
}

function isActivityBlock(block: PreviewBlock) {
  return `${block.widgetId} ${block.title}`.toLowerCase().includes("activity");
}

function PortalTakeoverHeader({
  activeBlock,
  activeSubtitle,
  frame,
  onBackToBuilder,
  onHome,
}: {
  activeBlock: PreviewBlock | null;
  activeSubtitle: string;
  frame: PortalPreviewFrame;
  onBackToBuilder: () => void;
  onHome: () => void;
}) {
  return (
    <div className="portal-takeover-topbar">
      <div>
        {activeBlock ? (
          <button className="portal-takeover-route-back" onClick={onHome} type="button">
            ← Portfolio
          </button>
        ) : null}
        <div className="portal-takeover-kicker">{activeBlock ? workspaceKickerForBlock(activeBlock) : "My portfolio"}</div>
        <h1>{activeBlock ? workspaceTitleForBlock(activeBlock) : sampleText(String(frame.title ?? ""))}</h1>
        {activeBlock ? <p className="portal-takeover-route-subtitle">{activeSubtitle}</p> : null}
      </div>
      <button className="portal-takeover-back" onClick={onBackToBuilder} type="button">
        Exit preview
      </button>
    </div>
  );
}

function routeSubtitleForBlock(block: PreviewBlock) {
  const key = `${block.widgetId} ${block.title}`.toLowerCase();
  if (key.includes("metric") || key.includes("venture")) {
    return "Company stage, market position, and operating context.";
  }
  if (key.includes("open")) {
    return "Support requests, introductions, and opportunities the member is ready to pursue.";
  }
  if (key.includes("document")) {
    return "Uploaded materials and diligence assets ready for review.";
  }
  if (key.includes("activity")) {
    return "Recent movement across requests, uploads, and workspace edits.";
  }
  return sampleText(block.caption ?? block.body ?? block.mappingSummary);
}

function workspaceKickerForBlock(block: PreviewBlock) {
  return isDocumentsBlock(block) ? "Workspace · files" : "Workspace";
}

function workspaceTitleForBlock(block: PreviewBlock) {
  return isDocumentsBlock(block) ? "File library" : block.title;
}

function PortalTakeoverCard({
  block,
  onSelect,
  selected,
  tokenValues,
}: {
  block: PreviewBlock;
  onSelect: () => void;
  selected: boolean;
  tokenValues: PreviewTokenValues;
}) {
  const model = buildPortalWidgetCompactDraft(block);
  const content = portalCardContent(block, model, tokenValues);
  const rows = content.rows.slice(0, 3);
  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onSelect();
    }
  };

  if (model.appearance === "feature") {
    return (
      <article
        aria-label={`Open ${block.title}`}
        aria-pressed={selected}
        className={`portal-takeover-card span-12 is-feature ${selected ? "selected" : ""}`}
        onClick={onSelect}
        onKeyDown={onKeyDown}
        role="button"
        tabIndex={0}
      >
        <span className="portal-takeover-feature-avatar">{tokenValues["datapack.member.initials"] ?? "AO"}</span>
        <div>
          <div className="portal-takeover-card-label">{content.label}</div>
          <h2>{content.title}</h2>
          <p>{content.body}</p>
          <div className="portal-takeover-chip-row">
            {(model.chips ?? []).slice(0, 3).map((chip) => (
              <span className="portal-takeover-chip" key={`${model.id}.${chip.label}`}>
                {sampleText(chip.value, tokenValues)}
              </span>
            ))}
          </div>
        </div>
      </article>
    );
  }

  return (
    <article
      aria-label={`Open ${block.title}`}
      aria-pressed={selected}
      className={`portal-takeover-card span-6 ${selected ? "selected" : ""}`}
      onClick={onSelect}
      onKeyDown={onKeyDown}
      role="button"
      tabIndex={0}
    >
      <div className="portal-takeover-card-icon">{block.title.slice(0, 1)}</div>
      <div className="portal-takeover-card-label">{content.label}</div>
      <h2>{content.title}</h2>
      {content.body ? <p>{content.body}</p> : null}
      <div className="portal-takeover-row-list">
        {rows.map((row) => (
          <div className="portal-takeover-data-row" key={`${model.id}.${row.label}`}>
            <span>{row.label}</span>
            <strong>{row.value}</strong>
          </div>
        ))}
      </div>
    </article>
  );
}

function buildPreviewTokenValues(previewObject: ReadyDesignData["previewObject"]): PreviewTokenValues {
  if (!previewObject) return {};
  const company = previewObject.company ?? "Member company";
  const stage = previewObject.stage ?? "Active";
  return {
    "datapack.member.displayName": previewObject.displayName,
    "datapack.member.firstName": previewObject.firstName,
    "datapack.member.initials": previewObject.initials,
    "datapack.member.role": previewObject.role ?? "Member",
    "datapack.startup.industry": previewObject.stage ?? "Member",
    "datapack.startup.industries": previewObject.stage ?? "Member",
    "datapack.startup.name": company,
    "datapack.startup.oneLiner": `${company} profile in ${stage}.`,
    "datapack.startup.stage": stage,
  };
}
