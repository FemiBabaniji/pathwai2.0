"use client";

import { useEffect, useState } from "react";
import { SettingsUtilityAnchor } from "@/components/dashboard/accelerator/settings/settings-ui-actions";
import { SettingsInlineMessage } from "@/components/dashboard/accelerator/settings/settings-ui-status";
import {
  AcceleratorWorkspaceTable,
  AcceleratorWorkspaceTableCell,
  AcceleratorWorkspaceTableNoticeRow,
  AcceleratorWorkspaceTableRow,
  type AcceleratorWorkspaceTableColumn,
} from "@/components/dashboard/accelerator/ui/AcceleratorWorkspaceTable";
import { AcceleratorWorkspaceActionButton } from "@/components/dashboard/accelerator/ui/AcceleratorWorkspacePrimitives";
import type { AcceleratorGatedFieldRow } from "@/lib/accelerator/gated-fields";

type GatedFieldsRouteResponse = {
  rows?: AcceleratorGatedFieldRow[];
};

const GATED_FIELDS_TABLE_COLUMNS = [
  { key: "portal", label: "Portal", width: "18%" },
  { key: "fieldPath", label: "Field path", width: "18%" },
  { key: "requiredScopes", label: "Required scopes", width: "14%" },
  { key: "gatedAt", label: "Gated at", width: "14%" },
  { key: "lastValueHash", label: "Last-value hash", width: "14%" },
  { key: "reason", label: "Reason", width: "14%" },
  { key: "action", label: "Action", width: "8%" },
] satisfies readonly AcceleratorWorkspaceTableColumn[];

function formatTimestamp(value: string | null) {
  if (!value) {
    return "Unknown";
  }

  const parsed = Date.parse(value);
  if (!Number.isFinite(parsed)) {
    return value;
  }

  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(parsed));
}

function formatRequiredScopes(scopes: readonly string[]) {
  return scopes.length > 0 ? scopes.join(", ") : "None";
}

