export class PortalRuntimeAssistantError extends Error {
  code: string;
  status: number;

  constructor(args: { message: string; status: number; code: string }) {
    super(args.message);
    this.name = "PortalRuntimeAssistantError";
    this.code = args.code;
    this.status = args.status;
  }
}

export function isPortalRuntimeAssistantError(error: unknown): error is PortalRuntimeAssistantError {
  return error instanceof PortalRuntimeAssistantError;
}
