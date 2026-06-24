import { readFiniteNumber } from "./types";

export class PortalDocumentContextBudgetExceededError extends Error {
  constructor(message = "Inline document processing exceeded its latency budget.") {
    super(message);
    this.name = "PortalDocumentContextBudgetExceededError";
  }
}

export function resolveBudgetDeadline(maxDurationMs: number | null | undefined) {
  const durationMs = readFiniteNumber(maxDurationMs);
  if (durationMs == null) {
    return null;
  }

  return Date.now() + Math.max(durationMs, 0);
}

export function assertWithinBudget(deadlineAt: number | null) {
  if (deadlineAt !== null && Date.now() >= deadlineAt) {
    throw new PortalDocumentContextBudgetExceededError();
  }
}

export function withBudget<T>(operation: Promise<T>, deadlineAt: number | null) {
  assertWithinBudget(deadlineAt);
  if (deadlineAt === null) {
    return operation;
  }

  const remainingMs = deadlineAt - Date.now();
  if (remainingMs <= 0) {
    throw new PortalDocumentContextBudgetExceededError();
  }

  return new Promise<T>((resolve, reject) => {
    let settled = false;
    const timeoutHandle = setTimeout(() => {
      settled = true;
      reject(new PortalDocumentContextBudgetExceededError());
    }, remainingMs);

    operation.then(
      (value) => {
        if (settled) return;
        settled = true;
        clearTimeout(timeoutHandle);
        resolve(value);
      },
      (error) => {
        if (settled) return;
        settled = true;
        clearTimeout(timeoutHandle);
        reject(error);
      },
    );
  });
}

export function isPortalDocumentContextBudgetExceededError(
  error: unknown,
): error is PortalDocumentContextBudgetExceededError {
  return error instanceof PortalDocumentContextBudgetExceededError;
}

