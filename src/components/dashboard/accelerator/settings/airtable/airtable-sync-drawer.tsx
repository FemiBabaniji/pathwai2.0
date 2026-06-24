"use client";

import type { AcceleratorAirtableSettingsSummary } from "@/lib/accelerator/settings/airtable";
import {
  SettingsBadge,
  SettingsLedgerHeader,
  SettingsLedgerRow,
} from "@/components/dashboard/accelerator/settings/BfnSettingsUi";
import { formatLastSeen, type OpenAirtableDrawer } from "./airtable-settings-drawer-shared";

export function openAirtableSyncDrawer(args: {
  onOpenDrawer?: OpenAirtableDrawer;
  summary: AcceleratorAirtableSettingsSummary | null;
}) {
  if (!args.onOpenDrawer) {
    return;
  }

  args.onOpenDrawer({
    section: "Airtable intake",
    title: "Sync details",
    source: (
      <div className="flex flex-wrap items-center gap-3">
        <span className="text-[12px]">
          <span style={{ color: "var(--color-bfn-ink-3)" }}>Status</span>{" "}
          <span style={{ color: "var(--color-bfn-ink-2)" }}>{args.summary?.connection.status ?? "attention"}</span>
        </span>
        <span className="text-[12px]">
          <span style={{ color: "var(--color-bfn-ink-3)" }}>Last sync</span>{" "}
          <span style={{ color: "var(--color-bfn-ink-2)" }}>
            {formatLastSeen(args.summary?.connection.lastSeenAt ?? null)}
          </span>
        </span>
      </div>
    ),
    body: (
      <div>
        <SettingsLedgerHeader columns="1fr 1fr">
          <div>Connection detail</div>
          <div>Value</div>
        </SettingsLedgerHeader>
        <SettingsLedgerRow columns="1fr 1fr">
          <div>Webhook target</div>
          <div style={{ color: "var(--color-bfn-ink-3)" }}>
            {args.summary?.connection.webhookUrl ?? "/api/intake/founder/airtable"}
          </div>
        </SettingsLedgerRow>
        <SettingsLedgerRow columns="1fr 1fr">
          <div>Connected tables</div>
          <div style={{ color: "var(--color-bfn-ink-3)" }}>
            {(args.summary?.connection.tableLabels.length ?? 0) > 0
              ? args.summary!.connection.tableLabels.join(", ")
              : "No Airtable table has synced yet."}
          </div>
        </SettingsLedgerRow>
        <SettingsLedgerRow columns="1fr 1fr">
          <div>Secret configured</div>
          <div>
            <SettingsBadge
              tone={args.summary?.connection.secretConfigured ? "success" : "warning"}
              value={args.summary?.connection.secretConfigured ? "Yes" : "Missing"}
            />
          </div>
        </SettingsLedgerRow>
        <SettingsLedgerRow columns="1fr 1fr">
          <div>Review tasks</div>
          <div style={{ color: "var(--color-bfn-ink-3)" }}>{args.summary?.operations.reviewTaskCount ?? 0}</div>
        </SettingsLedgerRow>
      </div>
    ),
  });
}
