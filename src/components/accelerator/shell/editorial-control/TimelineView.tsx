import { ArrowLeft, X } from "lucide-react";
import type { FounderChangeTimelineItem } from "./types";
import { FOUNDER_CONTENT_ICON_BUTTON, FOUNDER_CONTENT_KICKER } from "./constants";
import {
  buildTimelineActorLabel,
  buildTimelineEvidencePreview,
  buildTimelineStatusLabel,
  buildTimelineStatusStyles,
  buildTimelineWidgetPreview,
  formatTimelineDate,
  truncateTimelineCopy,
} from "./utils";

type Props = {
  changeTimeline: readonly FounderChangeTimelineItem[];
  expandedTimelineSourceIds: readonly string[];
  hasRequestInbox: boolean;
  onBack: () => void;
  onClose: () => void;
  onToggleExpandedSourceId: (itemId: string) => void;
};

export function TimelineView(props: Props) {
  return (
    <div className="flex h-[min(78vh,760px)] flex-col bg-[#FBFBFA]">
      <div className="border-b border-[rgba(27,27,24,0.08)] px-5 py-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-start gap-2">
            <button
              type="button"
              onClick={props.onBack}
              className={FOUNDER_CONTENT_ICON_BUTTON}
              aria-label={props.hasRequestInbox ? "Back to founder inbox" : "Back to add content"}
            >
              <ArrowLeft size={13} />
            </button>
            <div className="min-w-0">
              <div className={FOUNDER_CONTENT_KICKER}>
                Change timeline
              </div>
              <div className="mt-1 text-[18px] font-medium tracking-[-0.014em] text-[#1B1B18]">
                Recent profile activity
              </div>
              <div className="mt-1 max-w-[320px] text-[13px] leading-6 text-[#87857C]">
                Review founder-visible changes and the source material behind them.
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={props.onClose}
            className={FOUNDER_CONTENT_ICON_BUTTON}
            aria-label="Close change timeline"
          >
            <X size={13} />
          </button>
        </div>
      </div>

      <div className="scrollbar-subtle flex-1 overflow-y-auto px-5 py-4">
        {props.changeTimeline.length > 0 ? (
          <div className="space-y-2.5">
            {props.changeTimeline.map((item) => {
              const statusStyles = buildTimelineStatusStyles(item.status);
              const formattedDate = formatTimelineDate(item.at);
              const evidencePreview = buildTimelineEvidencePreview(item);
              const widgetPreview = buildTimelineWidgetPreview(item.widgetLabels);
              const detailLine = truncateTimelineCopy(item.description, 138);
              const hasEvidence = Boolean(
                item.evidenceLabel
                || item.evidenceTitle
                || item.evidenceExcerpt
                || item.documentClassificationLabel
                || item.fileRef,
              );
              const sourceExpanded = props.expandedTimelineSourceIds.includes(item.id);

              return (
                <div
                  key={item.id}
                  className="rounded-[8px] border border-[rgba(27,27,24,0.08)] bg-white px-4 py-4"
                >
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <div
                      className="inline-flex rounded-full px-2.5 py-1 text-[10.5px] font-medium"
                      style={statusStyles}
                    >
                      {buildTimelineStatusLabel(item.status)}
                    </div>
                    <div className="text-[12px] font-medium text-[#1B1B18]">
                      {buildTimelineActorLabel(item)}
                    </div>
                    {formattedDate ? (
                      <div className="text-[11px] leading-5 text-[#87857C]">
                        {formattedDate}
                      </div>
                    ) : null}
                  </div>

                  <div className="mt-2 text-[14px] font-medium leading-5 text-[#1B1B18]">
                    {item.title}
                  </div>

                  {detailLine ? (
                    <div className="mt-1 text-[12.5px] leading-5 text-[#46443E]">
                      {detailLine}
                    </div>
                  ) : null}

                  {(widgetPreview || hasEvidence) ? (
                    <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px] leading-5 text-[#87857C]">
                      {widgetPreview ? (
                        <span className="rounded-full border border-[rgba(27,27,24,0.08)] bg-[#F6F5F2] px-2.5 py-1 font-medium uppercase tracking-[0.03em]">
                          {widgetPreview}
                        </span>
                      ) : null}

                      {hasEvidence ? (
                        <button
                          type="button"
                          onClick={() => props.onToggleExpandedSourceId(item.id)}
                          className="rounded-full border border-[rgba(27,27,24,0.14)] bg-white px-2.5 py-1 font-medium text-[#1B1B18] transition hover:bg-[#F6F5F2]"
                        >
                          {sourceExpanded ? "Hide source" : "Source"}
                        </button>
                      ) : null}

                      {hasEvidence && item.evidenceLabel ? (
                        <span>{item.evidenceLabel}</span>
                      ) : null}

                      {hasEvidence && item.evidenceTitle ? (
                        <span className="font-medium text-[#1B1B18]">
                          {item.evidenceTitle}
                        </span>
                      ) : null}

                      {hasEvidence && item.documentClassificationLabel ? (
                        <span>{item.documentClassificationLabel}</span>
                      ) : null}

                      {hasEvidence && item.fileRef ? (
                        <a
                          href={item.fileRef}
                          target="_blank"
                          rel="noreferrer"
                          className="font-medium text-[#1B1B18] underline-offset-2 hover:underline"
                        >
                          Open
                        </a>
                      ) : null}
                    </div>
                  ) : null}

                  {hasEvidence && sourceExpanded && evidencePreview ? (
                    <div className="mt-3 rounded-[8px] border border-[rgba(27,27,24,0.08)] bg-[#FBFBFA] px-3 py-2 text-[12px] leading-5 text-[#46443E]">
                      {evidencePreview}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="rounded-[8px] border border-dashed border-[rgba(27,27,24,0.14)] bg-white px-4 py-4 text-[13px] leading-6 text-[#87857C]">
            No founder-visible change history yet. When you submit context, review a proposal, or publish an update, it will show up here.
          </div>
        )}
      </div>
    </div>
  );
}
