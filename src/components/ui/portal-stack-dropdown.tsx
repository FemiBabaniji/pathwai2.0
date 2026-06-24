"use client";

import {
  Fragment,
  type ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { ArrowLeft, ChevronRight } from "lucide-react";
import type { Swiper as SwiperType } from "swiper";
import { Swiper, SwiperSlide } from "swiper/react";
import "swiper/css";
import {
  PortalDropdown,
  PortalDropdownContent,
  PortalDropdownSection,
  PortalDropdownSubtext,
  PortalDropdownTitle,
} from "@/components/portal-system/PortalDropdownPrimitives";
import { useStackNavigation } from "@/hooks/use-stack-navigation";
import { cn } from "@/lib/utils";

type PortalStackContext<TId extends string> = {
  close: () => void;
  isActive: boolean;
  pop: () => void;
  push: (id: TId) => void;
  reset: (id: TId) => void;
};

export type PortalStackDropdownView<TId extends string> = {
  id: TId;
  render: (context: PortalStackContext<TId>) => ReactNode;
  subtext?: ReactNode;
  title: ReactNode;
};

export function PortalStackDropdown<TId extends string>({
  align = "end",
  className,
  collisionPadding = 16,
  initial,
  onOpenChange,
  open,
  side = "bottom",
  sideOffset = 6,
  trigger,
  views,
}: {
  align?: "center" | "end" | "start";
  className?: string;
  collisionPadding?: number;
  initial: TId;
  onOpenChange?: (open: boolean) => void;
  open?: boolean;
  side?: "bottom" | "left" | "right" | "top";
  sideOffset?: number;
  trigger: ReactNode;
  views: Record<TId, PortalStackDropdownView<TId>>;
}) {
  const [internalOpen, setInternalOpen] = useState(false);
  const [pendingPop, setPendingPop] = useState(false);
  const [isSliding, setIsSliding] = useState(false);
  const {
    pop: popView,
    push: pushView,
    reset: resetViews,
    stack,
  } = useStackNavigation(initial);
  const swiperRef = useRef<SwiperType | null>(null);
  const prevStackLenRef = useRef(1);
  const isControlled = typeof open === "boolean";
  const resolvedOpen = isControlled ? open : internalOpen;

  const setResolvedOpen = useCallback((nextOpen: boolean) => {
    if (!isControlled) {
      setInternalOpen(nextOpen);
    }
    onOpenChange?.(nextOpen);
  }, [isControlled, onOpenChange]);

  const push = useCallback((id: TId) => {
    if (!swiperRef.current) return;
    setIsSliding(true);
    pushView(id);
  }, [pushView]);

  const pop = useCallback(() => {
    if (!swiperRef.current || stack.length <= 1) return;
    setIsSliding(true);
    setPendingPop(true);
    swiperRef.current.slidePrev();
  }, [stack.length]);

  useEffect(() => {
    const swiper = swiperRef.current;
    const prevLength = prevStackLenRef.current;
    const nextLength = stack.length;
    if (!swiper) {
      prevStackLenRef.current = nextLength;
      return;
    }
    if (nextLength > prevLength) {
      swiper.slideTo(nextLength - 1);
    }
    prevStackLenRef.current = nextLength;
  }, [stack.length]);

  useEffect(() => {
    if (!resolvedOpen) {
      swiperRef.current?.destroy(true, true);
      swiperRef.current = null;
      return;
    }
    resetViews(initial);
    setPendingPop(false);
    setIsSliding(false);
    prevStackLenRef.current = 1;
  }, [initial, resetViews, resolvedOpen]);

  const handleTransitionEnd = useCallback((swiper: SwiperType) => {
    if (pendingPop) {
      popView();
      setPendingPop(false);
    }
    setIsSliding(false);
    prevStackLenRef.current = swiper.activeIndex + 1;
  }, [pendingPop, popView]);

  return (
    <PortalDropdown open={resolvedOpen} onOpenChange={setResolvedOpen}>
      {trigger}
      <PortalDropdownContent
        align={align}
        className={cn("w-[22rem] max-w-[calc(100vw-2rem)] p-0", className)}
        collisionPadding={collisionPadding}
        onCloseAutoFocus={(event) => event.preventDefault()}
        side={side}
        sideOffset={sideOffset}
      >
        <Swiper
          className={cn(
            "!h-auto",
            "[&_.swiper-wrapper]:transition-[transform,filter]",
            "[&_.swiper-wrapper]:duration-300",
            "[&_.swiper-wrapper]:[transition-timing-function:cubic-bezier(0.32,0.72,0,1)]",
            isSliding && "[&_.swiper-wrapper]:blur-[1.5px]",
          )}
          allowTouchMove={false}
          autoHeight
          onSlideChangeTransitionEnd={handleTransitionEnd}
          onSlideChangeTransitionStart={() => setIsSliding(true)}
          onSwiper={(swiper) => {
            swiperRef.current = swiper;
            prevStackLenRef.current = stack.length;
          }}
          slidesPerView={1}
          speed={220}
        >
          {/* eslint-disable-next-line react-hooks/refs */}
          {stack.map((viewId, index) => {
            const view = views[viewId];
            if (!view) return null;
            const isActive = index === stack.length - 1;
            return (
              <SwiperSlide key={`${viewId}-${index}`}>
                <div className="flex flex-col">
                  <PortalDropdownSection className="gap-0 border-b border-[rgba(27,27,24,0.05)]">
                    <div className="flex items-start gap-3">
                      {index > 0 ? (
                        <button
                          type="button"
                          aria-label="Back"
                          className="mt-[1px] grid h-7 w-7 shrink-0 place-items-center rounded-[8px] text-[#87857C] transition hover:bg-[#F6F5F2] hover:text-[#1B1B18]"
                          onClick={pop}
                        >
                          <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.8} />
                        </button>
                      ) : (
                        <span className="w-0 shrink-0" aria-hidden="true" />
                      )}
                      <div className="min-w-0 flex-1">
                        <PortalDropdownTitle>{view.title}</PortalDropdownTitle>
                        {view.subtext ? (
                          <PortalDropdownSubtext className="mt-1">
                            {view.subtext}
                          </PortalDropdownSubtext>
                        ) : null}
                      </div>
                    </div>
                  </PortalDropdownSection>
                  <PortalDropdownSection className="gap-2 p-[10px]">
                    {view.render({
                      close: () => setResolvedOpen(false),
                      isActive,
                      pop,
                      push,
                      reset: resetViews,
                    })}
                  </PortalDropdownSection>
                </div>
              </SwiperSlide>
            );
          })}
        </Swiper>
      </PortalDropdownContent>
    </PortalDropdown>
  );
}

