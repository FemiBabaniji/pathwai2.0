"use client";

import {
  SettingsBadge,
  SettingsLedgerHeader,
  SettingsLedgerRow,
  SettingsUtilityButton,
} from "@/components/dashboard/accelerator/settings/BfnSettingsUi";
import {
  formatLastSeen,
  readMetadataStartupName,
  type AirtableDrawerArgs,
} from "./airtable-settings-drawer-shared";

export function openAirtableReviewDrawer(args: AirtableDrawerArgs) {
  if (!args.onOpenDrawer) {
    return;
  }

  const pendingReviews = args.intakeReviews.filter((review) => review.status === "pending");
  const resolvedReviews = args.intakeReviews.filter((review) => review.status !== "pending");

  args.onOpenDrawer({
    section: "Airtable intake",
    title: "Publish review queue",
    source: (
      <div className="flex flex-wrap items-center gap-3">
        <span className="text-[12px]">
          <span style={{ color: "var(--color-bfn-ink-3)" }}>Pending</span>{" "}
          <span style={{ color: "var(--color-bfn-ink-2)" }}>{pendingReviews.length}</span>
        </span>
        <span className="text-[12px]">
          <span style={{ color: "var(--color-bfn-ink-3)" }}>Resolved</span>{" "}
          <span style={{ color: "var(--color-bfn-ink-2)" }}>{resolvedReviews.length}</span>
        </span>
      </div>
    ),
    body: (
      <div>
        <SettingsLedgerHeader columns="1fr 1fr 120px 220px">
          <div>Founder</div>
          <div>Venture</div>
          <div>Status</div>
          <div style={{ textAlign: "right" }}>Decision</div>
        </SettingsLedgerHeader>
        {args.intakeReviews.length === 0 ? (
          <div className="px-5 py-6 text-[13px]" style={{ color: "var(--color-bfn-ink-3)" }}>
            No durable intake reviews have been created yet.
          </div>
        ) : args.intakeReviews.map((review) => {
          const founder = args.founderByPortalId.get(review.portalId);
          const busy = args.intakeReviewBusyPortalId === review.portalId;

          return (
            <SettingsLedgerRow key={review.id} columns="1fr 1fr 120px 220px">
              <div className="min-w-0">
                <div>{founder?.founderName ?? "Founder pending"}</div>
                <div className="truncate text-[11.5px]" style={{ color: "var(--color-bfn-ink-3)" }}>
                  {founder?.founderEmail ?? "Email pending"}
                </div>
              </div>
              <div className="min-w-0">
                <div>{founder?.startupName ?? readMetadataStartupName(review.metadata) ?? "Startup"}</div>
                <div className="text-[11.5px]" style={{ color: "var(--color-bfn-ink-3)" }}>
                  {review.updatedAt ? formatLastSeen(review.updatedAt) : "Awaiting review"}
                </div>
              </div>
              <div>
                <SettingsBadge
                  tone={review.status === "approved" ? "success" : review.status === "pending" ? "warning" : "neutral"}
                  value={review.status.replace(/_/g, " ")}
                />
              </div>
              <div className="flex justify-end gap-2">
                {review.status === "pending" ? (
                  <>
                    <SettingsUtilityButton
                      disabled={!args.operatorCanControlReviewDecisions || busy}
                      onClick={() => void args.onUpdateIntakeReview({ portalId: review.portalId, action: "approved" })}
                    >
                      {busy ? "Working..." : "Approve"}
                    </SettingsUtilityButton>
                    <SettingsUtilityButton
                      disabled={!args.operatorCanControlReviewDecisions || busy}
                      onClick={() => void args.onUpdateIntakeReview({ portalId: review.portalId, action: "needs_changes" })}
                    >
                      Needs changes
                    </SettingsUtilityButton>
                    <SettingsUtilityButton
                      disabled={!args.operatorCanControlReviewDecisions || busy}
                      onClick={() => void args.onUpdateIntakeReview({ portalId: review.portalId, action: "rejected" })}
                    >
                      Reject
                    </SettingsUtilityButton>
                  </>
                ) : (
                  <SettingsUtilityButton
                    disabled={!args.operatorCanControlReviewDecisions || busy}
                    onClick={() => void args.onUpdateIntakeReview({ portalId: review.portalId, action: "reopen" })}
                  >
                    {busy ? "Working..." : "Reopen"}
                  </SettingsUtilityButton>
                )}
              </div>
            </SettingsLedgerRow>
          );
        })}
      </div>
    ),
  });
}
