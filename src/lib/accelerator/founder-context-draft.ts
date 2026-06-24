import crypto from "node:crypto";
import type {
  PortfolioContextSubmission,
  PortfolioContextVisibilityScope,
  PortfolioEnrichmentProposal,
} from "@/lib/accelerator/portfolio/schema";
import {
  buildFounderContextDraftPreviewFields,
} from "./founder-context-draft-preview";
export type {
  FounderContextDraftEnvelope,
  FounderContextDraftPreview,
  FounderContextDraftSourceAnchor,
  FounderContextDraftTargetWidgetCandidate,
} from "./founder-context-draft-preview";

const FOUNDER_CONTEXT_DRAFT_TTL_MS = 15 * 60 * 1000;

type FounderContextDraftTokenPayload = {
  version: 1;
  portalId: string;
  userId: string;
  submission: PortfolioContextSubmission;
  proposal: PortfolioEnrichmentProposal;
  exp: number;
};

function getFounderContextDraftSecret() {
  return process.env.FOUNDER_CONTEXT_DRAFT_SECRET
    || process.env.ADMIN_IMPERSONATION_SECRET
    || process.env.SUPABASE_SERVICE_ROLE_KEY
    || "";
}

function encode(value: string) {
  return Buffer.from(value, "utf8").toString("base64url");
}

function decode(value: string) {
  return Buffer.from(value, "base64url").toString("utf8");
}

function timingSafeCompare(left: string, right: string) {
  const leftBuffer = Buffer.from(left);
  const rightBuffer = Buffer.from(right);
  if (leftBuffer.length !== rightBuffer.length) {
    return false;
  }

  return crypto.timingSafeEqual(leftBuffer, rightBuffer);
}

function isValidPayloadShape(value: unknown): value is FounderContextDraftTokenPayload {
  if (!value || typeof value !== "object") return false;

  const record = value as Record<string, unknown>;
  return record.version === 1
    && typeof record.portalId === "string"
    && typeof record.userId === "string"
    && typeof record.exp === "number"
    && Boolean(record.submission)
    && Boolean(record.proposal);
}

export function createFounderContextDraftPreview(args: {
  portalId: string;
  userId: string;
  submission: PortfolioContextSubmission;
  proposal: PortfolioEnrichmentProposal;
  ttlMs?: number;
  digestSummary?: string | null;
  extractedFacts?: readonly string[];
  targetWidgetRationale?: string | null;
  confidence?: number | null;
  suggestedVisibilityScope?: PortfolioContextVisibilityScope | null;
}): FounderContextDraftPreview {
  const secret = getFounderContextDraftSecret();
  if (!secret) {
    throw new Error("Founder context draft secret is not configured.");
  }

  const exp = Date.now() + Math.max(1, args.ttlMs ?? FOUNDER_CONTEXT_DRAFT_TTL_MS);
  const payload: FounderContextDraftTokenPayload = {
    version: 1,
    portalId: args.portalId,
    userId: args.userId,
    submission: args.submission,
    proposal: args.proposal,
    exp,
  };
  const encodedPayload = encode(JSON.stringify(payload));
  const signature = crypto
    .createHmac("sha256", secret)
    .update(encodedPayload)
    .digest("base64url");
  const previewFields = buildFounderContextDraftPreviewFields({
    submission: args.submission,
    proposal: args.proposal,
    digestSummary: args.digestSummary,
    extractedFacts: args.extractedFacts,
    targetWidgetRationale: args.targetWidgetRationale,
    confidence: args.confidence,
    suggestedVisibilityScope: args.suggestedVisibilityScope,
  });

  return {
    submission: args.submission,
    proposal: args.proposal,
    draftEnvelope: {
      token: `${encodedPayload}.${signature}`,
      expiresAt: new Date(exp).toISOString(),
    },
    ...previewFields,
  };
}

export function verifyFounderContextDraftEnvelope(args: {
  token: string;
  portalId: string;
  userId: string;
}) {
  const secret = getFounderContextDraftSecret();
  if (!secret) {
    return {
      ok: false as const,
      error: "Founder context draft secret is not configured.",
    };
  }

  const [encodedPayload, signature] = args.token.split(".");
  if (!encodedPayload || !signature) {
    return {
      ok: false as const,
      error: "The saved draft could not be read.",
    };
  }

  const expectedSignature = crypto
    .createHmac("sha256", secret)
    .update(encodedPayload)
    .digest("base64url");
  if (!timingSafeCompare(expectedSignature, signature)) {
    return {
      ok: false as const,
      error: "The saved draft is no longer valid.",
    };
  }

  try {
    const payload = JSON.parse(decode(encodedPayload)) as unknown;
    if (!isValidPayloadShape(payload)) {
      return {
        ok: false as const,
        error: "The saved draft is incomplete.",
      };
    }

    if (payload.exp <= Date.now()) {
      return {
        ok: false as const,
        error: "The saved draft expired. Please submit the note again.",
      };
    }

    if (payload.portalId !== args.portalId || payload.userId !== args.userId) {
      return {
        ok: false as const,
        error: "The saved draft belongs to a different session.",
      };
    }

    return {
      ok: true as const,
      submission: payload.submission,
      proposal: payload.proposal,
      expiresAt: new Date(payload.exp).toISOString(),
    };
  } catch {
    return {
      ok: false as const,
      error: "The saved draft could not be restored.",
    };
  }
}
