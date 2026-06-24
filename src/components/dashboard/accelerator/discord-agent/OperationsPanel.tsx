import { AlertTriangle, Bot, CheckCircle2, MessageSquareWarning, RadioTower, RefreshCcw, ShieldAlert } from "lucide-react";
import type { DiscordAgentOperatorSummary } from "@/lib/accelerator/discord-agent/inspector";

function toneClasses(tone: "neutral" | "success" | "warning" | "critical") {
  switch (tone) {
    case "success":
      return {
        pill: "bg-emerald-100 text-emerald-700",
        icon: "bg-emerald-100 text-emerald-700",
      };
    case "warning":
      return {
        pill: "bg-amber-100 text-amber-700",
        icon: "bg-amber-100 text-amber-700",
      };
    case "critical":
      return {
        pill: "bg-rose-100 text-rose-700",
        icon: "bg-rose-100 text-rose-700",
      };
    default:
      return {
        pill: "bg-slate-100 text-slate-600",
        icon: "bg-slate-100 text-slate-600",
      };
  }
}

export function DiscordAgentOperationsPanel({
  summary,
}: {
  summary: DiscordAgentOperatorSummary | null;
}) {
  if (!summary) {
    return null;
  }

  return (
    <section className="rounded-[24px] border border-[var(--color-chalk)] bg-white p-5 shadow-[0_18px_48px_rgba(31,37,51,0.06)]">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="max-w-[720px]">
          <div className="inline-flex items-center gap-2 rounded-full bg-[var(--color-powder)] px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--color-gravel)]">
            <Bot size={14} />
            Discord operations
          </div>
          <h2 className="mt-4 text-[24px] font-semibold tracking-[-0.04em] text-[var(--color-obsidian)]">
            Inspect the live Discord agent without leaving the campaign surface.
          </h2>
          <p className="mt-2 max-w-[62ch] text-[14px] leading-7 text-[var(--color-gravel)]">
            Recent agent answers, failed deliveries, reply parsing issues, and Discord-origin founder updates all stay in one operational view.
          </p>
        </div>

        <div className="grid min-w-[260px] grid-cols-2 gap-3">
          {[
            { label: "Live portals", value: summary.livePortalCount, icon: RadioTower },
            { label: "Pending review", value: summary.pendingReviewCount, icon: MessageSquareWarning },
            { label: "Delivery failures", value: summary.failedDeliveryCount, icon: AlertTriangle },
            { label: "Needs attention", value: summary.needsAttentionCount + summary.identityAttentionCount + summary.clarificationCount, icon: ShieldAlert },
          ].map((metric) => (
            <div key={metric.label} className="rounded-[18px] border border-[var(--color-chalk)] bg-[var(--color-powder)] px-4 py-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--color-gravel)]">
                  {metric.label}
                </span>
                <metric.icon size={14} className="text-[var(--color-navy)]" />
              </div>
              <div className="mt-2 text-[26px] font-semibold tracking-[-0.04em] text-[var(--color-obsidian)]">
                {metric.value}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[minmax(0,1.15fr)_minmax(320px,0.85fr)]">
        <div className="rounded-[20px] border border-[var(--color-chalk)] bg-[var(--color-eggshell)] p-4">
          <div className="flex items-center gap-2 text-[13px] font-semibold text-[var(--color-obsidian)]">
            <RefreshCcw size={15} className="text-[var(--color-navy)]" />
            Recent bot behavior
          </div>
          <div className="mt-4 space-y-3">
            {summary.recentActivity.length === 0 ? (
              <div className="rounded-[16px] border border-[var(--color-chalk)] bg-white px-4 py-3 text-[13px] leading-7 text-[var(--color-gravel)]">
                No Discord activity has been recorded for this tenant yet.
              </div>
            ) : summary.recentActivity.map((entry) => {
              const tone = toneClasses(entry.tone);
              const Icon = entry.tone === "success"
                ? CheckCircle2
                : entry.tone === "warning"
                  ? AlertTriangle
                  : entry.tone === "critical"
                    ? ShieldAlert
                    : Bot;

              return (
                <div key={entry.id} className="rounded-[16px] border border-[var(--color-chalk)] bg-white px-4 py-3">
                  <div className="flex items-start gap-3">
                    <span className={`mt-0.5 grid h-8 w-8 place-items-center rounded-full ${tone.icon}`}>
                      <Icon size={15} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <div className="text-[13px] font-semibold text-[var(--color-obsidian)]">
                          {entry.title}
                        </div>
                        {entry.startupName ? (
                          <span className={`rounded-full px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] ${tone.pill}`}>
                            {entry.startupName}
                          </span>
                        ) : null}
                      </div>
                      <div className="mt-1 text-[13px] leading-7 text-[var(--color-gravel)]">
                        {entry.summary}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="space-y-5">
          <div className="rounded-[20px] border border-[var(--color-chalk)] bg-[var(--color-eggshell)] p-4">
            <div className="flex items-center gap-2 text-[13px] font-semibold text-[var(--color-obsidian)]">
              <MessageSquareWarning size={15} className="text-[var(--color-navy)]" />
              Pending Discord review
            </div>
            <div className="mt-4 space-y-3">
              {summary.pendingReviews.length === 0 ? (
                <div className="rounded-[16px] border border-[var(--color-chalk)] bg-white px-4 py-3 text-[13px] leading-7 text-[var(--color-gravel)]">
                  No Discord-origin founder updates are waiting for review right now.
                </div>
              ) : summary.pendingReviews.map((review) => (
                <div key={review.proposalId} className="rounded-[16px] border border-[var(--color-chalk)] bg-white px-4 py-3">
                  <div className="text-[13px] font-semibold text-[var(--color-obsidian)]">
                    {review.startupName}
                  </div>
                  <div className="mt-1 text-[12px] uppercase tracking-[0.14em] text-[var(--color-gravel)]">
                    {review.requestPurpose ? review.requestPurpose.replace(/_/g, " ") : "proposal review"}
                  </div>
                  <div className="mt-2 text-[13px] leading-7 text-[var(--color-gravel)]">
                    {review.summary}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-[20px] border border-[var(--color-chalk)] bg-[var(--color-eggshell)] p-4">
            <div className="flex items-center gap-2 text-[13px] font-semibold text-[var(--color-obsidian)]">
              <ShieldAlert size={15} className="text-[var(--color-navy)]" />
              Trust and parsing attention
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <div className="rounded-[16px] border border-[var(--color-chalk)] bg-white px-4 py-4">
                <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--color-gravel)]">
                  Identity blocked
                </div>
                <div className="mt-2 text-[24px] font-semibold tracking-[-0.04em] text-[var(--color-obsidian)]">
                  {summary.identityAttentionCount}
                </div>
              </div>
              <div className="rounded-[16px] border border-[var(--color-chalk)] bg-white px-4 py-4">
                <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--color-gravel)]">
                  Clarification
                </div>
                <div className="mt-2 text-[24px] font-semibold tracking-[-0.04em] text-[var(--color-obsidian)]">
                  {summary.clarificationCount}
                </div>
              </div>
              <div className="rounded-[16px] border border-[var(--color-chalk)] bg-white px-4 py-4">
                <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--color-gravel)]">
                  Not connected
                </div>
                <div className="mt-2 text-[24px] font-semibold tracking-[-0.04em] text-[var(--color-obsidian)]">
                  {summary.notConnectedCount}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
