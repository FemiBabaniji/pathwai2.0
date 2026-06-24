"use client";

import { Fragment, type ReactNode } from "react";
import type {
  DocumentsExplorerGroup,
  DocumentsExplorerItem,
} from "@/lib/accelerator/portfolio/render-model";
import type { ExplorerLayout } from "./surface";
import { DocumentTile } from "./primitives/DocumentTile";
import { DocumentsSectionLabel } from "./primitives/DocumentsSectionLabel";

function gridClassName(layout: ExplorerLayout) {
  if (layout === "workspace") {
    return "grid gap-x-6 gap-y-10 sm:grid-cols-2 xl:grid-cols-4";
  }

  return "grid gap-x-4 gap-y-8 sm:grid-cols-2 xl:grid-cols-3";
}

export function DocumentsExplorerGrid({
  groups,
  layout,
  onOpen,
  preventNavigationOnOpen,
  onDelete,
  deletingFileRef,
  linkTarget,
  downloadLinks,
  sectionMode,
  selectedItemId = null,
  renderSelectedItem = null,
}: {
  groups: readonly DocumentsExplorerGroup[];
  layout: ExplorerLayout;
  onOpen: (item: DocumentsExplorerItem) => void;
  preventNavigationOnOpen: boolean;
  onDelete: ((item: DocumentsExplorerItem) => void) | null;
  deletingFileRef: string | null;
  linkTarget: "_blank" | "_self";
  downloadLinks: boolean;
  sectionMode: "flat" | "stacked";
  selectedItemId?: string | null;
  renderSelectedItem?: ((item: DocumentsExplorerItem) => ReactNode) | null;
}) {
  if (sectionMode === "flat") {
    const items = groups.flatMap((group) => group.items);
    return (
      <div className={gridClassName(layout)}>
        {items.map((item) => (
          <Fragment key={item.id}>
            <DocumentTile
              item={item}
              layout={layout}
              onOpen={onOpen}
              selected={selectedItemId === item.id}
              preventNavigationOnOpen={preventNavigationOnOpen}
              linkTarget={linkTarget}
              downloadLinks={downloadLinks}
              onDelete={onDelete && item.href ? () => onDelete(item) : null}
              deleting={deletingFileRef === item.href}
            />
            {selectedItemId === item.id && renderSelectedItem ? (
              <div className="col-span-full">
                {renderSelectedItem(item)}
              </div>
            ) : null}
          </Fragment>
        ))}
      </div>
    );
  }

  return (
    <div className="grid gap-8">
      {groups.map((group) => (
        <section key={group.id} className="grid gap-5">
          <DocumentsSectionLabel label={group.label} count={group.items.length} />
          <div className={gridClassName(layout)}>
            {group.items.map((item) => (
              <Fragment key={item.id}>
                <DocumentTile
                  item={item}
                  layout={layout}
                  onOpen={onOpen}
                  selected={selectedItemId === item.id}
                  preventNavigationOnOpen={preventNavigationOnOpen}
                  linkTarget={linkTarget}
                  downloadLinks={downloadLinks}
                  onDelete={onDelete && item.href ? () => onDelete(item) : null}
                  deleting={deletingFileRef === item.href}
                />
                {selectedItemId === item.id && renderSelectedItem ? (
                  <div className="col-span-full">
                    {renderSelectedItem(item)}
                  </div>
                ) : null}
              </Fragment>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
