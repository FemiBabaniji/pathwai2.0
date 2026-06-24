"use client";

import type { AcceleratorAirtableSettingsSummary } from "@/lib/accelerator/settings/airtable";
import {
  SettingsBadge,
  SettingsLedgerHeader,
  SettingsLedgerRow,
} from "@/components/dashboard/accelerator/settings/BfnSettingsUi";
import type { OpenAirtableDrawer } from "./airtable-settings-drawer-shared";

export function openAirtableFieldMappingDrawer(args: {
  onOpenDrawer?: OpenAirtableDrawer;
  summary: AcceleratorAirtableSettingsSummary | null;
  title: string;
}) {
  if (!args.onOpenDrawer) {
    return;
  }

  args.onOpenDrawer({
    section: "Airtable intake",
    title: args.title,
    source: (
      <div className="flex flex-wrap items-center gap-3">
        <span className="text-[12px]">
          <span style={{ color: "var(--color-bfn-ink-3)" }}>Coverage</span>{" "}
          <span style={{ color: "var(--color-bfn-ink-2)" }}>
            {args.summary?.fieldMapping
              ? `${args.summary.fieldMapping.coveredRequiredFieldCount}/${args.summary.fieldMapping.requiredFieldCount}`
              : "Unavailable"}
          </span>
        </span>
        <span className="text-[12px]">
          <span style={{ color: "var(--color-bfn-ink-3)" }}>Canonical fields</span>{" "}
          <span style={{ color: "var(--color-bfn-ink-2)" }}>
            {args.summary?.fieldMapping?.mappedCanonicalFieldCount ?? 0}
          </span>
        </span>
        <span className="text-[12px]">
          <span style={{ color: "var(--color-bfn-ink-3)" }}>Source aliases</span>{" "}
          <span style={{ color: "var(--color-bfn-ink-2)" }}>
            {args.summary?.fieldMapping?.sourceFieldCount ?? 0}
          </span>
        </span>
      </div>
    ),
    body: args.summary?.fieldMapping ? (
      <div>
        <SettingsLedgerHeader columns="1fr 1fr 90px">
          <div>Airtable field</div>
          <div>CoArray field</div>
          <div style={{ textAlign: "right" }}>Required</div>
        </SettingsLedgerHeader>
        {args.summary.fieldMapping.sampleMappings.map((mapping) => (
          <SettingsLedgerRow key={mapping.canonicalField} columns="1fr 1fr 90px">
            <div style={{ color: "var(--color-bfn-ink-3)" }}>{mapping.sourceField}</div>
            <div>{mapping.fieldLabel}</div>
            <div style={{ textAlign: "right" }}>
              <SettingsBadge
                tone={mapping.required ? "warning" : "neutral"}
                value={mapping.required ? "Yes" : "Optional"}
              />
            </div>
          </SettingsLedgerRow>
        ))}
        {args.summary.fieldMapping.uncoveredRequiredFieldLabels.length > 0 ? (
          <div className="px-5 py-4 text-[13px]" style={{ color: "var(--color-bfn-ink-2)" }}>
            Missing direct coverage for: {args.summary.fieldMapping.uncoveredRequiredFieldLabels.join(", ")}.
          </div>
        ) : (
          <div className="px-5 py-4 text-[13px]" style={{ color: "var(--color-bfn-ink-2)" }}>
            Every required founder-intake field has direct or alias-backed Airtable coverage.
          </div>
        )}
      </div>
    ) : (
      <div className="px-5 py-6 text-[13px]" style={{ color: "var(--color-bfn-ink-3)" }}>
        Product mapping profiles are not available for this tenant yet.
      </div>
    ),
  });
}
