export const ACCELERATOR_ASK_HANDOFF_QUERY_PARAM = "handoff";
export const ACCELERATOR_ASK_THREAD_QUERY_PARAM = "thread";

const ACCELERATOR_ASK_HANDOFF_STORAGE_PREFIX = "accelerator.ask.handoff";
const ACCELERATOR_ASK_HANDOFF_MAX_AGE_MS = 5 * 60 * 1000;

type AskDraftHandoffPayload = {
  prompt: string;
  source: string | null;
  submittedAt: number;
};

function buildAskDraftHandoffStorageKey(handoffId: string) {
  return `${ACCELERATOR_ASK_HANDOFF_STORAGE_PREFIX}:${handoffId}`;
}

function generateAskDraftHandoffId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `ask-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function createAskDraftHandoff(args: {
  prompt: string;
  source: string;
  storage: Pick<Storage, "setItem">;
}) {
  const handoffId = generateAskDraftHandoffId();
  const payload: AskDraftHandoffPayload = {
    prompt: args.prompt,
    source: args.source,
    submittedAt: Date.now(),
  };
  args.storage.setItem(buildAskDraftHandoffStorageKey(handoffId), JSON.stringify(payload));
  return handoffId;
}

export function readAskDraftHandoff(args: {
  handoffId: string;
  storage: Pick<Storage, "getItem">;
}) {
  const raw = args.storage.getItem(buildAskDraftHandoffStorageKey(args.handoffId));
  if (!raw) return null;

  try {
    const payload = JSON.parse(raw) as Partial<AskDraftHandoffPayload>;
    const prompt = typeof payload.prompt === "string" ? payload.prompt.trim() : "";
    const submittedAt = typeof payload.submittedAt === "number" ? payload.submittedAt : 0;
    if (!prompt) return null;
    if (Date.now() - submittedAt > ACCELERATOR_ASK_HANDOFF_MAX_AGE_MS) return null;
    return prompt;
  } catch {
    return raw.trim() || null;
  }
}

export function clearAskDraftHandoff(args: {
  handoffId: string;
  storage: Pick<Storage, "removeItem">;
}) {
  args.storage.removeItem(buildAskDraftHandoffStorageKey(args.handoffId));
}
