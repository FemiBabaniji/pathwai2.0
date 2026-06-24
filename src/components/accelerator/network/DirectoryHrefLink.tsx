import "client-only";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";

function isInternalHref(href: string) {
  return href.startsWith("/") && !href.startsWith("//");
}

export function DirectoryHrefLink({
  children,
  className,
  download,
  href,
  style,
}: {
  children: ReactNode;
  className?: string;
  download?: string;
  href: string;
  style?: CSSProperties;
}) {
  if (download || !isInternalHref(href)) {
    return (
      <a href={href} download={download} className={className} style={style}>
        {children}
      </a>
    );
  }

  return (
    <Link href={href} className={className} style={style}>
      {children}
    </Link>
  );
}
