"use client";

import {
  SettingsAvatar,
  SettingsBadge,
  type SettingsDrawerView,
  SettingsLedgerHeader,
  SettingsLedgerRow,
} from "@/components/dashboard/accelerator/settings/BfnSettingsUi";
import type { DiscordAgentOperatorSummary } from "@/lib/accelerator/discord-agent/inspector";
import { badgeToneFromInspectorTone, buildInitials, formatTimestamp, summarizeCapabilities } from "./discord-settings-helpers";
import type { DiscordLiveSummary, DiscordSetupPortalEntry } from "./discord-settings-types";

type OpenDrawer = (view: SettingsDrawerView) => void;

export function openRosterDrawer(args: {
  missingFounderLinks: number;
  onOpenDrawer: OpenDrawer;
  summary: DiscordAgentOperatorSummary | null;
}) {
  args.onOpenDrawer({
    section: "Discord",
    title: "Connection roster",
    source: (
      <div className="flex flex-wrap items-center gap-3">
        <Meta label="Live" value={String(args.summary?.livePortalCount ?? 0)} />
        <Meta label="Needs attention" value={String(args.summary?.needsAttentionCount ?? 0)} />
        <Meta label="Missing founder links" value={String(args.missingFounderLinks)} />
      </div>
    ),
    body: (
      <div>
        <SettingsLedgerHeader columns="1.1fr 1fr 1fr 100px"><div>Founder</div><div>Runtime</div><div>Capabilities</div><div style={{ textAlign: "right" }}>Status</div></SettingsLedgerHeader>
        {(args.summary?.connections ?? []).length === 0 ? (
          <EmptyState message="No founder portals are available for Discord setup yet." />
        ) : (args.summary?.connections ?? []).map((connection, index) => (
          <SettingsLedgerRow key={connection.portalId} columns="1.1fr 1fr 1fr 100px">
            <div className="flex items-center gap-3">
              <SettingsAvatar label={buildInitials(connection.founderName ?? connection.startupName)} tone={index % 5 === 0 ? "amber" : index % 5 === 1 ? "navy" : index % 5 === 2 ? "plum" : index % 5 === 3 ? "green" : "rose"} />
              <div className="min-w-0">
                <div>{connection.founderName ?? "Founder pending"}</div>
                <div className="truncate text-[11.5px]" style={{ color: "var(--color-bfn-ink-3)" }}>{connection.startupName}</div>
              </div>
            </div>
            <div className="text-[12px]" style={{ color: "var(--color-bfn-ink-3)" }}>
              <div>{connection.guildId ?? "Guild not set"}</div>
              <div>{connection.channelCount} channel{connection.channelCount === 1 ? "" : "s"}</div>
            </div>
            <div className="text-[12px]" style={{ color: "var(--color-bfn-ink-3)" }}>{summarizeCapabilities(connection.liveCapabilities)}</div>
            <div className="text-right">
              <SettingsBadge tone={badgeToneFromInspectorTone(connection.statusTone)} value={connection.founderLinked ? connection.statusLabel : "Founder link missing"} />
            </div>
          </SettingsLedgerRow>
        ))}
      </div>
    ),
  });
}

export function openProposalsDrawer(args: {
  onOpenDrawer: OpenDrawer;
  summary: DiscordAgentOperatorSummary | null;
}) {
  args.onOpenDrawer({
    section: "Discord",
    title: "Pending proposals",
    source: <div className="flex flex-wrap items-center gap-3"><Meta label="Awaiting review" value={String(args.summary?.pendingReviewCount ?? 0)} /></div>,
    body: (
      <div>
        <SettingsLedgerHeader columns="1fr 1.7fr 120px"><div>Founder</div><div>Proposal</div><div style={{ textAlign: "right" }}>Requested</div></SettingsLedgerHeader>
        {(args.summary?.pendingReviews ?? []).length === 0 ? (
          <EmptyState message="No Discord-origin founder updates are waiting for review." />
        ) : (args.summary?.pendingReviews ?? []).map((review, index) => (
          <SettingsLedgerRow key={review.proposalId} columns="1fr 1.7fr 120px">
            <div className="flex items-center gap-3">
              <SettingsAvatar label={buildInitials(review.founderName ?? review.startupName)} tone={index % 5 === 0 ? "amber" : index % 5 === 1 ? "navy" : index % 5 === 2 ? "plum" : index % 5 === 3 ? "green" : "rose"} />
              <div className="min-w-0">
                <div>{review.founderName ?? "Founder pending"}</div>
                <div className="truncate text-[11.5px]" style={{ color: "var(--color-bfn-ink-3)" }}>{review.startupName}</div>
              </div>
            </div>
            <div className="min-w-0">
              <div>{review.summary}</div>
              <div className="mt-1 text-[11.5px]" style={{ color: "var(--color-bfn-ink-3)" }}>
                {review.requestPurpose ? review.requestPurpose.replace(/_/g, " ") : "proposal review"}
                {review.widgetLabels.length > 0 ? ` · ${review.widgetLabels.join(", ")}` : ""}
              </div>
            </div>
            <div className="text-right text-[12px]" style={{ color: "var(--color-bfn-ink-3)" }}>{formatTimestamp(review.createdAt)}</div>
          </SettingsLedgerRow>
        ))}
      </div>
    ),
  });
}

