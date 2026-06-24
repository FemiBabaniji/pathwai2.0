import type { AcceleratorSourceKind } from "@/lib/accelerator/object-system";
import { hashAcceleratorPrimitiveValue } from "@/lib/accelerator/primitives/stable-hash";
import { MIPAD_PORTAL_ID, MIPAD_REQUIRED_SOURCE_KINDS, MIPAD_TENANT_ID } from "./contracts";

export type MipadConnectorMode = "fixture" | "managed_oauth" | "api_key_ref" | "manual_upload" | "portal_native";
export type MipadConnectorState = "connected" | "needs_credentials" | "disabled";

export type MipadExternalConnectorBinding = {
  schema: "accelerator.mipad.external_connector";
  version: 1;
  bindingId: string;
  tenantId: string;
  portalId: string;
  sourceKind: AcceleratorSourceKind;
  displayName: string;
  mode: MipadConnectorMode;
  connectionState: MipadConnectorState;
  credentialsRef: string | null;
  credentialBoundary: "secret_ref_only" | "operator_upload_only" | "fixture_no_secret";
  primitiveRoute: "accelerator.source.capture";
  healthCheck: {
    checkedAt: string;
    status: "passing" | "blocked";
    message: string;
  };
  readiness: {
    fixtureReady: boolean;
    operatorReady: boolean;
    productionConnected: boolean;
  };
  acceptedPayloads: readonly string[];
};

const CONNECTOR_LABELS: Record<AcceleratorSourceKind, string> = {
  airtable: "Airtable roster",
  tally: "Tally form",
  portal_upload: "Portal document upload",
  document_workspace: "Document workspace",
  discord: "Discord",
  message: "Message",
  manual: "Manual operator entry",
  portal_form: "Portal profile form",
  portal_activity: "Portal activity",
  webhook: "Webhook",
  csv: "CSV roster import",
  mcp_import: "MCP import",
};

export function buildMipadExternalConnectorBinding(args: {
  sourceKind: AcceleratorSourceKind;
  mode?: MipadConnectorMode | null;
  credentialsRef?: string | null;
  checkedAt?: string | null;
  tenantId?: string | null;
  portalId?: string | null;
}) {
  const mode = args.mode ?? defaultMode(args.sourceKind);
  const credentialsRef = args.credentialsRef ?? null;
  const connectionState = resolveConnectionState(mode, credentialsRef);
  const bindingId = `mipad_connector_${hashAcceleratorPrimitiveValue({
    tenantId: args.tenantId ?? MIPAD_TENANT_ID,
    portalId: args.portalId ?? MIPAD_PORTAL_ID,
    sourceKind: args.sourceKind,
    mode,
    credentialsRef,
  }).slice(0, 18)}`;

  return {
    schema: "accelerator.mipad.external_connector",
    version: 1,
    bindingId,
    tenantId: args.tenantId ?? MIPAD_TENANT_ID,
    portalId: args.portalId ?? MIPAD_PORTAL_ID,
    sourceKind: args.sourceKind,
    displayName: CONNECTOR_LABELS[args.sourceKind],
    mode,
    connectionState,
    credentialsRef,
    credentialBoundary: credentialBoundary(mode),
    primitiveRoute: "accelerator.source.capture",
    healthCheck: {
      checkedAt: args.checkedAt ?? "2026-05-16T12:00:00.000Z",
      status: connectionState === "connected" ? "passing" : "blocked",
      message: connectionState === "connected"
        ? `${CONNECTOR_LABELS[args.sourceKind]} is ready to emit source events.`
        : `${CONNECTOR_LABELS[args.sourceKind]} needs a secret reference before live ingestion.`,
    },
    readiness: {
      fixtureReady: mode === "fixture",
      operatorReady: mode === "manual_upload" || mode === "portal_native" || connectionState === "connected",
      productionConnected: resolveProductionConnected(mode, credentialsRef),
    },
    acceptedPayloads: acceptedPayloads(args.sourceKind),
  } satisfies MipadExternalConnectorBinding;
}

export function buildMipadDefaultConnectorBindings(args: {
  tenantId?: string | null;
  portalId?: string | null;
  checkedAt?: string | null;
} = {}) {
  return MIPAD_REQUIRED_SOURCE_KINDS.map((sourceKind) => buildMipadExternalConnectorBinding({
    sourceKind,
    mode: sourceKind === "airtable" ? "api_key_ref" : undefined,
    credentialsRef: sourceKind === "airtable" ? buildMipadSecretRef(args.tenantId ?? MIPAD_TENANT_ID, "airtable_roster") : null,
    tenantId: args.tenantId,
    portalId: args.portalId,
    checkedAt: args.checkedAt,
  }));
}

export function assertMipadExternalConnectorsReady(bindings: readonly MipadExternalConnectorBinding[]) {
  const missing = MIPAD_REQUIRED_SOURCE_KINDS.filter((sourceKind) => (
    !bindings.some((binding) => binding.sourceKind === sourceKind && binding.connectionState === "connected")
  ));
  if (missing.length > 0) {
    throw new Error(`MIPAD connector bindings are not connected: ${missing.join(", ")}`);
  }
  if (bindings.some((binding) => binding.credentialsRef && !binding.credentialBoundary.includes("secret_ref"))) {
    throw new Error("MIPAD live connector credentials must stay behind secret references.");
  }
  if (bindings.some((binding) => !binding.readiness.productionConnected)) {
    throw new Error("MIPAD production connector readiness is incomplete.");
  }
  return bindings;
}

function defaultMode(sourceKind: AcceleratorSourceKind): MipadConnectorMode {
  if (sourceKind === "manual" || sourceKind === "csv") return "manual_upload";
  if (sourceKind === "portal_form" || sourceKind === "portal_upload" || sourceKind === "portal_activity") return "portal_native";
  if (sourceKind === "airtable") return "api_key_ref";
  return "fixture";
}

function resolveConnectionState(mode: MipadConnectorMode, credentialsRef: string | null): MipadConnectorState {
  if (mode === "api_key_ref" || mode === "managed_oauth") return credentialsRef ? "connected" : "needs_credentials";
  if (mode === "fixture" || mode === "manual_upload" || mode === "portal_native") return "connected";
  return "disabled";
}

function resolveProductionConnected(mode: MipadConnectorMode, credentialsRef: string | null) {
  if (mode === "api_key_ref" || mode === "managed_oauth") return Boolean(credentialsRef);
  if (mode === "manual_upload" || mode === "portal_native") return true;
  return false;
}

function buildMipadSecretRef(tenantId: string, key: string) {
  return `secret://tenant/${tenantId}/mipad/${key}`;
}

function credentialBoundary(mode: MipadConnectorMode): MipadExternalConnectorBinding["credentialBoundary"] {
  if (mode === "api_key_ref" || mode === "managed_oauth") return "secret_ref_only";
  if (mode === "manual_upload") return "operator_upload_only";
  return "fixture_no_secret";
}

function acceptedPayloads(sourceKind: AcceleratorSourceKind) {
  if (sourceKind === "portal_upload") return ["headshot", "biography", "speaker_sheet", "consent_form"];
  if (sourceKind === "portal_activity") return ["profile_view", "document_download", "nudge_completed"];
  if (sourceKind === "portal_form") return ["profile_update", "rsvp_update", "speaker_interest"];
  if (sourceKind === "airtable" || sourceKind === "csv") return ["honoree_roster_row"];
  return ["operator_note", "manual_profile_patch"];
}
