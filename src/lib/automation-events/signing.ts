import crypto from "node:crypto";

export function buildAutomationWebhookSignature(secret: string, timestamp: string, rawBody: string) {
  return crypto.createHmac("sha256", secret).update(`${timestamp}.${rawBody}`).digest("hex");
}

export function buildAutomationSignatureHeader(secret: string, timestamp: string, rawBody: string) {
  return `sha256=${buildAutomationWebhookSignature(secret, timestamp, rawBody)}`;
}