export function PortalStackOption({
  description,
  disabled = false,
  icon,
  label,
  onClick,
  selected = false,
  trailing,
}: {
  description: ReactNode;
  disabled?: boolean;
  icon?: ReactNode;
  label: ReactNode;
  onClick: () => void;
  selected?: boolean;
  trailing?: ReactNode;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="flex w-full items-start gap-3 rounded-[10px] border px-3 py-3 text-left transition disabled:cursor-not-allowed"
      style={{
        background: selected
          ? "var(--color-ai-highlight-soft,#F2EEFC)"
          : "var(--color-bfn-surface-alt,#F6F5F2)",
        borderColor: selected
          ? "var(--color-ai-highlight-border,rgba(91,63,204,0.18))"
          : "var(--color-bfn-line,rgba(27,27,24,0.08))",
        opacity: disabled ? 0.62 : 1,
      }}
    >
      {icon ? (
        <div
          className="grid h-8 w-8 shrink-0 place-items-center rounded-[8px]"
          style={{ color: "var(--color-bfn-ink-3,#87857C)" }}
        >
          {icon}
        </div>
      ) : null}
      <div className="min-w-0 flex-1">
        <div
          className="text-[13px] font-medium tracking-[-0.008em]"
          style={{ color: "var(--color-bfn-ink,#1B1B18)" }}
        >
          {label}
        </div>
        <div
          className="mt-1 text-[11.5px] leading-[1.45]"
          style={{ color: "var(--color-bfn-ink-3,#87857C)" }}
        >
          {description}
        </div>
      </div>
      {trailing ? (
        <div className="mt-0.5 shrink-0 text-[11px] text-[#87857C]">
          {trailing}
        </div>
      ) : (
        <ChevronRight className="mt-1 h-4 w-4 shrink-0 text-[#B6B3A8]" strokeWidth={1.7} />
      )}
    </button>
  );
}

export function PortalStackOptionList({
  items,
}: {
  items: readonly ReactNode[];
}) {
  return items.map((item, index) => (
    <Fragment key={index}>{item}</Fragment>
  ));
}
