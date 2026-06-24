import { NextRequest, NextResponse } from "next/server";
import { requireAcceleratorAskSlugRequestRole } from "@/lib/accelerator/access";
import {
  getAskThread,
  incrementAskThreadExport,
} from "@/lib/accelerator/ask";
import { getDemoAdminClient } from "@/lib/supabase/admin";

type Params = {
  params: Promise<{ threadId: string }>;
};

function readString(value: string | null) {
  return value && value.trim().length > 0 ? value.trim() : null;
}

function escapeCsv(value: string | number | null) {
  const text = value === null ? "" : String(value);
  if (/[",\n]/.test(text)) {
    return `"${text.replace(/"/g, "\"\"")}"`;
  }
  return text;
}

export async function GET(request: NextRequest, { params }: Params) {
  const tenantSlug = readString(request.nextUrl.searchParams.get("tenantSlug"));
  if (!tenantSlug) {
    return NextResponse.json({ error: "tenantSlug is required." }, { status: 400 });
  }

  const auth = await requireAcceleratorAskSlugRequestRole(request, tenantSlug);
  if (!auth.success) return auth.response;

  const db = getDemoAdminClient();
  if (!db) {
    return NextResponse.json({ error: "Database not configured." }, { status: 500 });
  }

  try {
    const { threadId } = await params;
    const detail = await getAskThread({
      db,
      tenantId: auth.context.tenant.id,
      threadId,
    });
    if (!detail) {
      return NextResponse.json({ error: "Ask thread not found." }, { status: 404 });
    }

    const exportData = detail.latestAssistantMessage?.exportData ?? detail.latestAssistantMessage?.answerPayload?.exportData ?? null;
    if (!exportData || exportData.rows.length === 0) {
      return NextResponse.json({ error: "No exportable result set is available for this Ask thread." }, { status: 400 });
    }

    const lines = [
      exportData.columns.map((column) => escapeCsv(column.label)).join(","),
      ...exportData.rows.map((row) => (
        exportData.columns.map((column) => escapeCsv(row[column.key] ?? null)).join(",")
      )),
    ];

    await incrementAskThreadExport({
      db,
      tenantId: auth.context.tenant.id,
      threadId,
      exportCount: detail.thread.exportCount,
    });

    return new NextResponse(lines.join("\n"), {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${exportData.filename}"`,
      },
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to export Ask thread." },
      { status: 500 },
    );
  }
}
