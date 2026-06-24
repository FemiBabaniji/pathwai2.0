export class NonRetryableQueueJobError extends Error {
  readonly code: string | null;
  readonly diagnostics: Record<string, unknown> | null;

  constructor(
    message: string,
    options?: {
      code?: string | null;
      diagnostics?: Record<string, unknown> | null;
      cause?: unknown;
    },
  ) {
    super(message);
    this.name = "NonRetryableQueueJobError";
    this.code = options?.code ?? null;
    this.diagnostics = options?.diagnostics ?? null;

    if (options && "cause" in options) {
      (this as Error & { cause?: unknown }).cause = options.cause;
    }
  }
}

export function isNonRetryableQueueJobError(error: unknown): error is NonRetryableQueueJobError {
  return error instanceof NonRetryableQueueJobError;
}

export function readQueueJobErrorCode(error: unknown) {
  return error instanceof NonRetryableQueueJobError ? error.code : null;
}

export function readQueueJobDiagnostics(error: unknown) {
  return error instanceof NonRetryableQueueJobError ? error.diagnostics : null;
}
