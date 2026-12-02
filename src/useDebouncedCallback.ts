import { useCallback, useEffect, useRef } from "react";

export function useDebouncedCallback<T extends (...args: any[]) => void>(
  fn: T,
  delay: number,
  onImmediate?: T,
) {
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fnRef = useRef(fn);
  const immediateRef = useRef(onImmediate);

  fnRef.current = fn;
  immediateRef.current = onImmediate;

  const debounced = useCallback(
    (...args: Parameters<T>) => {
      if (timerRef.current === null && immediateRef.current) {
        immediateRef.current(...args);
      }

      if (timerRef.current !== null) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => {
        fnRef.current(...args);
        timerRef.current = null;
      }, delay);
    },
    [delay],
  );

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) clearTimeout(timerRef.current);
    };
  }, []);

  return debounced;
}
