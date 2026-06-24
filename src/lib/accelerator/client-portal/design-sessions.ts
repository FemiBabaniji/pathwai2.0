import type { AcceleratorPortalObjectClass } from "@/lib/accelerator/object-system";
import type { PortalBlueprintKind } from "@/lib/accelerator/portal-builder";
import { hashAcceleratorPrimitiveValue } from "@/lib/accelerator/primitives/stable-hash";

export const ACCELERATOR_CLIENT_PORTAL_DESIGN_SESSION_SCHEMA = "accelerator.client_portal.design_session";
export const ACCELERATOR_CLIENT_PORTAL_DESIGN_SESSION_VERSION = 1;

export const CLIENT_PORTAL_MODES = [
  "sales_room",
  "onboarding",
  "delivery",
  "member_dashboard",
  "portfolio_space",
] as const;

export type ClientPortalMode = typeof CLIENT_PORTAL_MODES[number];
export type ClientPortalDesignSessionStatus = "draft" | "preview_ready" | "published" | "archived";

export type ClientPortalDesignSessionAssumptions = {
  audience: string;
  visibility: "invite_only" | "tenant_team" | "member_visible" | "client_visible";
  requiredInputs: readonly string[];
  externalOutputs: readonly ("ui" | "mcp" | "vector" | "records" | "notification")[];
};

export type ClientPortalDesignSession = {
  schema: typeof ACCELERATOR_CLIENT_PORTAL_DESIGN_SESSION_SCHEMA;
  version: typeof ACCELERATOR_CLIENT_PORTAL_DESIGN_SESSION_VERSION;
  sessionId: string;
  tenantId: string;
  portalId: string | null;
  actorId: string;
  portalMode: ClientPortalMode;
  objectClass: Extract<AcceleratorPortalObjectClass, "client" | "member">;
  blueprintKind: PortalBlueprintKind;
  blueprintId: string;
  assumptions: ClientPortalDesignSessionAssumptions;
  status: ClientPortalDesignSessionStatus;
  createdAt: string;
  updatedAt: string;
};

export type ClientPortalDesignSessionStore = {
  saveDesignSession: (session: ClientPortalDesignSession) => Promise<void> | void;
  readDesignSession: (sessionId: string) => Promise<ClientPortalDesignSession | null> | ClientPortalDesignSession | null;
};

export function buildClientPortalDesignSession(args: {
  tenantId: string;
  actorId: string;
  portalMode: ClientPortalMode;
  objectClass: Extract<AcceleratorPortalObjectClass, "client" | "member">;
  blueprintKind?: PortalBlueprintKind | null;
  portalId?: string | null;
  blueprintId?: string | null;
  assumptions?: Partial<ClientPortalDesignSessionAssumptions>;
  generatedAt?: string | null;
}) {
  const generatedAt = args.generatedAt ?? new Date().toISOString();
  const blueprintKind = args.blueprintKind ?? (args.objectClass === "member" ? "member_portal" : "client_portal");
  const hash = hashAcceleratorPrimitiveValue({
    tenantId: args.tenantId,
    portalId: args.portalId ?? null,
    actorId: args.actorId,
    portalMode: args.portalMode,
    objectClass: args.objectClass,
    blueprintKind,
  });

  return {
    schema: ACCELERATOR_CLIENT_PORTAL_DESIGN_SESSION_SCHEMA,
    version: ACCELERATOR_CLIENT_PORTAL_DESIGN_SESSION_VERSION,
    sessionId: `client_portal_design_session_${hash.slice(0, 24)}`,
    tenantId: args.tenantId,
    portalId: args.portalId ?? null,
    actorId: args.actorId,
    portalMode: args.portalMode,
    objectClass: args.objectClass,
    blueprintKind,
    blueprintId: args.blueprintId ?? `${blueprintKind}_default`,
    assumptions: {
      audience: args.assumptions?.audience ?? defaultAudience(args.portalMode),
      visibility: args.assumptions?.visibility ?? defaultVisibility(args.objectClass),
      requiredInputs: args.assumptions?.requiredInputs ?? ["email", "name"],
      externalOutputs: args.assumptions?.externalOutputs ?? ["ui", "mcp", "vector", "records", "notification"],
    },
    status: "draft",
    createdAt: generatedAt,
    updatedAt: generatedAt,
  } satisfies ClientPortalDesignSession;
}

export async function saveClientPortalDesignSession(
  store: ClientPortalDesignSessionStore,
  session: ClientPortalDesignSession,
) {
  await store.saveDesignSession(session);
  return session;
}

export async function resumeClientPortalDesignSession(
  store: ClientPortalDesignSessionStore,
  sessionId: string,
) {
  const session = await store.readDesignSession(sessionId);
  if (!session) throw new Error(`Client portal design session not found: ${sessionId}`);
  return session;
}

export function serializeClientPortalDesignSession(session: ClientPortalDesignSession) {
  return JSON.stringify(session);
}

function defaultAudience(portalMode: ClientPortalMode) {
  if (portalMode === "sales_room") return "pre-close buyer or applicant";
  if (portalMode === "member_dashboard") return "active member";
  return "client stakeholder";
}

function defaultVisibility(objectClass: "client" | "member"): ClientPortalDesignSessionAssumptions["visibility"] {
  return objectClass === "member" ? "member_visible" : "client_visible";
}
