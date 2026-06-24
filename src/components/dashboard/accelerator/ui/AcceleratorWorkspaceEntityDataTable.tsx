import type { ReactNode } from "react";
import type {
  AcceleratorWorkspaceEntityTableCell,
  AcceleratorWorkspaceEntityTableModel,
} from "@/lib/accelerator/workspace-table-primitives";
import { workspaceTableClassNames } from "./AcceleratorWorkspaceTokens";
import {
  AcceleratorWorkspaceTable,
  AcceleratorWorkspaceTableCell,
  AcceleratorWorkspaceTableEntity,
  AcceleratorWorkspaceTableIconTile,
  AcceleratorWorkspaceTableInitialsBadge,
  AcceleratorWorkspaceTableInlineEntity,
  AcceleratorWorkspaceTableLink,
  AcceleratorWorkspaceTableNoticeRow,
  AcceleratorWorkspaceTableRow,
  AcceleratorWorkspaceTableValue,
} from "./AcceleratorWorkspaceTable";

export function AcceleratorWorkspaceEntityDataTable<TIconId extends string, TStatus extends string>({
  iconForId,
  model,
  renderStatus,
}: {
  iconForId: (iconId: TIconId) => ReactNode;
  model: AcceleratorWorkspaceEntityTableModel<TIconId, TStatus>;
  renderStatus: (status: TStatus) => ReactNode;
}) {
  const mobileContent = model.rows.length ? (
    <div className={workspaceTableClassNames.mobileShell}>
      {model.rows.map((row) => (
        <article className={workspaceTableClassNames.mobileCard} key={row.id}>
          {row.cells[0] ? renderCell({ cell: row.cells[0], iconForId, renderStatus }) : null}
          <div className={workspaceTableClassNames.mobileCardBody}>
            {row.cells.slice(1).map((cell, index) => {
              const column = model.columns[index + 1];
              return (
                <div className={workspaceTableClassNames.mobileCell} key={`${row.id}.mobile.${index}`}>
                  <div className={workspaceTableClassNames.mobileCellLabel}>{column?.label ?? column?.key ?? ""}</div>
                  <div className={workspaceTableClassNames.mobileCellValue}>
                    {renderCell({ cell, iconForId, renderStatus })}
                  </div>
                </div>
              );
            })}
          </div>
        </article>
      ))}
    </div>
  ) : (
    <div className={`${workspaceTableClassNames.mobileShell} ${workspaceTableClassNames.emptyState}`}>
      {model.emptyMessage}
    </div>
  );

  return (
    <AcceleratorWorkspaceTable columns={model.columns} minWidth={model.minWidth} mobileContent={mobileContent}>
      {model.rows.length ? (
        model.rows.map((row) => (
          <AcceleratorWorkspaceTableRow key={row.id}>
            {row.cells.map((cell, index) => (
              <AcceleratorWorkspaceTableCell key={`${row.id}.${index}`}>
                {renderCell({ cell, iconForId, renderStatus })}
              </AcceleratorWorkspaceTableCell>
            ))}
          </AcceleratorWorkspaceTableRow>
        ))
      ) : (
        <AcceleratorWorkspaceTableNoticeRow colSpan={model.columns.length}>
          {model.emptyMessage}
        </AcceleratorWorkspaceTableNoticeRow>
      )}
    </AcceleratorWorkspaceTable>
  );
}

function renderCell<TIconId extends string, TStatus extends string>({
  cell,
  iconForId,
  renderStatus,
}: {
  cell: AcceleratorWorkspaceEntityTableCell<TIconId, TStatus>;
  iconForId: (iconId: TIconId) => ReactNode;
  renderStatus: (status: TStatus) => ReactNode;
}) {
  if (cell.kind === "entity") {
    return (
      <AcceleratorWorkspaceTableEntity
        icon={cell.icon ? (
          <AcceleratorWorkspaceTableIconTile tone={cell.icon.tone}>
            {iconForId(cell.icon.id)}
          </AcceleratorWorkspaceTableIconTile>
        ) : null}
        subtitle={cell.subtitle}
        title={cell.title}
      />
    );
  }

  if (cell.kind === "inlineEntity") {
    return (
      <AcceleratorWorkspaceTableInlineEntity
        icon={cell.badge ? (
          <AcceleratorWorkspaceTableInitialsBadge tone={cell.badge.tone}>
            {cell.badge.label}
          </AcceleratorWorkspaceTableInitialsBadge>
        ) : null}
        label={cell.label}
      />
    );
  }

  if (cell.kind === "status") {
    return renderStatus(cell.status);
  }

  if (cell.kind === "link") {
    return cell.href
      ? <AcceleratorWorkspaceTableLink href={cell.href} tone={cell.tone}>{cell.label}</AcceleratorWorkspaceTableLink>
      : <AcceleratorWorkspaceTableValue tone={cell.tone}>{cell.label}</AcceleratorWorkspaceTableValue>;
  }

  return <AcceleratorWorkspaceTableValue tone={cell.tone}>{cell.value}</AcceleratorWorkspaceTableValue>;
}
