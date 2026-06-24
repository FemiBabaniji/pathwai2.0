import type { SupabaseClient } from "@supabase/supabase-js";
import { generateTextCompletion } from "@/lib/ai/client";
import type { AcceleratorPublishedSnapshot } from "@/lib/accelerator/published-snapshot";
import { truncatePortfolioCopy } from "@/lib/accelerator/portfolio/schema";
import { buildFounderPortalStateUpdateColumns } from "@/lib/founder/published-runtime-repository";
import { stableHash } from "@/lib/stable-json";
import {
  SummaryGroup,
  asRecord,
  buildFallbackSummaryText,
  buildSummaryPrompt,
  buildSummarySubmission,
  findExistingSummarySubmission,
  readString,
  sortSummarySubmissions,
} from "./context-ledger-summaries-shared";
import {
  buildNextPortfolioState,
  buildPersistedSnapshot,
  buildSummaryGroups,
} from "./context-ledger-summaries-state";

const CONTEXT_LEDGER_SUMMARY_ANTHROPIC_MODEL = process.env.ANTHROPIC_ACCELERATOR_CONTEXT_LEDGER_SUMMARY_MODEL
  || "claude-3-5-haiku-20241022";

async function summarizeLedgerGroup(args: {
  tenantId: string;
  group: SummaryGroup;
}) {
  try {
    const result = await generateTextCompletion({
      tenantId: args.tenantId,
      purpose: "accelerator_context_ledger_summary",
      preferredProviders: ["anthropic", "openai"],
      modelByProvider: {
        anthropic: CONTEXT_LEDGER_SUMMARY_ANTHROPIC_MODEL,
        openai: process.env.OPENAI_ACCELERATOR_CONTEXT_LEDGER_SUMMARY_MODEL
          || process.env.OPENAI_PORTAL_ASSISTANT_MODEL
          || "gpt-4o-mini",
      },
      temperature: 0.1,
      maxTokens: 180,
      systemPrompt: [
        "You condense older founder-submitted context into one retrieval-friendly note.",
        "Preserve durable facts, asks, constraints, and timing.",
        "Mention uncertainty only if the entries conflict.",
        "Return plain text only.",
        "Keep the summary under 120 words.",
      ].join(" "),
      messages: [
        {
          role: "user",
          content: JSON.stringify({
            quarter: args.group.quarterLabel,
            widgetId: args.group.widgetId ?? null,
            widgetLabel: args.group.widgetLabel,
            visibilityScope: args.group.visibilityScope,
            sourceEntryCount: args.group.entries.length,
          }),
        },
        {
          role: "user",
          content: buildSummaryPrompt(args.group),
        },
      ],
      metadata: {
        widgetId: args.group.widgetId ?? null,
        quarterKey: args.group.quarterKey,
        quarterLabel: args.group.quarterLabel,
        visibilityScope: args.group.visibilityScope,
        sourceEntryCount: args.group.entries.length,
        contentHash: args.group.contentHash,
      },
    });
    return truncatePortfolioCopy(result.text, 720);
  } catch {
    return buildFallbackSummaryText(args.group);
  }
}

export async function ensurePersistedAcceleratorContextLedgerSummaries(args: {
  db: SupabaseClient;
  engagementId: string;
  tenantId: string;
  rawSnapshot: Record<string, unknown>;
  snapshot: AcceleratorPublishedSnapshot;
  now?: string;
  recentWindow?: number;
}) : Promise<AcceleratorPublishedSnapshot> {
  if (!args.snapshot.portfolioState) {
    return args.snapshot;
  }

  const now = args.now ?? new Date().toISOString();
  const existingSummarySubmissions = (args.snapshot.portfolioState.contextSubmissions ?? [])
    .filter((submission) => submission.actorType === "system" && submission.kind === "summary");
  const groups = buildSummaryGroups({
    portfolioState: args.snapshot.portfolioState,
    recentWindow: args.recentWindow,
  });

  const desiredSummaries = await Promise.all(groups.map(async (group) => {
    const existing = findExistingSummarySubmission({
      summaries: existingSummarySubmissions,
      group,
    });
    const existingMetadata = asRecord(existing?.metadata);
    const existingContentHash = readString(existingMetadata.summaryContentHash);
    if (existing && existingContentHash === group.contentHash && readString(existing.text)) {
      return existing;
    }

    const summaryText = await summarizeLedgerGroup({
      tenantId: args.tenantId,
      group,
    });

    return buildSummarySubmission({
      portalId: group.entries[0]?.submission.portalId ?? existing?.portalId ?? args.engagementId,
      existing,
      group,
      summaryText,
      now,
    });
  }));

  const currentSummaryHash = stableHash(sortSummarySubmissions(existingSummarySubmissions));
  const nextSummaryHash = stableHash(sortSummarySubmissions(desiredSummaries));
  if (currentSummaryHash === nextSummaryHash) {
    return args.snapshot;
  }

  const nextPortfolioState = buildNextPortfolioState({
    portfolioState: args.snapshot.portfolioState,
    summaries: desiredSummaries,
  });
  const nextSnapshot = buildPersistedSnapshot({
    rawSnapshot: args.rawSnapshot,
    portfolioState: nextPortfolioState,
    now,
  });
  const update = buildFounderPortalStateUpdateColumns({
    portalState: nextSnapshot,
    updatedAt: now,
  });
  const { error } = await args.db
    .from("engagements")
    .update(update)
    .eq("id", args.engagementId)
    .eq("tenant_id", args.tenantId);

  if (error) {
    throw new Error(error.message || "Failed to persist accelerator context ledger summaries.");
  }

  return {
    ...args.snapshot,
    acceleratorDataPack: {
      ...args.snapshot.acceleratorDataPack,
      contextLedger: nextSnapshot.acceleratorDataPack.contextLedger,
    },
    portalDataPack: {
      ...args.snapshot.portalDataPack,
      contextLedger: nextSnapshot.portalDataPack.contextLedger,
    },
    portfolioState: nextPortfolioState,
    portalLedger: nextPortfolioState,
  };
}
