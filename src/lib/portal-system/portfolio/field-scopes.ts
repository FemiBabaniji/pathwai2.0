export const PORTFOLIO_FIELD_SCOPES = [
  "admin:legal_disclosure",
  "admin:financial_disclosure",
  "admin:medical_disclosure",
  "operator:internal_notes",
  "operator:risk_signals",
] as const;

export type PortfolioFieldScope = typeof PORTFOLIO_FIELD_SCOPES[number];

export const OPERATOR_PORTFOLIO_FIELD_SCOPES = [
  "operator:internal_notes",
  "operator:risk_signals",
] as const satisfies readonly PortfolioFieldScope[];

export const ADMIN_PORTFOLIO_FIELD_SCOPES = [
  "admin:legal_disclosure",
  "admin:financial_disclosure",
  "admin:medical_disclosure",
  "operator:internal_notes",
  "operator:risk_signals",
] as const satisfies readonly PortfolioFieldScope[];

const PORTFOLIO_FIELD_SCOPE_SET = new Set<string>(PORTFOLIO_FIELD_SCOPES);

export function isPortfolioFieldScope(value: unknown): value is PortfolioFieldScope {
  return typeof value === "string" && PORTFOLIO_FIELD_SCOPE_SET.has(value);
}

export function normalizePortfolioFieldScope(value: unknown): PortfolioFieldScope | null {
  return isPortfolioFieldScope(value) ? value : null;
}

export function mergePortfolioFieldScopes(
  scopes: ReadonlyArray<PortfolioFieldScope | null | undefined>,
): PortfolioFieldScope[] {
  const allowed = new Set(scopes.filter((scope): scope is PortfolioFieldScope => Boolean(scope)));
  return PORTFOLIO_FIELD_SCOPES.filter((scope) => allowed.has(scope));
}

export function readPortfolioFieldScopeArray(value: unknown): PortfolioFieldScope[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return mergePortfolioFieldScopes(value.map((entry) => normalizePortfolioFieldScope(entry)));
}
