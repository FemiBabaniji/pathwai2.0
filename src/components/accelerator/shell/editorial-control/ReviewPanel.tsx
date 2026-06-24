import { ArrowLeft, X } from "lucide-react";
import { FounderProposalReviewCard } from "../FounderProposalReviewCard";
import { FOUNDER_CONTENT_ICON_BUTTON, FOUNDER_CONTENT_KICKER } from "./constants";

type Props = {
  canUseComposer: boolean;
  hasRequestInbox: boolean;
  onBack: () => void;
  onClose: () => void;
};

export function ReviewPanel(props: Props) {
  return (
    <div className="flex h-[min(78vh,760px)] flex-col bg-[#FBFBFA]">
      <div className="border-b border-[rgba(27,27,24,0.08)] px-5 py-4">
        <div className="flex items-start justify-between gap-4">
          <div className="flex min-w-0 items-start gap-2">
            {props.canUseComposer ? (
              <button
                type="button"
                onClick={props.onBack}
                className={FOUNDER_CONTENT_ICON_BUTTON}
                aria-label={props.hasRequestInbox ? "Back to founder inbox" : "Back to add content"}
              >
                <ArrowLeft size={13} />
              </button>
            ) : null}
            <div className="min-w-0">
              <div className={FOUNDER_CONTENT_KICKER}>
                Review
              </div>
              <div className="mt-1 text-[18px] font-medium tracking-[-0.014em] text-[#1B1B18]">
                Review changes
              </div>
              <div className="mt-1 max-w-[320px] text-[13px] leading-6 text-[#87857C]">
                Confirm, edit, or dismiss the structured profile update before it goes live.
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={props.onClose}
            className={FOUNDER_CONTENT_ICON_BUTTON}
            aria-label="Close proposal review"
          >
            <X size={13} />
          </button>
        </div>
      </div>

      <div className="scrollbar-subtle flex-1 overflow-y-auto px-5 py-4">
        <FounderProposalReviewCard />
      </div>
    </div>
  );
}
