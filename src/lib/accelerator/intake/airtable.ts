import type { AcceleratorIntakePayload } from "@/lib/accelerator/intake/mapping";
import {
  mapSourceRecordToAcceleratorIntakePayloadForProfile,
} from "@/lib/accelerator/productization";
import type { AcceleratorSourceMappingProfile } from "@/lib/accelerator/productization";

type JsonRecord = Record<string, unknown>;

function asRecord(value: unknown): JsonRecord {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as JsonRecord
    : {};
}

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

export type AirtableFounderRecordEnvelope = {
  tenantSlug: string | null;
  baseId: string | null;
  tableId: string | null;
  tableName: string | null;
  recordId: string | null;
  eventId: string | null;
  occurredAt: string | null;
  fields: JsonRecord;
};

export function parseAirtableFounderRecordEnvelope(body: Record<string, unknown>): AirtableFounderRecordEnvelope {
  const record = asRecord(body.record);
  const fields = asRecord(body.fields ?? record.fields);

  return {
    tenantSlug: readString(body.tenantSlug) ?? readString(body.tenant_slug),
    baseId: readString(body.baseId) ?? readString(body.base_id),
    tableId: readString(body.tableId) ?? readString(body.table_id),
    tableName: readString(body.tableName) ?? readString(body.table_name),
    recordId: readString(body.recordId) ?? readString(body.record_id) ?? readString(record.id),
    eventId: readString(body.eventId) ?? readString(body.event_id),
    occurredAt: readString(body.occurredAt)
      ?? readString(body.occurred_at)
      ?? readString(body.lastModifiedTime)
      ?? readString(body.last_modified_time)
      ?? readString(record.createdTime)
      ?? readString(body.createdTime),
    fields,
  };
}

export function mapAirtableFounderRecordToPayload(
  fields: Record<string, unknown>,
  profile?: AcceleratorSourceMappingProfile | null,
): AcceleratorIntakePayload {
  const resolvedProfile = profile ?? null;

  if (!resolvedProfile) {
    throw new Error("Airtable founder source mapping profile must be provided by the resolved tenant product config");
  }

  return mapSourceRecordToAcceleratorIntakePayloadForProfile(asRecord(fields), resolvedProfile);
}
