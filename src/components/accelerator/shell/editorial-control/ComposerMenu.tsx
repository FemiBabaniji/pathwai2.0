import { X } from "lucide-react";
import { DeterminateProgressCard } from "@/components/accelerator/loading";
import { cn } from "@/lib/utils";
import {
  FOUNDER_CONTENT_ACTION_BUTTON,
  FOUNDER_CONTENT_CARD,
  FOUNDER_CONTENT_ICON_BUTTON,
  FOUNDER_CONTENT_KICKER,
  MENU_OPTIONS,
} from "./constants";
import { RequestInboxSidebar, type RequestInboxSidebarProps } from "./RequestInboxSidebar";
import type { PortfolioContextSubmissionKind } from "@/lib/accelerator/portfolio";
import { formatUploadSize } from "./utils";

type UploadProgress = {
  fileName: string;
  loaded: number;
  percent: number;
  total: number;
} | null;

type MenuProps = {
  mode: "menu";
  changeTimelineCount: number;
  onClose: () => void;
  onOpenManualComposer: (kind: PortfolioContextSubmissionKind) => void;
  onOpenTimeline: () => void;
  statusMessage: string | null;
  uploadProgress: UploadProgress;
};

type Props = RequestInboxSidebarProps | MenuProps;

export function ComposerMenu(props: Props) {
  if (props.mode === "requests") {
    return <RequestInboxSidebar {...props} />;
  }

  return (
    <div className="p-4">
      <div className="mb-4 flex items-start justify-between gap-4">
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#8A847C]">
            Add content
          </div>
          <div className="mt-2 max-w-[320px] text-[15px] leading-7 text-[#6E6A64]">
            Start with a note, a document, or a quick update. Pathwai will turn it into a draft before anything changes.
          </div>
        </div>
        <button
          type="button"
          onClick={props.onClose}
          className={FOUNDER_CONTENT_ICON_BUTTON}
          aria-label="Close add content menu"
        >
          <X size={16} />
        </button>
      </div>

      <div className="mb-3 rounded-[22px] border border-[#E9E9E4] bg-white px-4 py-4">
        <div className={FOUNDER_CONTENT_KICKER}>Fastest path</div>
        <div className="mt-2 text-[16px] font-semibold tracking-[-0.02em] text-[#111215]">
          Just tell Pathwai what happened.
        </div>
        <div className="mt-1 text-sm leading-6 text-[#6E6A64]">
          Start with text or context. You can sort out the rest after Pathwai understands it.
        </div>
      </div>

      <div className="space-y-2.5">
        {MENU_OPTIONS.map((option) => (
          <button
            key={option.value}
            type="button"
            onClick={() => props.onOpenManualComposer(option.value)}
            className="flex w-full items-center gap-3 rounded-[20px] border border-[#E9E9E4] bg-white px-4 py-3.5 text-left transition hover:border-[#D6D7D1] hover:bg-[#FFFDFC] hover:shadow-[0_12px_28px_rgba(17,18,21,0.08)]"
          >
            <span
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#ECEDE8] bg-[#FAFAF8]"
              style={{ color: option.accent }}
            >
              {option.icon}
            </span>
            <span className="min-w-0">
              <span className="block text-[16px] font-semibold tracking-[-0.02em] text-[#111215]">
                {option.label}
              </span>
              <span className="mt-0.5 block text-sm leading-6 text-[#6E6A64]">
                {option.description}
              </span>
            </span>
            <span className="ml-auto text-[12px] font-semibold text-[#8A847C]">
              Open
            </span>
          </button>
        ))}
      </div>

      {props.changeTimelineCount > 0 ? (
        <div className={cn(FOUNDER_CONTENT_CARD, "mt-3 flex items-center justify-between gap-3 px-4 py-3")}>
          <div className="text-sm leading-6 text-[#6E6A64]">
            Review the recent profile timeline and source-backed changes.
          </div>
          <button
            type="button"
            onClick={props.onOpenTimeline}
            className={FOUNDER_CONTENT_ACTION_BUTTON}
          >
            Recent changes
          </button>
        </div>
      ) : null}

      {props.uploadProgress ? (
        <div className="mt-4">
          <DeterminateProgressCard
            title="Uploading founder document"
            subtitle={props.uploadProgress.fileName}
            percent={props.uploadProgress.percent}
            status={props.uploadProgress.percent >= 100 ? "Upload complete" : "Uploading to the founder portal…"}
            metaLeft={`${formatUploadSize(props.uploadProgress.loaded)} of ${formatUploadSize(props.uploadProgress.total)}`}
            tone={props.uploadProgress.percent >= 100 ? "success" : "magic"}
          />
        </div>
      ) : null}

      {props.statusMessage ? (
        <div className="mt-4 text-sm leading-6 text-[#6E6A64]" aria-live="polite">
          {props.statusMessage}
        </div>
      ) : null}
    </div>
  );
}
