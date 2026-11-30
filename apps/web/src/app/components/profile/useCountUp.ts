"use client";

import { useEffect, useState } from "react";

// Counts from 0 to `target`. Without animation support (tests, reduced motion) it returns the target at once.
export function useCountUp(target: number, duration = 800): number {
  const canAnimate =
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const [value, setValue] = useState(canAnimate ? 0 : target);

  useEffect(() => {
    if (!canAnimate) return;
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(Math.round(target * eased));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, duration, canAnimate]);

  return canAnimate ? value : target;
}
