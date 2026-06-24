import crypto from "node:crypto";

function timingSafeCompare(left: string, right: string) {
  const leftBuffer = Buffer.from(left);
  const rightBuffer = Buffer.from(right);
  if (leftBuffer.length !== rightBuffer.length) {
    return false;
  }
  return crypto.timingSafeEqual(leftBuffer, rightBuffer);
}

export function sha256Hex(value: string) {
  return crypto.createHash("sha256").update(value).digest("hex");
}

export function parseWebhookTimestamp(value: string | null) {
  const trimmed = value?.trim();
  if (!trimmed) return null;

  if (/^\d+$/.test(trimmed)) {
    const numeric = Number.parseInt(trimmed, 10);
    if (!Number.isFinite(numeric)) return null;
    return trimmed.length > 10 ? numeric : numeric * 1000;
  }

  const parsed = Date.parse(trimmed);
  return Number.isFinite(parsed) ? parsed : null;
}

function verifyComposioCurrentSignature(args: {
  payload: string;
  signature: string | null;
  webhookId: string | null;
  webhookTimestamp: string | null;
  secret: string;
}) {
  if (!args.signature || !args.webhookId || !args.webhookTimestamp) {
    return false;
  }

  const signingString = `${args.webhookId}.${args.webhookTimestamp}.${args.payload}`;
  const expected = crypto
    .createHmac("sha256", args.secret)
    .update(signingString)
    .digest("base64");
  const received = args.signature.includes(",")
    ? (args.signature.split(",").pop()?.trim() ?? "")
    : args.signature.trim();

  return timingSafeCompare(expected, received);
}

function verifyComposioLegacySignature(payload: string, signature: string | null, secret: string) {
  if (!signature) {
    return false;
  }

  const expected = crypto
    .createHmac("sha256", secret)
    .update(payload)
    .digest("hex");

  return timingSafeCompare(expected, signature.trim());
}

export type ComposioWebhookVerificationResult =
  | { ok: true; mode: "current" | "legacy" | "unsigned_dev" }
  | { ok: false; message: string };

export function verifyComposioWebhookSignature(args: {
  payload: string;
  signature: string | null;
  webhookId: string | null;
  webhookTimestamp: string | null;
  legacySignature?: string | null;
  secret?: string | null;
  allowUnsigned?: boolean;
  allowLegacy?: boolean;
  toleranceSeconds?: number;
  nowMs?: number;
}): ComposioWebhookVerificationResult {
  const secret = args.secret?.trim();
  const allowUnsigned = args.allowUnsigned === true;
  const allowLegacy = args.allowLegacy === true;
  const toleranceMs = Math.max(1, args.toleranceSeconds ?? 300) * 1000;
  const nowMs = args.nowMs ?? Date.now();

  if (!secret) {
    if (allowUnsigned) {
      return { ok: true, mode: "unsigned_dev" };
    }
    return { ok: false, message: "Webhook signing secret is not configured" };
  }

  const hasCurrentHeaders = Boolean(args.signature || args.webhookId || args.webhookTimestamp);
  if (hasCurrentHeaders) {
    const timestampMs = parseWebhookTimestamp(args.webhookTimestamp);
    if (!args.signature || !args.webhookId || timestampMs == null) {
      return { ok: false, message: "Missing required Composio webhook signature headers" };
    }

    if (Math.abs(nowMs - timestampMs) > toleranceMs) {
      return { ok: false, message: "Webhook signature timestamp is outside the allowed replay window" };
    }

    if (verifyComposioCurrentSignature({
      payload: args.payload,
      signature: args.signature,
      webhookId: args.webhookId,
      webhookTimestamp: args.webhookTimestamp,
      secret,
    })) {
      return { ok: true, mode: "current" };
    }
  }

  if (allowLegacy && verifyComposioLegacySignature(args.payload, args.legacySignature ?? null, secret)) {
    return { ok: true, mode: "legacy" };
  }

  return { ok: false, message: "Invalid signature" };
}

function buildTwilioSignaturePayload(requestUrl: string, rawBody: string, contentType: string | null) {
  const normalizedContentType = contentType?.toLowerCase() ?? "";

  if (normalizedContentType.includes("application/x-www-form-urlencoded")) {
    const params = Array.from(new URLSearchParams(rawBody).entries())
      .sort(([left], [right]) => left.localeCompare(right));

    let payload = requestUrl;
    for (const [key, value] of params) {
      payload += `${key}${value}`;
    }
    return payload;
  }

  return requestUrl;
}

export function buildTwilioWebhookSignature(args: {
  authToken: string;
  requestUrl: string;
  rawBody: string;
  contentType: string | null;
}) {
  const payload = buildTwilioSignaturePayload(args.requestUrl, args.rawBody, args.contentType);
  return crypto.createHmac("sha1", args.authToken).update(payload).digest("base64");
}

export function verifyTwilioWebhookSignature(args: {
  authToken?: string | null;
  requestUrl: string;
  rawBody: string;
  contentType: string | null;
  signature: string | null;
}) {
  const authToken = args.authToken?.trim();
  if (!authToken) {
    return { ok: false as const, message: "Twilio auth token is not configured" };
  }

  const signature = args.signature?.trim();
  if (!signature) {
    return { ok: false as const, message: "Missing Twilio signature" };
  }

  const normalizedContentType = args.contentType?.toLowerCase() ?? "";
  if (normalizedContentType.includes("application/json")) {
    const requestUrl = new URL(args.requestUrl);
    const expectedBodyHash = requestUrl.searchParams.get("bodySHA256");
    if (expectedBodyHash && sha256Hex(args.rawBody) !== expectedBodyHash) {
      return { ok: false as const, message: "Twilio body hash mismatch" };
    }
  }

  const expected = buildTwilioWebhookSignature({
    authToken,
    requestUrl: args.requestUrl,
    rawBody: args.rawBody,
    contentType: args.contentType,
  });

  return timingSafeCompare(expected, signature)
    ? { ok: true as const }
    : { ok: false as const, message: "Invalid Twilio signature" };
}
