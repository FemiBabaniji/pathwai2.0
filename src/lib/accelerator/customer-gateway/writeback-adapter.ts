import { hashAcceleratorPrimitiveValue } from "@/lib/accelerator/primitives";
import type { AcceleratorExternalWritebackAdapter } from "@/lib/accelerator/writeback";
import type {
  AcceleratorCustomerGatewayIamPolicy,
  AcceleratorCustomerGatewayScope,
  AcceleratorCustomerWritebackApi,
  AcceleratorCustomerWritebackApiRequest,
} from "./contracts";
import type { createInMemoryCustomerCrmTable } from "./source-adapters";

export function createCustomerGatewayWritebackApi(args: {
  crmTable: ReturnType<typeof createInMemoryCustomerCrmTable>;
  policy: AcceleratorCustomerGatewayIamPolicy;
  scope: AcceleratorCustomerGatewayScope;
}): AcceleratorCustomerWritebackApi {
  const requests: AcceleratorCustomerWritebackApiRequest[] = [];

  return {
    dispatchGovernedWriteback: (request) => {
      const receivedAt = request.receivedAt ?? new Date().toISOString();
      if (request.dispatch.proposalId !== request.proposal.proposalId) {
        return {
          status: "failed" as const,
          externalAckId: null,
          externalVersionAfter: null,
          failureClass: "dispatch_proposal_mismatch",
          receivedAt,
        };
      }
      if (request.dispatch.dispatchStatus !== "dispatched") {
        return {
          status: "failed" as const,
          externalAckId: null,
          externalVersionAfter: null,
          failureClass: request.dispatch.failureClass ?? "dispatch_not_ready",
          receivedAt,
        };
      }
      if (request.dispatch.idempotencyKey !== request.proposal.idempotencyKey) {
        return {
          status: "failed" as const,
          externalAckId: null,
          externalVersionAfter: null,
          failureClass: "dispatch_idempotency_mismatch",
          receivedAt,
        };
      }
      const decision = args.policy.authorize({
        tokenValue: request.tokenValue,
        action: "writeback.dispatch",
        resource: {
          ...args.scope,
          externalSystemId: request.proposal.targetSystemId,
          externalObjectId: request.proposal.externalObjectId,
        },
        decidedAt: receivedAt,
      });
      const apiRequest: AcceleratorCustomerWritebackApiRequest = {
        schema: "accelerator.customer_writeback_api_request",
        version: 1,
        requestId: `customer_writeback_request_${hashAcceleratorPrimitiveValue({
          proposalId: request.proposal.proposalId,
          dispatchId: request.dispatch.dispatchId,
          receivedAt,
        }).slice(0, 32)}`,
        proposalId: request.proposal.proposalId,
        dispatchId: request.dispatch.dispatchId,
        targetSystemId: request.proposal.targetSystemId,
        externalObjectId: request.proposal.externalObjectId,
        proposedPatchHash: request.proposal.proposedPatchHash,
        policyDecisionId: decision.decisionId,
        receivedAt,
      };
      requests.push(apiRequest);

      if (!decision.allowed) {
        return {
          status: "failed" as const,
          externalAckId: null,
          externalVersionAfter: null,
          failureClass: `customer_policy_${decision.reason}`,
          receivedAt,
        };
      }
      const updated = args.crmTable.applyGovernedPatch({
        externalSystemId: request.proposal.targetSystemId,
        externalObjectId: request.proposal.externalObjectId,
        proposedPatch: request.proposal.proposedPatch,
        patchedAt: receivedAt,
      });
      if (!updated) {
        return {
          status: "failed" as const,
          externalAckId: null,
          externalVersionAfter: null,
          failureClass: "customer_record_missing",
          receivedAt,
        };
      }
      return {
        status: "acknowledged" as const,
        externalAckId: `customer_ack_${hashAcceleratorPrimitiveValue({
          requestId: apiRequest.requestId,
          externalVersionAfter: updated.externalVersion,
        }).slice(0, 32)}`,
        externalVersionAfter: updated.externalVersion,
        failureClass: null,
        receivedAt,
      };
    },
    listRequests: () => [...requests],
  };
}

export function createCustomerGatewayWritebackAdapter(args: {
  writebackApi: AcceleratorCustomerWritebackApi;
  tokenValue: string;
  receivedAt?: string | null;
}): AcceleratorExternalWritebackAdapter {
  return {
    dispatchWriteback: ({ proposal, dispatch }) => args.writebackApi.dispatchGovernedWriteback({
      tokenValue: args.tokenValue,
      proposal,
      dispatch,
      receivedAt: args.receivedAt ?? null,
    }),
  };
}