export function AcceleratorAdminGatedFieldsPage({
  settingsHref,
  tenantName,
  tenantSlug,
}: {
  settingsHref: string;
  tenantName: string;
  tenantSlug: string;
}) {
  const [rows, setRows] = useState<AcceleratorGatedFieldRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyProvenanceId, setBusyProvenanceId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function loadRows() {
      setLoading(true);
      setErrorMessage(null);

      try {
        const response = await fetch(
          `/api/admin/accelerator/gated-fields?tenant=${encodeURIComponent(tenantSlug)}`,
          {
            credentials: "include",
          },
        );
        const payload = await response.json().catch(() => ({})) as GatedFieldsRouteResponse & { error?: string };

        if (!response.ok) {
          throw new Error(payload.error || "Failed to load gated fields.");
        }

        if (!active) {
          return;
        }

        setRows(Array.isArray(payload.rows) ? payload.rows : []);
      } catch (error) {
        if (!active) {
          return;
        }

        setErrorMessage(error instanceof Error ? error.message : "Failed to load gated fields.");
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void loadRows();

    return () => {
      active = false;
    };
  }, [tenantSlug]);

  return (
    <div className="min-h-screen bg-[var(--color-bfn-bg)]">
      <div
        className="sticky top-0 z-30 flex items-center justify-between border-b px-6 py-3"
        style={{
          background: "var(--color-bfn-bg)",
          borderColor: "var(--color-bfn-line)",
        }}
      >
        <div className="flex items-center gap-2 text-[13px]" style={{ color: "var(--color-bfn-ink-3)" }}>
          <span>Workspace</span>
          <span style={{ color: "var(--color-bfn-ink-4)" }}>/</span>
          <span>Admin</span>
          <span style={{ color: "var(--color-bfn-ink-4)" }}>/</span>
          <span className="font-medium" style={{ color: "var(--color-bfn-ink)" }}>Gated fields</span>
        </div>
        <div className="flex items-center gap-2">
          <SettingsUtilityAnchor href={settingsHref}>Back to settings</SettingsUtilityAnchor>
        </div>
      </div>

      <div className="px-6 pb-14 pt-7">
        <div className="mx-auto max-w-[1180px]">
          <div className="mb-7">
            <h1 className="text-[18px] font-medium tracking-[-0.015em]" style={{ color: "var(--color-bfn-ink)" }}>
              Gated fields
            </h1>
            <p className="mt-1 text-[13px]" style={{ color: "var(--color-bfn-ink-3)" }}>
              {tenantName} founder-audit review surface. Active rows stay here until an owner or admin ungates them.
            </p>
          </div>

          {statusMessage ? (
            <div className="mb-4">
              <SettingsInlineMessage tone="success">{statusMessage}</SettingsInlineMessage>
            </div>
          ) : null}
          {errorMessage ? (
            <div className="mb-4">
              <SettingsInlineMessage tone="error">{errorMessage}</SettingsInlineMessage>
            </div>
          ) : null}

          <AcceleratorWorkspaceTable columns={GATED_FIELDS_TABLE_COLUMNS} minWidth="1080px">
            {loading ? (
              <AcceleratorWorkspaceTableNoticeRow colSpan={GATED_FIELDS_TABLE_COLUMNS.length}>
                Loading gated fields...
              </AcceleratorWorkspaceTableNoticeRow>
            ) : null}
            {!loading && rows.length === 0 ? (
              <AcceleratorWorkspaceTableNoticeRow colSpan={GATED_FIELDS_TABLE_COLUMNS.length}>
                No active gated fields for this tenant.
              </AcceleratorWorkspaceTableNoticeRow>
            ) : null}
            {!loading ? rows.map((row) => (
              <AcceleratorWorkspaceTableRow key={row.provenanceId}>
                <AcceleratorWorkspaceTableCell className="align-top">
                  <div className="text-[13px] font-medium" style={{ color: "var(--color-bfn-ink)" }}>
                    {row.portalName ?? row.portalSlug ?? row.portalId}
                  </div>
                  {row.portalSlug ? (
                    <div className="mt-1 text-[12px]" style={{ color: "var(--color-bfn-ink-3)" }}>
                      {row.portalSlug}
                    </div>
                  ) : null}
                </AcceleratorWorkspaceTableCell>
                <AcceleratorWorkspaceTableCell className="align-top text-[12px]" style={{ color: "var(--color-bfn-ink)" }}>
                  {row.canonicalPath}
                </AcceleratorWorkspaceTableCell>
                <AcceleratorWorkspaceTableCell className="align-top text-[12px]" style={{ color: "var(--color-bfn-ink-2)" }}>
                  {formatRequiredScopes(row.requiredScopes)}
                </AcceleratorWorkspaceTableCell>
                <AcceleratorWorkspaceTableCell className="align-top text-[12px]" style={{ color: "var(--color-bfn-ink-2)" }}>
                  {formatTimestamp(row.gatedAt)}
                </AcceleratorWorkspaceTableCell>
                <AcceleratorWorkspaceTableCell className="align-top text-[12px]" style={{ color: "var(--color-bfn-ink-2)" }}>
                  {row.lastValueHash ?? "Unavailable"}
                </AcceleratorWorkspaceTableCell>
                <AcceleratorWorkspaceTableCell className="align-top text-[12px]" style={{ color: "var(--color-bfn-ink-2)" }}>
                  {row.reason ?? "No reason provided."}
                </AcceleratorWorkspaceTableCell>
                <AcceleratorWorkspaceTableCell className="align-top">
                  <AcceleratorWorkspaceActionButton
                    onClick={() => {
                      const reason = window.prompt("Reason for ungating this field?");
                      if (!reason || !reason.trim()) {
                        return;
                      }

                      setBusyProvenanceId(row.provenanceId);
                      setErrorMessage(null);
                      setStatusMessage(null);

                      void (async () => {
                        try {
                          const response = await fetch(
                            `/api/admin/accelerator/gated-fields/${encodeURIComponent(row.provenanceId)}/ungate`,
                            {
                              method: "POST",
                              credentials: "include",
                              headers: {
                                "Content-Type": "application/json",
                              },
                              body: JSON.stringify({
                                reason: reason.trim(),
                              }),
                            },
                          );
                          const payload = await response.json().catch(() => ({})) as { error?: string };

                          if (!response.ok) {
                            throw new Error(payload.error || "Failed to ungate field.");
                          }

                          setRows((currentRows) => currentRows.filter((currentRow) => currentRow.provenanceId !== row.provenanceId));
                          setStatusMessage(`Ungated ${row.canonicalPath}.`);
                        } catch (error) {
                          setErrorMessage(error instanceof Error ? error.message : "Failed to ungate field.");
                        } finally {
                          setBusyProvenanceId(null);
                        }
                      })();
                    }}
                    disabled={busyProvenanceId === row.provenanceId}
                  >
                    {busyProvenanceId === row.provenanceId ? "Ungating..." : "Ungate"}
                  </AcceleratorWorkspaceActionButton>
                </AcceleratorWorkspaceTableCell>
              </AcceleratorWorkspaceTableRow>
            )) : null}
          </AcceleratorWorkspaceTable>
        </div>
      </div>
    </div>
  );
}
