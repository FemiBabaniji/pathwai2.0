import type { AcceleratorSourceKind } from "@/lib/accelerator/object-system";
import { hashAcceleratorPrimitiveValue } from "@/lib/accelerator/primitives";
import type {
  AcceleratorCustomerCrmRecord,
  AcceleratorCustomerGatewayEvent,
  AcceleratorCustomerGatewayEventBus,
  AcceleratorCustomerGatewayIamPolicy,
  AcceleratorCustomerGatewayScope,
  AcceleratorCustomerRawPayloadStore,
  AcceleratorCustomerSourceCapture,
} from "./contracts";
import { assertCustomerGatewayPolicyAllowed } from "./policy-adapter";

export function createInMemoryCustomerCrmTable(args: {
  policy: AcceleratorCustomerGatewayIamPolicy;
  records: readonly AcceleratorCustomerCrmRecord[];
}) {
  const records = new Map<string, AcceleratorCustomerCrmRecord>();
  for (const record of args.records) records.set(recordKey(record.externalSystemId, record.externalObjectId), cloneRecord(record));

  return {
    readRecord: (request: {
      tokenValue: string;
      scope: AcceleratorCustomerGatewayScope;
      externalSystemId: string;
      externalObjectId: string;
      readAt?: string | null;
    }) => {
      assertCustomerGatewayPolicyAllowed(args.policy.authorize({
        tokenValue: request.tokenValue,
        action: "crm.read",
        resource: {
          ...request.scope,
          externalSystemId: request.externalSystemId,
          externalObjectId: request.externalObjectId,
        },
        decidedAt: request.readAt ?? new Date().toISOString(),
      }));
      const record = records.get(recordKey(request.externalSystemId, request.externalObjectId));
      if (!record) throw new Error("Customer CRM record was not found.");
      return cloneRecord(record);
    },
    applyGovernedPatch: (request: {
      externalSystemId: string;
      externalObjectId: string;
      proposedPatch: Record<string, unknown>;
      patchedAt: string;
    }) => {
      const key = recordKey(request.externalSystemId, request.externalObjectId);
      const previous = records.get(key);
      if (!previous) return null;
      const versionNumber = Number(previous.externalVersion.replace(/^customer_version_/, "")) || 0;
      const next: AcceleratorCustomerCrmRecord = {
        ...previous,
        fields: {
          ...previous.fields,
          ...cloneUnknownRecord(request.proposedPatch),
        },
        externalVersion: `customer_version_${versionNumber + 1}`,
        updatedAt: request.patchedAt,
      };
      records.set(key, next);
      return cloneRecord(next);
    },
  };
}

export function createInMemoryCustomerGatewayEventBus(args: {
  policy: AcceleratorCustomerGatewayIamPolicy;
}): AcceleratorCustomerGatewayEventBus {
  const events: AcceleratorCustomerGatewayEvent[] = [];
  return {
    publishEvent: (request) => {
      assertCustomerGatewayPolicyAllowed(args.policy.authorize({
        tokenValue: request.tokenValue,
        action: "event.publish",
        resource: {
          tenantId: request.event.tenantId,
          portalId: null,
          dataPlaneId: request.event.dataPlaneId,
          runtimeScopeId: request.event.runtimeScopeId,
          externalSystemId: request.event.externalSystemId,
          externalObjectId: request.event.externalObjectId,
          rawPayloadRef: request.event.rawPayloadRef,
        },
        decidedAt: request.event.occurredAt,
      }));
      const event: AcceleratorCustomerGatewayEvent = {
        ...request.event,
        schema: "accelerator.customer_gateway_event",
        version: 1,
        eventId: request.event.eventId ?? `customer_gateway_event_${hashAcceleratorPrimitiveValue(request.event).slice(0, 32)}`,
      };
      events.push(event);
      return event;
    },
    listEvents: () => [...events],
  };
}

