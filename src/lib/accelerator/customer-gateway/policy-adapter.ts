import { hashAcceleratorPrimitiveValue } from "@/lib/accelerator/primitives";
import type {
  AcceleratorCustomerGatewayIamPolicy,
  AcceleratorCustomerGatewayPolicyDecision,
  AcceleratorCustomerGatewayResource,
  AcceleratorCustomerGatewayToken,
  AcceleratorCustomerGatewayVault,
} from "./contracts";

export function createInMemoryCustomerGatewayVault(): AcceleratorCustomerGatewayVault {
  const tokensByValue = new Map<string, AcceleratorCustomerGatewayToken>();

  return {
    issueToken: (args) => {
      const issuedAt = args.issuedAt ?? new Date().toISOString();
      const tokenId = args.tokenId ?? `customer_token_${hashAcceleratorPrimitiveValue({
        principalId: args.principalId,
        principalClass: args.principalClass,
        scope: args.scope,
        issuedAt,
        expiresAt: args.expiresAt,
      }).slice(0, 32)}`;
      const tokenValue = `cgt_${hashAcceleratorPrimitiveValue({
        tokenId,
        issuedAt,
        expiresAt: args.expiresAt,
        nonce: tokensByValue.size,
      }).slice(0, 48)}`;
      const token: AcceleratorCustomerGatewayToken = {
        schema: "accelerator.customer_gateway_token",
        version: 1,
        tokenId,
        tokenValue,
        principalId: args.principalId,
        principalClass: args.principalClass,
        scope: args.scope,
        allowedActions: [...args.allowedActions],
        allowedExternalSystemIds: [...(args.allowedExternalSystemIds ?? [])],
        issuedAt,
        expiresAt: args.expiresAt,
        revokedAt: null,
      };
      tokensByValue.set(tokenValue, token);
      return token;
    },
    rotateToken: (tokenValue, args) => {
      const previous = tokensByValue.get(tokenValue);
      if (!previous) throw new Error("Customer gateway token cannot be rotated because it does not exist.");
      const revoked = {
        ...previous,
        revokedAt: args?.issuedAt ?? new Date().toISOString(),
      };
      tokensByValue.set(tokenValue, revoked);
      return thisIssueToken(tokensByValue, {
        principalId: previous.principalId,
        principalClass: previous.principalClass,
        scope: previous.scope,
        allowedActions: previous.allowedActions,
        allowedExternalSystemIds: previous.allowedExternalSystemIds,
        issuedAt: args?.issuedAt ?? null,
        expiresAt: args?.expiresAt ?? previous.expiresAt,
      });
    },
    revokeToken: (tokenValue, revokedAt) => {
      const previous = tokensByValue.get(tokenValue);
      if (!previous) throw new Error("Customer gateway token cannot be revoked because it does not exist.");
      const revoked = { ...previous, revokedAt: revokedAt ?? new Date().toISOString() };
      tokensByValue.set(tokenValue, revoked);
      return revoked;
    },
    readToken: (tokenValue) => tokensByValue.get(tokenValue) ?? null,
  };
}

function thisIssueToken(
  tokensByValue: Map<string, AcceleratorCustomerGatewayToken>,
  args: Parameters<AcceleratorCustomerGatewayVault["issueToken"]>[0],
) {
  const issuedAt = args.issuedAt ?? new Date().toISOString();
  const tokenId = args.tokenId ?? `customer_token_${hashAcceleratorPrimitiveValue({
    principalId: args.principalId,
    principalClass: args.principalClass,
    scope: args.scope,
    issuedAt,
    expiresAt: args.expiresAt,
  }).slice(0, 32)}`;
  const tokenValue = `cgt_${hashAcceleratorPrimitiveValue({
    tokenId,
    issuedAt,
    expiresAt: args.expiresAt,
    nonce: tokensByValue.size,
  }).slice(0, 48)}`;
  const token: AcceleratorCustomerGatewayToken = {
    schema: "accelerator.customer_gateway_token",
    version: 1,
    tokenId,
    tokenValue,
    principalId: args.principalId,
    principalClass: args.principalClass,
    scope: args.scope,
    allowedActions: [...args.allowedActions],
    allowedExternalSystemIds: [...(args.allowedExternalSystemIds ?? [])],
    issuedAt,
    expiresAt: args.expiresAt,
    revokedAt: null,
  };
  tokensByValue.set(tokenValue, token);
  return token;
}

