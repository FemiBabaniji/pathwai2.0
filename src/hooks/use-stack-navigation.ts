import { useCallback, useState } from "react";

export function useStackNavigation<T>(initial: T) {
  const [stack, setStack] = useState<T[]>([initial]);

  const push = useCallback((value: T) => {
    setStack((prev) => [...prev, value]);
  }, []);

  const pop = useCallback(() => {
    setStack((prev) => (prev.length > 1 ? prev.slice(0, -1) : prev));
  }, []);

  const reset = useCallback((value: T) => {
    setStack([value]);
  }, []);

  return {
    stack,
    current: stack[stack.length - 1],
    push,
    pop,
    reset,
    canGoBack: stack.length > 1,
  };
}