export function createCustomerGatewaySourceAdapter(args: {
  crmTable: ReturnType<typeof createInMemoryCustomerCrmTable>;
  policy: AcceleratorCustomerGatewayIamPolicy;
  rawPayloadStore: AcceleratorCustomerRawPayloadStore;
  eventBus: AcceleratorCustomerGatewayEventBus;
}) {
  return {
    captureSourceRecord: (request: {
      tokenValue: string;
      scope: AcceleratorCustomerGatewayScope;
      sourceKind?: Extract<AcceleratorSourceKind, "airtable" | "webhook" | "csv" | "manual"> | null;
      externalSystemId: string;
      externalObjectId: string;
      objectClass: AcceleratorCustomerCrmRecord["objectClass"];
      authorityRuleSetId?: string | null;
      acceptedAt?: string | null;
    }): AcceleratorCustomerSourceCapture => {
      const acceptedAt = request.acceptedAt ?? new Date().toISOString();
      const decisionCountBeforeCapture = args.policy.listDecisions().length;
      const record = args.crmTable.readRecord({
        tokenValue: request.tokenValue,
        scope: request.scope,
        externalSystemId: request.externalSystemId,
        externalObjectId: request.externalObjectId,
        readAt: acceptedAt,
      });
      const rawPayload = {
        externalSystemId: record.externalSystemId,
        externalObjectId: record.externalObjectId,
        objectClass: record.objectClass,
        fields: record.fields,
        externalVersion: record.externalVersion,
        updatedAt: record.updatedAt,
      };
      const rawRecord = args.rawPayloadStore.putRawPayload({
        tokenValue: request.tokenValue,
        scope: request.scope,
        externalSystemId: record.externalSystemId,
        externalObjectId: record.externalObjectId,
        payload: rawPayload,
        writtenAt: acceptedAt,
      });
      const event = args.eventBus.publishEvent({
        tokenValue: request.tokenValue,
        event: {
          eventType: "customer.source_record_captured",
          tenantId: request.scope.tenantId,
          dataPlaneId: request.scope.dataPlaneId,
          runtimeScopeId: request.scope.runtimeScopeId,
          externalSystemId: record.externalSystemId,
          externalObjectId: record.externalObjectId,
          rawPayloadRef: rawRecord.rawPayloadRef,
          payloadHash: rawRecord.payloadHash,
          occurredAt: acceptedAt,
        },
      });
      const decisions = args.policy.listDecisions()
        .slice(decisionCountBeforeCapture)
        .map((decision) => decision.decisionId);
      return {
        schema: "accelerator.customer_source_capture",
        version: 1,
        sourceInput: {
          sourceKind: request.sourceKind ?? record.sourceKind,
          externalId: record.externalObjectId,
          externalAuthorityRef: {
            externalSystemId: record.externalSystemId,
            externalObjectId: record.externalObjectId,
            objectClass: request.objectClass,
            sourceVersion: record.externalVersion,
            authorityRuleSetId: request.authorityRuleSetId ?? "customer_gateway_authority_rules.v1",
          },
          occurredAt: record.updatedAt,
          acceptedAt,
          rawPayloadRef: null,
          customerRawPayloadRef: rawRecord.rawPayloadRef,
          customerRawPayloadHash: rawRecord.payloadHash,
          payloadStoragePolicy: "hash_ref_only",
          redactedPayloadPreview: {
            fields: Object.keys(record.fields).sort(),
            sourceVersion: record.externalVersion,
          },
          normalizedPayload: buildCustomerGatewayNormalizedPayload(record),
        },
        rawPayloadRef: rawRecord.rawPayloadRef,
        payloadHash: rawRecord.payloadHash,
        externalVersion: record.externalVersion,
        customerEventId: event.eventId,
        policyDecisionIds: decisions,
      };
    },
  };
}

export function buildCustomerGatewayNormalizedPayload(record: AcceleratorCustomerCrmRecord) {
  const email = readString(record.fields.email);
  const domain = readString(record.fields.domain) ?? domainFromEmail(email) ?? readString(record.fields.websiteDomain);
  return {
    emailHash: email ? identityHash("email", email.toLowerCase()) : undefined,
    domainHash: domain ? identityHash("domain", domain.toLowerCase()) : undefined,
    externalWebhookId: record.externalObjectId,
  };
}

function identityHash(label: string, value: string) {
  return `sha256:${hashAcceleratorPrimitiveValue({ label, value })}`;
}

function domainFromEmail(email: string | null) {
  return email?.split("@")[1] ?? null;
}

function readString(value: unknown) {
  return typeof value === "string" && value.length > 0 ? value : null;
}

function recordKey(externalSystemId: string, externalObjectId: string) {
  return `${externalSystemId}:${externalObjectId}`;
}

function cloneRecord(record: AcceleratorCustomerCrmRecord) {
  return JSON.parse(JSON.stringify(record)) as AcceleratorCustomerCrmRecord;
}

function cloneUnknownRecord(record: Record<string, unknown>) {
  return JSON.parse(JSON.stringify(record)) as Record<string, unknown>;
}