export function createCustomerGatewayIamPolicy(args: {
  vault: AcceleratorCustomerGatewayVault;
}): AcceleratorCustomerGatewayIamPolicy {
  const decisions: AcceleratorCustomerGatewayPolicyDecision[] = [];

  return {
    authorize: (request) => {
      const decidedAt = request.decidedAt ?? new Date().toISOString();
      const token = args.vault.readToken(request.tokenValue);
      const decision = evaluateCustomerGatewayAccess({
        token,
        action: request.action,
        resource: request.resource,
        decidedAt,
      });
      decisions.push(decision);
      return decision;
    },
    listDecisions: () => [...decisions],
  };
}

function evaluateCustomerGatewayAccess(args: {
  token: AcceleratorCustomerGatewayToken | null;
  action: AcceleratorCustomerGatewayPolicyDecision["action"];
  resource: AcceleratorCustomerGatewayResource;
  decidedAt: string;
}): AcceleratorCustomerGatewayPolicyDecision {
  if (!args.token) {
    return decision({
      ...args,
      token: null,
      allowed: false,
      reason: "token_missing",
    });
  }
  if (args.token.revokedAt) {
    return decision({
      ...args,
      allowed: false,
      reason: "token_revoked",
    });
  }
  if (Date.parse(args.token.expiresAt) <= Date.parse(args.decidedAt)) {
    return decision({
      ...args,
      allowed: false,
      reason: "token_expired",
    });
  }
  if (Date.parse(args.token.issuedAt) > Date.parse(args.decidedAt)) {
    return decision({
      ...args,
      allowed: false,
      reason: "token_not_yet_valid",
    });
  }
  if (!scopeMatches(args.token.scope, args.resource)) {
    return decision({
      ...args,
      allowed: false,
      reason: "scope_mismatch",
    });
  }
  if (!args.token.allowedActions.includes(args.action)) {
    return decision({
      ...args,
      allowed: false,
      reason: "action_not_granted",
    });
  }
  if (
    args.resource.externalSystemId
    && args.token.allowedExternalSystemIds.length > 0
    && !args.token.allowedExternalSystemIds.includes(args.resource.externalSystemId)
  ) {
    return decision({
      ...args,
      allowed: false,
      reason: "external_system_not_granted",
    });
  }
  return decision({
    ...args,
    allowed: true,
    reason: "allowed_by_customer_policy",
  });
}

function decision(args: {
  token: AcceleratorCustomerGatewayToken | null;
  action: AcceleratorCustomerGatewayPolicyDecision["action"];
  resource: AcceleratorCustomerGatewayResource;
  decidedAt: string;
  allowed: boolean;
  reason: string;
}): AcceleratorCustomerGatewayPolicyDecision {
  return {
    schema: "accelerator.customer_gateway_policy_decision",
    version: 1,
    decisionId: `customer_gateway_policy_${hashAcceleratorPrimitiveValue({
      tokenId: args.token?.tokenId ?? null,
      action: args.action,
      resource: args.resource,
      decidedAt: args.decidedAt,
      allowed: args.allowed,
      reason: args.reason,
    }).slice(0, 32)}`,
    allowed: args.allowed,
    reason: args.reason,
    tokenId: args.token?.tokenId ?? null,
    principalId: args.token?.principalId ?? null,
    principalClass: args.token?.principalClass ?? null,
    action: args.action,
    resource: args.resource,
    decidedAt: args.decidedAt,
  };
}

function scopeMatches(
  tokenScope: AcceleratorCustomerGatewayResource,
  resource: AcceleratorCustomerGatewayResource,
) {
  return tokenScope.tenantId === resource.tenantId
    && tokenScope.portalId === resource.portalId
    && tokenScope.dataPlaneId === resource.dataPlaneId
    && tokenScope.runtimeScopeId === resource.runtimeScopeId;
}

export function assertCustomerGatewayPolicyAllowed(decision: AcceleratorCustomerGatewayPolicyDecision) {
  if (!decision.allowed) {
    throw new Error(`Customer gateway policy denied ${decision.action}: ${decision.reason}.`);
  }
  return decision;
}
