"use client";

import { AlertTriangle, Bot, CheckCircle2, Clock3, RadioTower, ShieldAlert } from "lucide-react";
import { buildFounderDiscordAgentInspectorSummary } from "@/lib/accelerator/discord-agent/inspector-client";
import { DISCORD_ICON } from "@/lib/brand-icons";
import { useFounderPortalEditing } from "../FounderPortalEditingContext";

function DiscordLogo({
  className,
}: {
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="currentColor"
      role="img"
      aria-label="Discord"
    >
      <path d={DISCORD_ICON.path} />
    </svg>
  );
}

function toneClasses(tone: "neutral" | "success" | "warning" | "critical") {
  switch (tone) {
    case "success":
      return {
        badge: "bg-emerald-100 text-emerald-700",
        card: "border-emerald-200 bg-emerald-50",
      };
    case "warning":
      return {
        badge: "bg-amber-100 text-amber-700",
        card: "border-amber-200 bg-amber-50",
      };
    case "critical":
      return {
        badge: "bg-rose-100 text-rose-700",
        card: "border-rose-200 bg-rose-50",
      };
    default:
      return {
        badge: "bg-[#eef3fa] text-[#66748e]",
        card: "border-[#e7ecf3] bg-[#f7f9fc]",
      };
  }
}

export function DiscordAgentInspectorPanel() {
  const founderEditing = useFounderPortalEditing();
  const summary = buildFounderDiscordAgentInspectorSummary({
    draftConfig: founderEditing.draftDiscordAgentConfig,
    publishedConfig: founderEditing.publishedDiscordAgentConfig,
    dirty: founderEditing.discordAgentConfigDirty,
    persistenceScope: founderEditing.discordAgentPersistenceScope,
    requestInbox: founderEditing.requestInbox,
    pendingProposal: founderEditing.pendingProposal,
    changeTimeline: founderEditing.changeTimeline,
  });
  const tone = toneClasses(summary.statusTone);

  return (
    <div className="space-y-4 px-4 py-4">
      <div className={`rounded-[22px] border p-4 ${tone.card}`}>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-3">
              <span className="grid h-11 w-11 place-items-center rounded-full bg-white/90 text-[#5865F2]">
                <DiscordLogo className="size-5" />
              </span>
              <div>
                <div className="text-[15px] font-semibold text-[#0A1331]">Discord agent</div>
                <div className={`mt-1 inline-flex rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] ${tone.badge}`}>
                  {summary.statusLabel}
                </div>
              </div>
            </div>
            <p className="mt-3 text-[12px] leading-6 text-[#5d6a80]">
              {summary.description}
            </p>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2">
          <div className="rounded-[18px] border border-white/80 bg-white/80 px-3 py-3">
            <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#66748e]">
              Channels
            </div>
            <div className="mt-1 text-[12px] font-medium text-[#0A1331]">
              {summary.channelCount}
            </div>
          </div>
          <div className="rounded-[18px] border border-white/80 bg-white/80 px-3 py-3">
            <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#66748e]">
              Review
            </div>
            <div className="mt-1 text-[12px] font-medium text-[#0A1331]">
              {summary.pendingReviewCount}
            </div>
          </div>
          <div className="rounded-[18px] border border-white/80 bg-white/80 px-3 py-3">
            <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#66748e]">
              Requests
            </div>
            <div className="mt-1 text-[12px] font-medium text-[#0A1331]">
              {summary.openRequestCount}
            </div>
          </div>
        </div>
      </div>

      {summary.draftNotice ? (
        <div className="rounded-[18px] border border-amber-200 bg-amber-50 px-4 py-3 text-[12px] leading-6 text-amber-800">
          {summary.draftNotice}
        </div>
      ) : null}

      <div className="rounded-[20px] border border-[#e7ecf3] bg-[#f7f9fc] p-4">
        <div className="flex items-center gap-2">
          <RadioTower className="size-4 text-[#002A5C]" />
          <div className="text-[12px] font-semibold text-[#0A1331]">Connection details</div>
        </div>
        <div className="mt-3 grid gap-2 text-[12px] leading-6 text-[#5d6a80]">
          <div>
            Live guild: <span className="font-medium text-[#0A1331]">{summary.guildId ?? "Not published"}</span>
          </div>
          <div>
            Editor persistence: <span className="font-medium text-[#0A1331]">{summary.persistenceLabel}</span>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {(summary.liveCapabilities.length > 0 ? summary.liveCapabilities : ["No live capabilities yet"]).map((label) => (
            <span
              key={label}
              className="rounded-full border border-[#dce3ee] bg-white px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#66748e]"
            >
              {label}
            </span>
          ))}
        </div>
      </div>

      <div className="rounded-[20px] border border-[#e7ecf3] bg-[#f7f9fc] p-4">
        <div className="flex items-center gap-2">
          <Clock3 className="size-4 text-[#002A5C]" />
          <div className="text-[12px] font-semibold text-[#0A1331]">Recent Discord activity</div>
        </div>

        {summary.items.length === 0 ? (
          <div className="mt-3 rounded-[16px] border border-[#dce3ee] bg-white px-4 py-3 text-[12px] leading-6 text-[#66748e]">
            No Discord-origin update requests or review items have landed on this portal yet.
          </div>
        ) : (
          <div className="mt-3 space-y-3">
            {summary.items.map((item) => {
              const itemTone = toneClasses(item.tone);
              const Icon = item.tone === "success"
                ? CheckCircle2
                : item.tone === "warning"
                  ? AlertTriangle
                  : item.tone === "critical"
                    ? ShieldAlert
                    : Bot;

              return (
                <div key={item.id} className="rounded-[16px] border border-[#dce3ee] bg-white px-4 py-3">
                  <div className="flex items-start gap-3">
                    <span className={`mt-0.5 grid h-8 w-8 place-items-center rounded-full ${itemTone.badge}`}>
                      <Icon className="size-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <div className="text-[12px] font-semibold text-[#0A1331]">
                          {item.title}
                        </div>
                        <span className={`rounded-full px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] ${itemTone.badge}`}>
                          {item.statusLabel}
                        </span>
                      </div>
                      <div className="mt-1 text-[12px] leading-6 text-[#66748e]">
                        {item.description}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
