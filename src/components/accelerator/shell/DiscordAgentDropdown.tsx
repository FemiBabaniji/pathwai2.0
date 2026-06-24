"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, Link2, Unlink, X } from "lucide-react";
import {
  buildFounderDiscordAgentInspectorSummary,
  type FounderDiscordAgentInspectorSummary,
} from "@/lib/accelerator/discord-agent/inspector-client";
import { DISCORD_ICON } from "@/lib/brand-icons";
import { normalizeAcceleratorDiscordAgentConfig } from "@/lib/accelerator/discord-agent/schema";
import type { AcceleratorDiscordAgentConfig } from "@/lib/accelerator/discord-agent/types";
import { useFounderPortalEditing } from "./FounderPortalEditingContext";
import { DiscordAgentInspectorPanel } from "./discord-agent/InspectorPanel";

type DiscordAgentDropdownProps = {
  compact?: boolean;
  triggerLabel?: string;
  triggerClassName?: string;
};

type DiscordAgentDropdownPanelProps = {
  draftConfig: AcceleratorDiscordAgentConfig;
  publishedConfig: AcceleratorDiscordAgentConfig;
  dirty: boolean;
  savePending: boolean;
  publishPending: boolean;
  linkPending?: boolean;
  persistenceScope: string;
  lastSavedAt: string | null;
  lastPublishedAt: string | null;
  statusMessage: string | null;
  inspectorSummary?: FounderDiscordAgentInspectorSummary | null;
  onDraftChange?: (config: AcceleratorDiscordAgentConfig) => void;
  onSaveDraft?: () => void | Promise<void>;
  onPublish?: () => void | Promise<void>;
  onReset?: () => void;
  onLinkAccount?: () => void;
  onUnlinkAccount?: () => void | Promise<void>;
  onClose?: () => void;
};

function DiscordLogo({
  className,
  title = "Discord",
}: {
  className?: string;
  title?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="currentColor"
      role="img"
      aria-label={title}
    >
      <path d={DISCORD_ICON.path} />
    </svg>
  );
}

