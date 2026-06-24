"use client";

/* eslint-disable react-hooks/exhaustive-deps */

import { Fragment, type ReactNode, useCallback, useEffect, useRef, useState } from "react";
import type { Swiper as SwiperType } from "swiper";
import { Swiper, SwiperSlide } from "swiper/react";
import "swiper/css";
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { ArrowLeft } from "lucide-react";
import { useStackNavigation } from "@/hooks/use-stack-navigation";

export interface StackView<TId extends string, TItem> { id: TId; title?: string; searchPlaceholder?: string; items: TItem[] }

export interface StackDropdownProps<TId extends string, TItem> {
  views: Record<TId, StackView<TId, TItem>>;
  initial: TId;
  trigger?: ReactNode;
  width?: string;
  maxHeight?: string;
  slideSpeed?: number;
  className?: string;
  getNextId?: (item: TItem) => TId | undefined;
  getItemKey?: (item: TItem) => string | number;
  renderItem: (item: TItem, ctx: { push: (id: TId) => void; pop: () => void; reset: (id: TId) => void; close: () => void; select: () => void; isActive: boolean }) => ReactNode;
  onItemSelect?: (item: TItem) => void;
}

export function StackDropdown<TId extends string, TItem>({ views, initial, trigger, width = "w-72", maxHeight = "max-h-64", slideSpeed = 220, className, getNextId, getItemKey, renderItem, onItemSelect }: StackDropdownProps<TId, TItem>) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [pendingPop, setPendingPop] = useState(false);
  const [isSliding, setIsSliding] = useState(false);
  const swiperRef = useRef<SwiperType | null>(null);
  const prevStackLenRef = useRef(1);

  const nav = useStackNavigation<TId>(initial);

  const push = useCallback((id: TId) => {
    if (!swiperRef.current) return;
    setIsSliding(true);
    setSearch("");
    nav.push(id);
  }, [nav]);

  const requestPop = useCallback(() => {
    if (nav.stack.length <= 1 || !swiperRef.current) return;
    setIsSliding(true);
    setSearch("");
    setPendingPop(true);
    swiperRef.current.slidePrev();
  }, [nav.stack.length]);

  useEffect(() => {
    const swiper = swiperRef.current;
    const prevLen = prevStackLenRef.current;
    const nextLen = nav.stack.length;

    if (!swiper) {
      prevStackLenRef.current = nextLen;
      return;
    }

    if (nextLen > prevLen) {
      swiper.slideTo(nextLen - 1);
    }

    prevStackLenRef.current = nextLen;
  }, [nav.stack.length]);

  useEffect(() => {
    swiperRef.current?.updateAutoHeight(300);
  }, [search, nav.stack]);

  useEffect(() => {
    if (!open) {
      swiperRef.current?.destroy(true, true);
      swiperRef.current = null;
      return;
    }
    nav.reset(initial);
    setSearch("");
    setPendingPop(false);
    setIsSliding(false);
    prevStackLenRef.current = 1;
  }, [open]);

  const handleTransitionEnd = useCallback((swiper: SwiperType) => {
    if (pendingPop) {
      nav.pop();
      setPendingPop(false);
    }
    setIsSliding(false);
    prevStackLenRef.current = swiper.activeIndex + 1;
  }, [pendingPop, nav]);

  const handleItemAction = useCallback((item: TItem) => {
    const nextId = getNextId?.(item);
    if (nextId != null) {
      push(nextId);
    } else {
      onItemSelect?.(item);
    }
  }, [getNextId, push, onItemSelect]);

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger asChild>
        {trigger ?? (
          <Button variant="outline" size="sm">
            Open menu
          </Button>
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="start"
        className={cn(width, "p-0", className)}
        onCloseAutoFocus={(e) => e.preventDefault()}
      >
        <div className="bg-popover transition-[height] duration-300 ease-out">
          <Swiper
            className={cn(
              "!h-auto",
              "[&_.swiper-wrapper]:will-change-[transform,filter]",
              "[&_.swiper-wrapper]:transition-[transform,filter]",
              "[&_.swiper-wrapper]:duration-400",
              "[&_.swiper-wrapper]:[transition-timing-function:cubic-bezier(0.32,0.72,0,1)]",
              "[&_.swiper-wrapper]:blur-[0px]",
              isSliding && "[&_.swiper-wrapper]:blur-[2px]"
            )}
            slidesPerView={1}
            allowTouchMove={false}
            autoHeight
            speed={slideSpeed}
            onSwiper={(swiper) => {
              swiperRef.current = swiper;
              prevStackLenRef.current = nav.stack.length;
            }}
            onSlideChangeTransitionStart={() => setIsSliding(true)}
            onSlideChangeTransitionEnd={handleTransitionEnd}
          >
            {nav.stack.map((viewId, index) => {
              const view = views[viewId];
              if (!view) return null;

              const isActive = index === nav.stack.length - 1;
              const hasBack = index > 0;
              const hasSearch = Boolean(view.searchPlaceholder);
              const showHeader = hasBack || hasSearch || Boolean(view.title);

              const visibleItems = isActive && search.trim()
                ? view.items.filter((item) =>
                    String((item as { label?: string }).label ?? "")
                      .toLowerCase()
                      .includes(search.toLowerCase()),
                  )
                : view.items;

              return <SwiperSlide key={`${viewId}-${index}`}>
                <div className="flex flex-col">
                  {showHeader && (
                    <div className="grid grid-cols-[1.25rem_1fr] items-center gap-2 border-b pl-3 pr-2 py-2">
                      {hasBack ? (
                        <button
                          type="button"
                          onClick={requestPop}
                          className="flex size-6 items-center justify-center rounded-md text-muted-foreground hover:bg-accent"
                          aria-label="Back"
                        >
                          <ArrowLeft className="size-4" />
                        </button>
                      ) : (
                        <span className="size-5" aria-hidden="true" />
                      )}
                      {hasSearch ? (
                        <Input
                          placeholder={view.searchPlaceholder ?? "Search"}
                          value={isActive ? search : ""}
                          onChange={(e) => {
                            if (isActive) setSearch(e.target.value);
                          }}
                          onKeyDown={(e) => {
                            if (e.key !== "Escape") e.stopPropagation();
                          }}
                          className="h-8 border-0 bg-transparent pr-0 pl-1 shadow-none focus-visible:ring-0 focus-visible:ring-offset-0"
                        />
                      ) : (
                        <div className="px-1 text-sm font-medium text-zinc-900">
                          {view.title ?? ""}
                        </div>
                      )}
                    </div>
                  )}

                  <div className={cn("overflow-y-auto p-1", maxHeight, !isActive && "pointer-events-none")}>
                    {visibleItems.length === 0 ? (
                      <div className="py-8 text-center text-sm text-muted-foreground">
                        No results
                      </div>
                    ) : (
                      visibleItems.map((item, i) => (
                        <Fragment key={getItemKey?.(item) ?? i}>
                          {renderItem(item, {
                            push,
                            pop: requestPop,
                            reset: nav.reset,
                            close: () => setOpen(false),
                            select: () => handleItemAction(item),
                            isActive,
                          })}
                        </Fragment>
                      ))
                    )}
                  </div>
                </div>
              </SwiperSlide>;
            })}
          </Swiper>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
