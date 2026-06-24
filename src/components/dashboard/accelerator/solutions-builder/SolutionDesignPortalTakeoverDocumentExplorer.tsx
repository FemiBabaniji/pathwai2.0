import { useMemo, useState } from "react";

export type PortalTakeoverDocumentFile = {
  id: string;
  kind: string;
  name: string;
  sourceLabel: string;
  status: string;
  updated: string;
};

export function PortalTakeoverDocumentExplorer({
  files,
}: {
  files: PortalTakeoverDocumentFile[];
}) {
  const [query, setQuery] = useState("");
  const [activeCollection, setActiveCollection] = useState("all");
  const [selectedId, setSelectedId] = useState(files[0]?.id ?? null);
  const collections = documentCollections(files);
  const visibleFiles = useMemo(
    () => filterFiles(files, query, activeCollection),
    [activeCollection, files, query],
  );
  const selected = visibleFiles.find((file) => file.id === selectedId) ?? visibleFiles[0] ?? null;

  function selectFile(file: PortalTakeoverDocumentFile) {
    setSelectedId(file.id);
  }

  return (
    <div className="portal-takeover-file-manager">
      <div className="portal-takeover-file-toolbar">
        <label>
          <input
            aria-label="Search files"
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search files"
            type="search"
            value={query}
          />
        </label>
        <strong>{visibleFiles.length} of {files.length} {files.length === 1 ? "file" : "files"}</strong>
      </div>
      <div className="portal-takeover-file-tabs" aria-label="File collections">
        <button
          aria-pressed={activeCollection === "all"}
          onClick={() => setActiveCollection("all")}
          type="button"
        >
          All
        </button>
        {collections.map((collection) => (
          <button
            aria-pressed={activeCollection === collection.label}
            key={collection.label}
            onClick={() => setActiveCollection(collection.label)}
            type="button"
          >
            {collection.label} <span>{collection.count}</span>
          </button>
        ))}
      </div>
      <div className="portal-takeover-file-shell">
        <div className="portal-takeover-file-list" role="table" aria-label="Files">
          <div className="portal-takeover-file-head" role="row">
            <span>Name</span><span>Kind</span><span>Status</span><span>Updated</span><span></span>
          </div>
          {visibleFiles.map((file) => (
            <div
              aria-current={selected?.id === file.id ? "true" : undefined}
              className={`portal-takeover-file-row ${selected?.id === file.id ? "selected" : ""}`}
              key={file.id}
              onClick={() => selectFile(file)}
              role="row"
            >
              <span className="portal-takeover-file-icon">{fileInitial(file.kind)}</span>
              <span className="portal-takeover-file-name">{file.name}</span>
              <small>{file.kind}</small>
              <strong>{file.status}</strong>
              <em>{file.updated}</em>
              <button onClick={(event) => {
                event.stopPropagation();
                selectFile(file);
              }} type="button">
                {selected?.id === file.id ? "Selected" : "Details"}
              </button>
            </div>
          ))}
          {!visibleFiles.length ? (
            <div className="portal-takeover-file-empty" role="row">
              No files match your search.
            </div>
          ) : null}
        </div>
        {selected ? (
          <aside className="portal-takeover-file-inspector" aria-label={`${selected.name} file details`}>
            <div className="portal-takeover-detail-label">Selected file</div>
            <strong>{selected.name}</strong>
            <dl>
              <div><dt>Kind</dt><dd>{selected.kind}</dd></div>
              <div><dt>Status</dt><dd>{selected.status}</dd></div>
              <div><dt>Updated</dt><dd>{selected.updated}</dd></div>
              <div><dt>Collection</dt><dd>{collectionLabel(selected.kind)}</dd></div>
            </dl>
          </aside>
        ) : null}
      </div>
      <div className="portal-takeover-file-lower">
        <section>
          <div className="portal-takeover-detail-label">Collections</div>
          {collections.map((collection) => (
            <div className="portal-takeover-file-folder" key={collection.label}>
              <span>{collection.label}</span>
              <strong>{collection.count} {collection.count === 1 ? "file" : "files"}</strong>
            </div>
          ))}
        </section>
        <section>
          <div className="portal-takeover-detail-label">Recently changed</div>
          {files.slice(0, 3).map((file) => (
            <div className="portal-takeover-file-activity" key={`${file.name}.${file.updated}`}>
              <span>{file.name}</span>
              <strong>{file.updated}</strong>
            </div>
          ))}
        </section>
      </div>
    </div>
  );
}

function fileInitial(kind: string) {
  const normalized = kind.trim();
  return (normalized.match(/[A-Z]/g)?.join("") ?? normalized).slice(0, 2).toUpperCase() || "F";
}

function documentCollections(files: PortalTakeoverDocumentFile[]) {
  const counts = new Map<string, number>();
  files.forEach((file) => {
    counts.set(collectionLabel(file.kind), (counts.get(collectionLabel(file.kind)) ?? 0) + 1);
  });
  return Array.from(counts, ([label, count]) => ({ label, count }));
}

function filterFiles(files: PortalTakeoverDocumentFile[], query: string, activeCollection: string) {
  const normalized = query.trim().toLowerCase();
  const collectionFiltered = activeCollection === "all"
    ? files
    : files.filter((file) => collectionLabel(file.kind) === activeCollection);
  if (!normalized) return collectionFiltered;

  return collectionFiltered.filter((file) => (
    file.kind.toLowerCase().includes(normalized)
    || file.name.toLowerCase().includes(normalized)
    || file.sourceLabel.toLowerCase().includes(normalized)
    || file.status.toLowerCase().includes(normalized)
    || file.updated.toLowerCase().includes(normalized)
  ));
}

function collectionLabel(kind: string) {
  const normalized = kind.toLowerCase();
  if (normalized.includes("summary") || normalized.includes("review")) return "Reviews";
  if (normalized.includes("deck")) return "Pitch materials";
  if (normalized.includes("resource")) return "Resources";
  return "Uploads";
}
