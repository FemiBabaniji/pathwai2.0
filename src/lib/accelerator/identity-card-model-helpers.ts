import type { AcceleratorUnifiedPortalCardModel } from "@/lib/accelerator/identity-card-model-types";

export function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

export function hasOwn<T extends object, K extends PropertyKey>(
  value: T,
  key: K,
): value is T & Record<K, unknown> {
  return Object.prototype.hasOwnProperty.call(value, key);
}

export function initialsFromName(value: string) {
  return value
    .split(/\s+/g)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("") || "BF";
}

export function buildFounderIdentityTitle(args: {
  founderRole?: string | null;
  startupName?: string | null;
  fallback: string;
}) {
  const founderRole = readString(args.founderRole);
  const startupName = readString(args.startupName);

  if (founderRole && startupName) return `${founderRole}, ${startupName}`;
  if (founderRole) return founderRole;
  if (startupName) return startupName;
  return args.fallback;
}

export function inferFounderRoleFromCard(card: AcceleratorUnifiedPortalCardModel) {
  if (card.startupName && card.title.endsWith(`, ${card.startupName}`)) {
    return card.title.slice(0, -1 * (card.startupName.length + 2));
  }

  if (card.startupName && card.title === card.startupName) {
    return null;
  }

  return card.title;
}

export function appendPortalAccessSearchParams(baseHref: string, args: {
  invite?: string | null;
  token?: string | null;
}) {
  const [pathname, search = ""] = baseHref.split("?");
  const searchParams = new URLSearchParams(search);

  if (args.token) searchParams.set("token", args.token);
  if (args.invite) searchParams.set("invite", args.invite);

  return searchParams.size > 0 ? `${pathname}?${searchParams.toString()}` : pathname;
}
