import { useMemo } from "react";
import type { BfnDocumentAsset } from "@/components/accelerator/shell/bfn-view-model";
import { buildDocumentsEntryFromItems } from "@/lib/accelerator/portfolio";
import { PortalTakeoverDocumentExplorer } from "./SolutionDesignPortalTakeoverDocumentExplorer";
import { buildPortalWidgetCompactDraft } from "./SolutionDesignPortalWidgetRegistry";
import { memberFacingLabel, sampleText } from "./SolutionDesignPortalTakeoverSamples";
import type { ReadyDesignData } from "./questionnaire/SolutionDesignWorkspaceState";

type PreviewBlock = ReadyDesignData["builder"]["previewBlocks"][number];
type PreviewTokenValues = Record<string, string>;

export function PortalTakeoverDocumentsWorkspace({
  block,
  tokenValues,
}: {
  block: PreviewBlock;
  tokenValues: PreviewTokenValues;
}) {
  const model = useMemo(() => buildDocumentsWorkspaceModel(block, tokenValues), [block, tokenValues]);

  return (
    <div className="portal-takeover-detail is-documents" aria-label="File library">
      <div className="portal-takeover-documents-layout">
        <section className="portal-takeover-documents-surface" aria-label="File manager">
          <PortalTakeoverDocumentsHeader fileCount={model.files.length} />
          <PortalTakeoverDocumentExplorer files={model.files} />
        </section>
        <aside className="portal-takeover-mapping-panel" aria-label="File library mapping">
          <div className="portal-takeover-detail-label">Mapping</div>
          <div className="portal-takeover-mapping-summary">
            <strong>{model.files.length} synced files</strong>
          </div>
          <div className="portal-takeover-mapping-fields">
            {model.mappingRows.map((row) => (
              <span key={`${row.label}.${row.value}`}>{row.value}</span>
            ))}
          </div>
        </aside>
      </div>
    </div>
  );
}

function PortalTakeoverDocumentsHeader({
  fileCount,
}: {
  fileCount: number;
}) {
  return (
    <div className="portal-takeover-documents-header">
      <div className="portal-takeover-detail-label">Library</div>
      <div>
        <h2>All files</h2>
        <p>{fileCount} synced {fileCount === 1 ? "asset" : "assets"} available to the member.</p>
      </div>
    </div>
  );
}

function buildDocumentsWorkspaceModel(block: PreviewBlock, tokenValues: PreviewTokenValues) {
  const compact = buildPortalWidgetCompactDraft(block);
  const mappingRows = (block.mappingItems?.length ? block.mappingItems : compact.rows)
    .slice(0, 5)
    .map((row) => ({ label: memberFacingLabel(row.label), value: sourceFieldLabel(row.value) }));
  const sourceRows = compact.rows.length ? compact.rows : [
    { label: "Pitch deck", value: "Kina Health deck.pdf" },
    { label: "Resources", value: "Financial model, one-pager" },
    { label: "Deck review", value: "Deck reviewed" },
  ];
  const documents = buildDocumentsEntryFromItems({
    editingNotes: [],
    items: sourceRows.slice(0, 8).map((row, index) => documentAssetFromRow(row, index, tokenValues)),
    provenanceNotes: mappingRows.map((row) => `${row.label} -> ${row.value}`),
    sourceLabel: "Portal workspace",
  });
  const files = documents.defaultState.items.map((item, index) => ({
    id: `${index}.${item.label}`,
    kind: documentKindLabel(item.kind, index),
    name: item.label,
    sourceLabel: item.description ?? "Portal workspace",
    status: index === 0 ? "Ready" : "Synced",
    updated: index === 0 ? "Today" : "Recently",
  }));

  return { files, mappingRows };
}

function documentAssetFromRow(
  row: { label: string; value: string },
  index: number,
  tokenValues: PreviewTokenValues,
): BfnDocumentAsset {
  const label = sampleText(row.value, tokenValues);
  const description = memberFacingLabel(row.label);
  const kind = documentKind(`${row.label} ${label}`, index);

  return {
    label,
    description,
    href: "#",
    kind,
    contentOrigin: "upload",
    contentType: kind === "link" ? null : "application/pdf",
  };
}

function documentKind(value: string, index: number): BfnDocumentAsset["kind"] {
  const normalized = value.toLowerCase();
  if (normalized.includes("deck")) return "deck";
  if (normalized.includes("resource") || normalized.includes("model") || normalized.includes("one-pager")) return "resource";
  if (normalized.includes("http") || normalized.includes("link")) return "link";
  return index === 0 ? "deck" : "document";
}

function documentKindLabel(kind: BfnDocumentAsset["kind"], index: number) {
  if (kind === "deck") return "Pitch deck";
  if (kind === "resource") return "Resource";
  if (kind === "link") return "Link";
  return index === 0 ? "Pitch deck" : "File";
}

function sourceFieldLabel(value: string) {
  const token = value.match(/\{([^{}]+)\}/)?.[1] ?? value;
  const words = (token.split(".").at(-1) ?? token)
    .replace(/\[\d+\]/g, "")
    .replace(/([a-z])([A-Z])/g, "$1 $2");

  return words
    .replace(/[_-]/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase())
    .replace(/\bTo\b/g, "to");
}
