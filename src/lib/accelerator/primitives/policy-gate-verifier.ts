import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  AcceleratorPrimitivePolicyGateEvidence,
  AcceleratorPrimitivePolicyGateVerifier,
} from "./runtime";

export function createInMemoryAcceleratorPolicyGateVerifier(args: {
  reviewDecisions?: readonly StoredPolicyGateEvidence[];
  consentRecords?: readonly StoredPolicyGateEvidence[];
}): AcceleratorPrimitivePolicyGateVerifier {
  const evidence = [...(args.reviewDecisions ?? []), ...(args.consentRecords ?? [])];
  return ({ gate, evidence: supplied, scope }) => evidence.some((record) => (
    record.gate === gate
    && record.evidenceId === supplied.evidenceId
    && record.evidenceKind === supplied.evidenceKind
    && record.status === supplied.status
    && record.tenantId === scope.tenantId
    && (record.portalId === null || !scope.portalId || record.portalId === scope.portalId)
  ));
}

export function createSupabaseAcceleratorPolicyGateVerifier(db: SupabaseClient): AcceleratorPrimitivePolicyGateVerifier {
  return async ({ gate, evidence, scope }) => {
    if (gate === "operator_approved_output" && evidence.evidenceKind === "review_decision") {
      const { data, error } = await db.from("accelerator_review_decisions")
        .select("review_decision_id,tenant_id,portal_id,gate,status")
        .eq("review_decision_id", evidence.evidenceId)
        .eq("tenant_id", scope.tenantId)
        .maybeSingle();
      if (error || !data) return false;
      return readString(data.gate) === gate
        && readString(data.status) === "approved"
        && matchesPortal(readString(data.portal_id), scope.portalId ?? null);
    }
    if (gate === "consent_verified" && evidence.evidenceKind === "consent_record") {
      const { data, error } = await db.from("accelerator_consent_records")
        .select("consent_record_id,tenant_id,portal_id,gate,status")
        .eq("consent_record_id", evidence.evidenceId)
        .eq("tenant_id", scope.tenantId)
        .maybeSingle();
      if (error || !data) return false;
      return readString(data.gate) === gate
        && readString(data.status) === "verified"
        && matchesPortal(readString(data.portal_id), scope.portalId ?? null);
    }
    return false;
  };
}

export type StoredPolicyGateEvidence = AcceleratorPrimitivePolicyGateEvidence & {
  tenantId: string;
  portalId: string | null;
};

function matchesPortal(recordPortalId: string | null, scopePortalId: string | null) {
  return recordPortalId === null || scopePortalId === null || recordPortalId === scopePortalId;
}

function readString(value: unknown) {
  return typeof value === "string" && value.length > 0 ? value : null;
}
