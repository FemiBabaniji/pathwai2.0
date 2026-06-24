import { hashAcceleratorPrimitiveValue } from "@/lib/accelerator/primitives";
import type {
  AcceleratorCustomerGatewayIamPolicy,
  AcceleratorCustomerRawPayloadRecord,
  AcceleratorCustomerRawPayloadStore,
} from "./contracts";
import { assertCustomerGatewayPolicyAllowed } from "./policy-adapter";

export function createInMemoryCustomerRawPayloadStore(args: {
  policy: AcceleratorCustomerGatewayIamPolicy;
}): AcceleratorCustomerRawPayloadStore {
  const records = new Map<string, AcceleratorCustomerRawPayloadRecord>();

  return {
    putRawPayload: (request) => {
      const writtenAt = request.writtenAt ?? new Date().toISOString();
      const payloadHash = hashAcceleratorPrimitiveValue(request.payload);
      const rawPayloadRef = buildCustomerRawPayloadRef({
        dataPlaneId: request.scope.dataPlaneId,
        externalSystemId: request.externalSystemId,
        externalObjectId: request.externalObjectId,
        payloadHash,
      });
      assertCustomerGatewayPolicyAllowed(args.policy.authorize({
        tokenValue: request.tokenValue,
        action: "raw_payload.write",
        resource: {
          ...request.scope,
          externalSystemId: request.externalSystemId,
          externalObjectId: request.externalObjectId,
          rawPayloadRef,
        },
        decidedAt: writtenAt,
      }));
      const record: AcceleratorCustomerRawPayloadRecord = {
        schema: "accelerator.customer_raw_payload_record",
        version: 1,
        tenantId: request.scope.tenantId,
        dataPlaneId: request.scope.dataPlaneId,
        runtimeScopeId: request.scope.runtimeScopeId,
        externalSystemId: request.externalSystemId,
        externalObjectId: request.externalObjectId,
        rawPayloadRef,
        payloadHash,
        payload: cloneRecord(request.payload),
        writtenAt,
      };
      records.set(rawPayloadRef, record);
      return { ...record, payload: cloneRecord(record.payload) };
    },
    readRawPayload: (request) => {
      const record = records.get(request.rawPayloadRef);
      if (!record) throw new Error("Customer raw payload ref was not found.");
      assertCustomerGatewayPolicyAllowed(args.policy.authorize({
        tokenValue: request.tokenValue,
        action: "raw_payload.read",
        resource: {
          tenantId: record.tenantId,
          portalId: null,
          dataPlaneId: record.dataPlaneId,
          runtimeScopeId: record.runtimeScopeId,
          externalSystemId: record.externalSystemId,
          externalObjectId: record.externalObjectId,
          rawPayloadRef: record.rawPayloadRef,
        },
        decidedAt: request.readAt ?? new Date().toISOString(),
      }));
      return cloneRecord(record.payload);
    },
    hasRawPayload: (rawPayloadRef) => records.has(rawPayloadRef),
    listRawPayloadRefs: () => [...records.keys()],
  };
}

function buildCustomerRawPayloadRef(args: {
  dataPlaneId: string;
  externalSystemId: string;
  externalObjectId: string;
  payloadHash: string;
}) {
  return [
    "customer-store:/",
    encodeURIComponent(args.dataPlaneId),
    encodeURIComponent(args.externalSystemId),
    encodeURIComponent(args.externalObjectId),
    args.payloadHash.slice(0, 32),
  ].join("/");
}

function cloneRecord(value: Record<string, unknown>) {
  return JSON.parse(JSON.stringify(value)) as Record<string, unknown>;
}
