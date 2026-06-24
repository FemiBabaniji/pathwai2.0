import type { AcceleratorContextLedgerEntry, AcceleratorDataPack } from "@/lib/accelerator/packet/types";
import type { BfnPortfolioViewModel } from "@/components/accelerator/shell/bfn-view-model";
import { truncatePortfolioCopy } from "@/lib/accelerator/portfolio/schema";
import type { PortfolioMutationSource } from "@/lib/accelerator/portfolio/schema";
import { formatPortfolioSourceLabel } from "@/lib/accelerator/portfolio/source-policy";

export function compactCopy(value: string | null | undefined, max = 88) {
  return truncatePortfolioCopy(value, max);
}

export function compact<T>(values: Array<T | null | undefined | false>) {
  return values.filter(Boolean) as T[];
}

export function compareIsoDescending(left: string | null | undefined, right: string | null | undefined) {
  if (left && right) return right.localeCompare(left);
  if (right) return 1;
  if (left) return -1;
  return 0;
}

export function sourceLabel(value: { source: string }) {
  return formatPortfolioSourceLabel(value.source as Parameters<typeof formatPortfolioSourceLabel>[0]);
}

export function initialsFromName(name: string | null | undefined) {
  return (name ?? "")
    .split(/\s+/g)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("") || "BF";
}

export function normalizeBfnSocialKind(kind: string): BfnPortfolioViewModel["founder"]["socials"][number]["kind"] {
  if (kind === "linkedin" || kind === "instagram" || kind === "twitter") {
    return kind;
  }

  return "link";
}

export function buildFounderRoleLine(args: {
  founderRole: string | null;
  startupName: string | null;
}) {
  return compact([
    args.founderRole,
    args.startupName ? `, ${args.startupName}` : null,
  ]).join("") || "Founder";
}

export function buildMetricRowsFromState(args: {
  stage: string | null;
  revenueStatus: string | null;
  cohort: string | null;
  readinessLabel: string;
}) : BfnPortfolioViewModel["metrics"] {
  return compact([
    args.revenueStatus ? { label: "Revenue", value: args.revenueStatus } : null,
    args.cohort ? { label: "Program", value: args.cohort } : null,
    args.stage ? { label: "Stage", value: args.stage } : null,
    args.readinessLabel ? { label: "Profile Status", value: args.readinessLabel } : null,
  ]);
}

export function clampPercent(value: number) {
  return Math.max(8, Math.min(100, Math.round(value)));
}

export function buildGoalRowsFromState(args: {
  goals: ReadonlyArray<string>;
  milestones: ReadonlyArray<string>;
}) : BfnPortfolioViewModel["goals"] {
  return args.goals.slice(0, 4).map((goal, index) => ({
    label: goal,
    target: args.milestones[index] ?? args.milestones[0] ?? "This cohort",
    progress: Math.max(28, 82 - (index * 16)),
  }));
}

export function buildContactItemsFromState(args: {
  email: string | null;
  phone: string | null;
  website: string | null;
  scheduleUrl: string | null;
}) : BfnPortfolioViewModel["contact"] {
  return compact([
    args.email
      ? { label: "Email", value: args.email, kind: "email" as const, href: `mailto:${args.email}` }
      : null,
    args.phone
      ? { label: "Phone", value: args.phone, kind: "phone" as const, href: `tel:${args.phone.replace(/\s+/g, "")}` }
      : null,
    args.scheduleUrl
      ? {
          label: "Schedule",
          value: args.scheduleUrl.replace(/^https?:\/\//, ""),
          kind: "schedule" as const,
          href: args.scheduleUrl,
        }
      : null,
    args.website
      ? {
          label: "Website",
          value: args.website.replace(/^https?:\/\//, ""),
          kind: "website" as const,
          href: args.website,
        }
      : null,
  ]);
}

export function domainLabel(value: string | null | undefined) {
  if (!value) return null;

  try {
    return new URL(value).hostname.replace(/^www\./, "");
  } catch {
    return value.replace(/^https?:\/\//, "");
  }
}
