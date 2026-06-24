import { NextRequest, NextResponse } from "next/server";
import {
  resolveImmigrationPortalAssistSuggestions,
} from "@/lib/immigration/portal-assist/service";
import type {
  ImmigrationPortalAssistFieldInput,
  ImmigrationPortalAssistFieldOption,
} from "@/lib/immigration/portal-assist/types";
import { requireTenantRequestRole } from "@/lib/tenant/auth";
import { getTenantCrudDb, loadTenantPortal } from "@/lib/tenant/crud";

const WRITE_ROLES = ["owner", "admin", "editor"] as const;

type Params = {
  params: Promise<{ portalId: string }>;
};

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function readNumber(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function readRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
}

function parseFieldOptions(value: unknown): ImmigrationPortalAssistFieldOption[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .map((entry) => readRecord(entry))
    .filter((entry): entry is Record<string, unknown> => Boolean(entry))
    .map((entry) => {
      const optionValue = readString(entry.value);
      const optionText = readString(entry.text) ?? optionValue;
      if (!optionValue || !optionText) {
        return null;
      }

      return {
        value: optionValue,
        text: optionText,
      };
    })
    .filter((entry): entry is ImmigrationPortalAssistFieldOption => Boolean(entry));
}

function parseFields(value: unknown): ImmigrationPortalAssistFieldInput[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.reduce<ImmigrationPortalAssistFieldInput[]>((fields, entry, index) => {
    const record = readRecord(entry);
    if (!record) {
      return fields;
    }

    const fieldKey = readString(record.fieldKey) ?? readString(record.field_key) ?? `field_${index + 1}`;
    const label = readString(record.label);
    const type = readString(record.type) ?? "text";
    if (!label) {
      return fields;
    }

    fields.push({
      fieldKey,
      label,
      type,
      section: readString(record.section),
      nearby: Array.isArray(record.nearby)
        ? record.nearby.filter((item): item is string => typeof item === "string" && item.trim().length > 0)
        : [],
      maxLength: readNumber(record.maxLength) ?? readNumber(record.max_length),
      options: parseFieldOptions(record.options),
    });

    return fields;
  }, []);
}

async function requirePortalAssistContext(request: NextRequest, portalId: string) {
  const auth = await requireTenantRequestRole(request, [...WRITE_ROLES]);
  if (!auth.success) {
    return {
      ok: false as const,
      response: auth.response,
    };
  }

  const db = getTenantCrudDb();
  if (!db) {
    return {
      ok: false as const,
      response: NextResponse.json({ error: "Database not configured" }, { status: 500 }),
    };
  }

  const portal = await loadTenantPortal(db, auth.context.tenant.id, portalId);
  if (!portal?.id) {
    return {
      ok: false as const,
      response: NextResponse.json({ error: "Portal not found" }, { status: 404 }),
    };
  }

  return {
    ok: true as const,
    db,
    auth,
  };
}

export async function POST(request: NextRequest, { params }: Params) {
  const { portalId } = await params;
  const context = await requirePortalAssistContext(request, portalId);
  if (!context.ok) {
    return context.response;
  }

  let body: Record<string, unknown>;
  try {
    body = readRecord(await request.json()) ?? {};
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const portalKey = readString(body.portalKey) ?? readString(body.portal_key) ?? "ircc-pr-rep";
  const fields = parseFields(body.fields);
  if (fields.length === 0) {
    return NextResponse.json({ error: "fields is required" }, { status: 400 });
  }

  try {
    const result = await resolveImmigrationPortalAssistSuggestions({
      db: context.db,
      portalId,
      tenantId: context.auth.context.tenant.id,
      actorUserId: context.auth.context.user.id,
      portalKey,
      pageUrl: readString(body.pageUrl) ?? readString(body.page_url),
      pageSignature: readString(body.pageSignature) ?? readString(body.page_signature),
      fields,
    });

    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to resolve portal assist suggestions" },
      { status: 400 },
    );
  }
}
