import type { PortfolioWidgetId } from "@/lib/accelerator/portfolio/schema";

export type StaleProfileSignalRow = {
  tenant_id: string;
  portal_id: string;
  portal_slug?: string | null;
  founder_name?: string | null;
  founder_email?: string | null;
  startup_name?: string | null;
  status?: string | null;
  severity?: string | null;
  target_widget_id?: string | null;
  summary?: string | null;
  rationale?: string | null;
  last_activity_at?: string | null;
  stale_since?: string | null;
  stale_days?: number | null;
  generated_at?: string | null;
  detected_at?: string | null;
  metadata_json?: unknown;
  last_reason?: string | null;
  last_trigger_event_type?: string | null;
};

export type AcceleratorStaleProfileSignal = {
  tenantId: string;
  portalId: string;
  portalSlug: string;
  founderName: string | null;
  founderEmail: string | null;
  startupName: string;
  status: "current" | "stale";
  severity: "low" | "medium" | "high";
  targetWidgetId: PortfolioWidgetId | null;
  summary: string;
  rationale: string;
  lastActivityAt: string | null;
  staleSince: string | null;
  staleDays: number;
  generatedAt: string | null;
  detectedAt: string | null;
  metadata: Record<string, unknown>;
  lastReason: string | null;
  lastTriggerEventType: string | null;
};
