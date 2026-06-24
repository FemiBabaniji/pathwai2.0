"use client";

import { useCallback, useLayoutEffect, useRef, useState } from "react";

type Bounds = {
  width: number;
  height: number;
};

export function useMeasure<T extends HTMLElement>() {
  const nodeRef = useRef<T | null>(null);
  const [bounds, setBounds] = useState<Bounds>({ width: 0, height: 0 });

  const ref = useCallback((node: T | null) => {
    nodeRef.current = node;
  }, []);

  useLayoutEffect(() => {
    const node = nodeRef.current;
    if (!node) return;

    const update = () => {
      const next = {
        width: node.offsetWidth,
        height: node.offsetHeight,
      };
      setBounds((current) =>
        current.width === next.width && current.height === next.height ? current : next,
      );
    };

    update();

    const observer = new ResizeObserver(() => update());
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return [ref, bounds] as const;
}
