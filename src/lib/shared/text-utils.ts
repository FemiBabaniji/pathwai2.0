/**
 * Convert a kebab/snake/identifier-style token to a human label
 * with whitespace separation and Title Case.
 *
 * Examples:
 *   humanizeToken("portfolio_intake") === "Portfolio Intake"
 *   humanizeToken("ready-for-review") === "Ready For Review"
 */
export function humanizeToken(value: string): string {
  return value
    .replace(/[_-]+/g, " ")
    .trim()
    .replace(/\b\w/g, (character) => character.toUpperCase());
}