export function openRuntimeDrawer(args: {
  liveSummary: DiscordLiveSummary;
  onOpenDrawer: OpenDrawer;
  selectedPortal: DiscordSetupPortalEntry | null;
  summary: DiscordAgentOperatorSummary | null;
}) {
  args.onOpenDrawer({
    section: "Discord",
    title: "Runtime details",
    source: (
      <div className="flex flex-wrap items-center gap-3">
        <Meta label="Portal" value={args.selectedPortal?.startupName ?? "None selected"} />
        <Meta label="Connection" value={args.liveSummary.connectionBadge.label} />
        <Meta label="Status" value={args.liveSummary.portalStatus.label} />
      </div>
    ),
    body: (
      <div>
        <SettingsLedgerHeader columns="1fr 1fr"><div>Runtime detail</div><div>Value</div></SettingsLedgerHeader>
        <RuntimeRow label="Operator connection" value={args.liveSummary.tenantConnection?.status ?? "not_connected"} />
        <RuntimeRow label="Lifecycle" value={args.liveSummary.tenantConnection?.lifecycleState ?? "Not available"} />
        <RuntimeRow label="Guild" value={args.liveSummary.selectedGuildName || "Not selected"} />
        <RuntimeRow label="Channel" value={args.liveSummary.selectedChannelName ? `#${args.liveSummary.selectedChannelName.replace(/^#/, "")}` : "Not selected"} />
        <RuntimeRow label="Founder link" value={args.selectedPortal?.config.linkedDiscordUsername ?? args.selectedPortal?.config.linkedDiscordDisplayName ?? args.selectedPortal?.config.linkedDiscordUserId ?? "Not linked"} />
        <RuntimeRow label="Command registration" value={args.selectedPortal?.config.commandRegistration.status ?? "not_requested"} />
        <RuntimeRow label="Live capabilities" value={summarizeCapabilities(args.liveSummary.selectedCapabilities)} />
        <RuntimeRow label="Recent activity" value={`${args.summary?.recentActivity.length ?? 0} recent events`} />
        {(args.summary?.recentActivity ?? []).length > 0 ? (
          <>
            <SettingsLedgerHeader columns="1fr 1.5fr 120px"><div>Event</div><div>Summary</div><div style={{ textAlign: "right" }}>At</div></SettingsLedgerHeader>
            {(args.summary?.recentActivity ?? []).slice(0, 6).map((activity) => (
              <SettingsLedgerRow key={activity.id} columns="1fr 1.5fr 120px">
                <div>{activity.title}</div>
                <div style={{ color: "var(--color-bfn-ink-3)" }}>{activity.summary}</div>
                <div className="text-right text-[12px]" style={{ color: "var(--color-bfn-ink-3)" }}>{formatTimestamp(activity.at)}</div>
              </SettingsLedgerRow>
            ))}
          </>
        ) : null}
      </div>
    ),
  });
}

function Meta({ label, value }: { label: string; value: string }) {
  return (
    <span className="text-[12px]">
      <span style={{ color: "var(--color-bfn-ink-3)" }}>{label}</span>{" "}
      <span style={{ color: "var(--color-bfn-ink-2)" }}>{value}</span>
    </span>
  );
}

function RuntimeRow({ label, value }: { label: string; value: string }) {
  return (
    <SettingsLedgerRow columns="1fr 1fr">
      <div>{label}</div>
      <div style={{ color: "var(--color-bfn-ink-3)" }}>{value}</div>
    </SettingsLedgerRow>
  );
}

function EmptyState({ message }: { message: string }) {
  return <div className="px-5 py-6 text-[13px]" style={{ color: "var(--color-bfn-ink-3)" }}>{message}</div>;
}
