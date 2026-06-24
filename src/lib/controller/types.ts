export type PortalControllerRuntimeFamily = "accelerator" | "immigration";

export type PortalControllerContext = {
  portalId?: string | null;
  packetId?: string | null;
  portalSlug?: string | null;
  originPortalSlug?: string | null;
  tenantSlug?: string | null;
  token?: string | null;
  invite?: string | null;
  dispatchUrl?: string | null;
  runtimeFamily?: PortalControllerRuntimeFamily | null;
  assistantAllowed?: boolean | null;
};

export type ControllerEventActor = {
  type: "system" | "user" | "operator";
  id: string | null;
};

export type ControllerEventInput = {
  packetId: string;
  portalId: string;
  type: string;
  actor: ControllerEventActor;
  payload: Record<string, unknown>;
  visibilityImpact: "client_visible" | "internal_only";
  requiresApproval: boolean;
};