function readTimeLabel(value: string | null) {
  if (!value) return null;

  try {
    return new Date(value).toLocaleString(undefined, {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  } catch {
    return value;
  }
}

function buildStatusLine(config: AcceleratorDiscordAgentConfig) {
  const normalizedConfig = normalizeAcceleratorDiscordAgentConfig(config);

  if (normalizedConfig.liveReadiness.liveReady) {
    return "Live in Discord";
  }

  if (normalizedConfig.enabled && normalizedConfig.guildId && normalizedConfig.channelIds.length > 0) {
    return normalizedConfig.linkedDiscordUserId
      ? "Runtime published, final checks pending"
      : "Published, founder link pending";
  }

  if (normalizedConfig.guildId || normalizedConfig.channelIds.length > 0) {
    return "Operator setup in progress";
  }

  return "Not connected yet";
}

function buildPanelStateLabel(args: {
  dirty: boolean;
  publishedConfig: AcceleratorDiscordAgentConfig;
}) {
  if (args.dirty) return "Draft changes";
  const publishedConfig = normalizeAcceleratorDiscordAgentConfig(args.publishedConfig);
  if (publishedConfig.liveReadiness.liveReady) return "Live";
  if (publishedConfig.enabled) return "Published";
  return "Not connected";
}

function StatusChip({
  label,
  tone = "neutral",
}: {
  label: string;
  tone?: "neutral" | "live" | "warning";
}) {
  const toneClasses = tone === "live"
    ? "border-[#D6E5FF] bg-[#F4F8FF] text-[#244F95]"
    : tone === "warning"
      ? "border-[#F2E0B6] bg-[#FFF8E8] text-[#8C6607]"
      : "border-[#E2E8F0] bg-[#FBFCFE] text-[#69758A]";

  return (
    <span className={`inline-flex min-h-[36px] items-center rounded-[14px] border px-3.5 text-[12px] font-semibold ${toneClasses}`}>
      {label}
    </span>
  );
}

function MetricCard({
  label,
  value,
  detail,
}: {
  label: string;
  value: string;
  detail?: string | null;
}) {
  return (
    <div className="rounded-[18px] border border-[#E3EAF4] bg-[#F8FAFF] px-4 py-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.8)]">
      <div className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#738099]">
        {label}
      </div>
      <div className="mt-1.5 text-[15px] font-semibold text-[#172033]">
        {value}
      </div>
      {detail ? (
        <div className="mt-1.5 text-[12px] leading-5 text-[#69758A]">
          {detail}
        </div>
      ) : null}
    </div>
  );
}

export function DiscordAgentDropdownPanel({
  draftConfig,
  publishedConfig,
  dirty,
  linkPending = false,
  statusMessage,
  inspectorSummary,
  onLinkAccount,
  onUnlinkAccount,
  onClose,
}: DiscordAgentDropdownPanelProps) {
  const normalizedDraftConfig = normalizeAcceleratorDiscordAgentConfig(draftConfig);
  const normalizedPublishedConfig = normalizeAcceleratorDiscordAgentConfig(publishedConfig);
  const linkedIdentity = normalizedPublishedConfig.linkedDiscordDisplayName
    ?? normalizedPublishedConfig.linkedDiscordUsername
    ?? normalizedPublishedConfig.linkedDiscordUserId;
  const stateLabel = buildPanelStateLabel({
    dirty,
    publishedConfig: normalizedPublishedConfig,
  });
  const linkedAtLabel = readTimeLabel(normalizedPublishedConfig.linkedDiscordAt);
  const readiness = normalizedPublishedConfig.liveReadiness;
  const statusTone = readiness.liveReady
    ? "live"
    : normalizedPublishedConfig.enabled || normalizedPublishedConfig.guildId || normalizedPublishedConfig.channelIds.length > 0
      ? "warning"
      : "neutral";
  void normalizedDraftConfig;

  return (
    <div className="w-[min(92vw,420px)] overflow-hidden rounded-[24px] border border-[#D7DFEC] bg-white shadow-[0_24px_64px_rgba(10,19,49,0.16)]">
      <div className="flex items-start justify-between gap-3 border-b border-[#E7ECF3] px-5 py-5">
        <div className="min-w-0">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-full bg-[#EEF3FF] text-[#5865F2]">
              <DiscordLogo className="size-5" />
            </span>
            <div>
              <div className="text-[14px] font-semibold text-[#0A1331]">Discord agent</div>
              <div className="mt-1 text-[12px] leading-5 text-[#66748E]">
                {buildStatusLine(normalizedPublishedConfig)}
              </div>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close Discord agent menu"
          className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#D7DFEC] bg-[#F8FAFC] text-[#66748E]"
        >
          <X size={14} />
        </button>
      </div>

      <div className="grid gap-5 px-5 py-5">
        <div className="flex flex-wrap items-center gap-2">
          <StatusChip label={stateLabel} tone={statusTone} />
          <StatusChip
            label={linkedIdentity ? "Founder linked" : "Founder link needed"}
            tone={linkedIdentity ? "live" : "warning"}
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <MetricCard
            label="Dedicated channel"
            value={normalizedPublishedConfig.channelIds[0] ?? "Not set"}
            detail={normalizedPublishedConfig.guildId ? `Guild ${normalizedPublishedConfig.guildId}` : "Operator will choose this in settings."}
          />
          <MetricCard
            label="Founder identity"
            value={linkedIdentity ?? "Not linked"}
            detail={linkedAtLabel ? `Linked ${linkedAtLabel}` : "Link your personal Discord account to reply safely."}
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <MetricCard
            label="Slash commands"
            value={normalizedPublishedConfig.commandRegistration.status === "registered" ? "Registered" : "Pending"}
            detail={normalizedPublishedConfig.commandRegistration.lastError ?? "Guild-scoped commands are registered when operator publish completes."}
          />
          <MetricCard
            label="Request inbox"
            value={`${inspectorSummary?.openRequestCount ?? 0} open`}
            detail={(inspectorSummary?.pendingReviewCount ?? 0) > 0
              ? `${inspectorSummary?.pendingReviewCount ?? 0} need review`
              : "Portal answers and Discord answers stay in sync here."}
          />
        </div>

        <div className="rounded-[18px] border border-[#E3EAF4] bg-[#FBFCFE] px-4 py-4 text-[13px] leading-6 text-[#627086]">
          <div>Founder link ready: {readiness.founderLinkReady ? "yes" : "no"}</div>
          <div>Operator connection ready: {readiness.operatorConnectionReady ? "yes" : "no"}</div>
          <div>Bot credentials ready: {readiness.botCredentialsReady ? "yes" : "no"}</div>
          <div>Commands ready: {readiness.commandRegistrationReady ? "yes" : "no"}</div>
          {statusMessage ? <div aria-live="polite" className="pt-1 text-[#173F8A]">{statusMessage}</div> : null}
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          {linkedIdentity ? (
            <button
              type="button"
              onClick={() => {
                void onUnlinkAccount?.();
              }}
              disabled={linkPending}
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-[16px] border border-[#D7DFEC] bg-white px-4 text-[14px] font-semibold text-[#172033] transition hover:bg-[#F7F9FC] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Unlink className="size-4" />
              Unlink Discord
            </button>
          ) : (
            <button
              type="button"
              onClick={onLinkAccount}
              disabled={linkPending}
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-[16px] bg-[#173F8A] px-4 text-[14px] font-semibold text-white shadow-[0_14px_26px_rgba(23,63,138,0.18)] transition hover:bg-[#15397E] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {linkPending ? <Check className="size-4" /> : <Link2 className="size-4" />}
              {linkPending ? "Redirecting…" : "Link Discord"}
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[48px] items-center justify-center rounded-[16px] border border-[#D7DFEC] bg-white px-4 text-[14px] font-semibold text-[#69758A] transition hover:bg-[#F7F9FC]"
          >
            Close
          </button>
        </div>

        {inspectorSummary?.items?.length ? (
          <div className="rounded-[18px] border border-[#E3EAF4] bg-[#FBFCFE] px-4 py-4">
            <div className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#738099]">
              Recent activity
            </div>
            <div className="mt-3 grid gap-3">
              {inspectorSummary.items.slice(0, 3).map((item) => (
                <div key={item.id} className="rounded-[14px] border border-[#E4EAF3] bg-white px-3 py-3">
                  <div className="text-[13px] font-semibold text-[#172033]">{item.title}</div>
                  <div className="mt-1 text-[12px] leading-5 text-[#66748E]">{item.description}</div>
                </div>
              ))}
            </div>
          </div>
        ) : null}

        <div className="text-[12px] leading-5 text-[#7C8798]">
          Operator setup still lives in admin settings. This menu only links your personal Discord identity and shows the live founder-facing status.
        </div>
      </div>
    </div>
  );
}

export function DiscordAgentDropdown({
  compact = false,
  triggerLabel = "Discord",
  triggerClassName,
}: DiscordAgentDropdownProps) {
  const founderEditing = useFounderPortalEditing();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const draftDiscordConfig = normalizeAcceleratorDiscordAgentConfig(founderEditing.draftDiscordAgentConfig);
  const publishedDiscordConfig = normalizeAcceleratorDiscordAgentConfig(founderEditing.publishedDiscordAgentConfig);
  const inspectorSummary = useMemo(() => buildFounderDiscordAgentInspectorSummary({
    draftConfig: draftDiscordConfig,
    publishedConfig: publishedDiscordConfig,
    dirty: founderEditing.discordAgentConfigDirty,
    persistenceScope: founderEditing.discordAgentPersistenceScope,
    requestInbox: founderEditing.requestInbox ?? [],
    pendingProposal: founderEditing.pendingProposal ?? null,
    changeTimeline: founderEditing.changeTimeline ?? [],
  }), [
    founderEditing.changeTimeline,
    founderEditing.discordAgentConfigDirty,
    founderEditing.discordAgentPersistenceScope,
    founderEditing.pendingProposal,
    founderEditing.requestInbox,
    draftDiscordConfig,
    publishedDiscordConfig,
  ]);

  useEffect(() => {
    if (!open) return;

    function handlePointerDown(event: MouseEvent) {
      if (!containerRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, [open]);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-expanded={open}
        aria-haspopup="dialog"
        className={triggerClassName ?? "inline-flex min-h-[40px] items-center gap-2 rounded-[16px] bg-[#F4F4F1] px-3.5 py-2 text-[14px] font-medium text-[#191919]"}
      >
        <DiscordLogo className={compact ? "size-[14px]" : "size-[15px]"} />
        <span>{triggerLabel}</span>
        <ChevronDown size={14} className={open ? "rotate-180 transition-transform" : "transition-transform"} />
      </button>

      {open ? (
        <div className="absolute left-0 top-[calc(100%+12px)] z-[70] sm:left-auto sm:right-0">
          {founderEditing.canEdit ? (
            <DiscordAgentDropdownPanel
              draftConfig={draftDiscordConfig}
              publishedConfig={publishedDiscordConfig}
              dirty={founderEditing.discordAgentConfigDirty}
              savePending={founderEditing.discordAgentSavePending}
              publishPending={founderEditing.discordAgentPublishPending}
              linkPending={founderEditing.discordLinkPending}
              persistenceScope={founderEditing.discordAgentPersistenceScope}
              lastSavedAt={founderEditing.discordAgentLastSavedAt}
              lastPublishedAt={founderEditing.discordAgentLastPublishedAt}
              statusMessage={founderEditing.statusMessage}
              inspectorSummary={inspectorSummary}
              onLinkAccount={founderEditing.linkDiscordAccount}
              onUnlinkAccount={() => founderEditing.unlinkDiscordAccount()}
              onClose={() => setOpen(false)}
            />
          ) : (
            <div className="w-[min(92vw,380px)] overflow-hidden rounded-[24px] border border-[#D7DFEC] bg-white shadow-[0_24px_64px_rgba(10,19,49,0.16)]">
              <div className="flex items-start justify-between gap-3 border-b border-[#E7ECF3] px-4 py-4">
                <div className="min-w-0">
                  <div className="flex items-center gap-3">
                    <span className="grid h-10 w-10 place-items-center rounded-full bg-[#EEF3FF] text-[#5865F2]">
                      <DiscordLogo className="size-5" />
                    </span>
                    <div>
                      <div className="text-[13px] font-semibold text-[#0A1331]">Discord integration</div>
                      <div className="mt-1 text-[12px] leading-5 text-[#66748E]">
                        {buildStatusLine(publishedDiscordConfig)}
                      </div>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close Discord agent menu"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#D7DFEC] bg-[#F8FAFC] text-[#66748E]"
                >
                  <X size={14} />
                </button>
              </div>

              <DiscordAgentInspectorPanel />
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}
