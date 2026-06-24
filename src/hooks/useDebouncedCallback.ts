"use client";

import { useCallback, useEffect, useRef } from "react";

/**
 * Returns a debounced version of `callback` that fires after `delayMs` of inactivity.
 * The returned function is stable across renders; callback is read from a ref so
 * the latest closure values are used without re-creating timers.
 *
 * Pending timers are cleared on unmount and on dependency-driven flushes.
 */
export function useDebouncedCallback<TArgs extends unknown[]>(
  callback: (...args: TArgs) => void,
  delayMs: number,
): {
  call: (...args: TArgs) => void;
  cancel: () => void;
  flush: () => void;
} {
  const callbackRef = useRef(callback);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastArgsRef = useRef<TArgs | null>(null);

  useEffect(() => {
    callbackRef.current = callback;
  }, [callback]);

  const cancel = useCallback(() => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    lastArgsRef.current = null;
  }, []);

  const flush = useCallback(() => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (lastArgsRef.current) {
      const args = lastArgsRef.current;
      lastArgsRef.current = null;
      callbackRef.current(...args);
    }
  }, []);

  const call = useCallback(
    (...args: TArgs) => {
      lastArgsRef.current = args;
      if (timerRef.current !== null) {
        clearTimeout(timerRef.current);
      }
      timerRef.current = setTimeout(() => {
        timerRef.current = null;
        const finalArgs = lastArgsRef.current;
        lastArgsRef.current = null;
        if (finalArgs) {
          callbackRef.current(...finalArgs);
        }
      }, delayMs);
    },
    [delayMs],
  );

  useEffect(() => () => cancel(), [cancel]);

  return { call, cancel, flush };
}
