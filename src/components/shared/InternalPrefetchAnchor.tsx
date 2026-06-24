"use client";

import { useRouter } from "next/navigation";
import type { AnchorHTMLAttributes } from "react";
import { prefetchInternalRouteOnce } from "@/lib/navigation/client-route-prefetch";

type InternalPrefetchAnchorProps = AnchorHTMLAttributes<HTMLAnchorElement> & {
  href: string;
};

export function InternalPrefetchAnchor({
  download,
  href,
  onFocus,
  onMouseEnter,
  onTouchStart,
  target,
  ...anchorProps
}: InternalPrefetchAnchorProps) {
  const router = useRouter();

  function prefetchRoute() {
    prefetchInternalRouteOnce({
      download,
      href,
      router,
      target: target ?? null,
    });
  }

  return (
    <a
      {...anchorProps}
      download={download}
      href={href}
      onFocus={(event) => {
        prefetchRoute();
        onFocus?.(event);
      }}
      onMouseEnter={(event) => {
        prefetchRoute();
        onMouseEnter?.(event);
      }}
      onTouchStart={(event) => {
        prefetchRoute();
        onTouchStart?.(event);
      }}
      target={target}
    />
  );
}
