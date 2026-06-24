export function requireClientPortalSolutionExpectedUpdatedAt(args: {
  currentUpdatedAt: string | null;
  operation: string;
  value: unknown;
}) {
  const expectedUpdatedAt = readExpectedUpdatedAt(args.value);
  if (expectedUpdatedAt === undefined) {
    throw new Error(`${args.operation} requires expectedUpdatedAt from the current solution draft.`);
  }
  if (expectedUpdatedAt !== args.currentUpdatedAt) {
    throw new Error(`${args.operation} expectedUpdatedAt does not match the current solution version.`);
  }
  return expectedUpdatedAt;
}

export function statusForClientPortalSolutionRevisionError(error: unknown, fallbackStatus = 400) {
  const message = error instanceof Error ? error.message : "";
  return message.includes("expectedUpdatedAt") || message.includes("changed before save")
    ? 409
    : fallbackStatus;
}

export function createNextClientPortalSolutionUpdatedAt(expectedUpdatedAt: string | null, now = new Date()) {
  const nowMs = now.getTime();
  const expectedMs = typeof expectedUpdatedAt === "string" ? Date.parse(expectedUpdatedAt) : NaN;
  const nextMs = Number.isFinite(expectedMs) && nowMs <= expectedMs ? expectedMs + 1 : nowMs;
  return new Date(nextMs).toISOString();
}

function readExpectedUpdatedAt(value: unknown) {
  if (typeof value === "string" && value.trim().length > 0) return value.trim();
  if (value === null) return null;
  return undefined;
}
