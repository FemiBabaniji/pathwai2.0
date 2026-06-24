import crypto from "node:crypto";
import type { NextRequest } from "next/server";

const AUTOMATION_TOKEN_PREFIX = "ldrm_";

function getAutomationSecretKey(): Buffer {
  const keyHex = process.env.AUTOMATION_ENCRYPTION_KEY || process.env.INTEGRATION_ENCRYPTION_KEY;
  if (!keyHex) {
    throw new Error("AUTOMATION_ENCRYPTION_KEY or INTEGRATION_ENCRYPTION_KEY environment variable is not set");
  }

  if (keyHex.length !== 64) {
    throw new Error("Automation encryption key must be 64 hex characters (32 bytes)");
  }

  return Buffer.from(keyHex, "hex");
}

export function parseAutomationBearerToken(request: NextRequest) {
  const authorization = request.headers.get("authorization");
  if (!authorization) return null;

  const [scheme, token] = authorization.split(/\s+/, 2);
  if (!scheme || !token || scheme.toLowerCase() !== "bearer") {
    return null;
  }

  const dotIndex = token.indexOf(".");
  if (!token.startsWith(AUTOMATION_TOKEN_PREFIX) || dotIndex <= AUTOMATION_TOKEN_PREFIX.length) {
    return null;
  }

  return {
    rawToken: token.trim(),
    keyPrefix: token.slice(0, dotIndex).trim(),
  };
}

export function hashAutomationApiKey(rawToken: string) {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

export function timingSafeEqualString(left: string, right: string) {
  const leftBuffer = Buffer.from(left, "utf8");
  const rightBuffer = Buffer.from(right, "utf8");
  if (leftBuffer.length !== rightBuffer.length) {
    return false;
  }
  return crypto.timingSafeEqual(leftBuffer, rightBuffer);
}

export function createAutomationApiKeyMaterial() {
  const publicId = crypto.randomBytes(9).toString("base64url");
  const secret = crypto.randomBytes(24).toString("base64url");
  const keyPrefix = `${AUTOMATION_TOKEN_PREFIX}${publicId}`;
  const rawToken = `${keyPrefix}.${secret}`;

  return {
    rawToken,
    keyPrefix,
    keyHash: hashAutomationApiKey(rawToken),
  };
}

export function encryptAutomationWebhookSecret(secret: string) {
  const key = getAutomationSecretKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([
    cipher.update(secret, "utf8"),
    cipher.final(),
  ]);
  const authTag = cipher.getAuthTag();

  return [
    iv.toString("base64"),
    authTag.toString("base64"),
    encrypted.toString("base64"),
  ].join(":");
}

export function decryptAutomationWebhookSecret(encryptedSecret: string) {
  const key = getAutomationSecretKey();
  const parts = encryptedSecret.split(":");

  if (parts.length !== 3) {
    throw new Error("Invalid encrypted automation secret format");
  }

  const [ivB64, authTagB64, ciphertextB64] = parts;
  const decipher = crypto.createDecipheriv(
    "aes-256-gcm",
    key,
    Buffer.from(ivB64, "base64"),
  );
  decipher.setAuthTag(Buffer.from(authTagB64, "base64"));

  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(ciphertextB64, "base64")),
    decipher.final(),
  ]);

  return decrypted.toString("utf8");
}
