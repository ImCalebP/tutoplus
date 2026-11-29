"use client";

import { useEffect } from "react";

/**
 * Progressive enhancement: content stays visible without JavaScript or animation
 * support. Only elements entering the viewport are animated, once per page visit.
 */
export default function ScrollEffects() {
  useEffect(() => {
    if (!("IntersectionObserver" in window) || !Element.prototype.animate) return;

    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const elements = Array.from(document.querySelectorAll<HTMLElement>("[data-scroll-reveal]"));
    const seen = new WeakSet<Element>();
    const running = new Map<HTMLElement, Animation>();
    let observer: IntersectionObserver | null = null;

    const stop = () => {
      observer?.disconnect();
      observer = null;
      running.forEach(animation => animation.cancel());
      running.clear();
    };

    const start = () => {
      stop();
      if (preference.matches) return;

      observer = new IntersectionObserver(entries => {
        entries.forEach(entry => {
          const element = entry.target as HTMLElement;
          if (!entry.isIntersecting || element.closest("[inert]") || seen.has(element)) return;
          seen.add(element);
          observer?.unobserve(element);
          // Keyboard users should never have to wait for a focused control.
          if (element.contains(document.activeElement)) return;

          const delay = Math.min(240, Math.max(0, Number(element.dataset.scrollDelay) || 0));
          const compact = element.dataset.scrollReveal === "compact";
          const animation = element.animate(
            [
              { opacity: 0, translate: compact ? "0 16px" : "0 28px" },
              { opacity: 1, translate: "0 0" },
            ],
            { duration: compact ? 600 : 760, delay, easing: "cubic-bezier(.22, 1, .36, 1)", fill: "backwards" },
          );
          running.set(element, animation);
          animation.finished.catch(() => {}).finally(() => {
            if (running.get(element) === animation) running.delete(element);
          });
        });
      }, { threshold: 0.08 });

      elements.forEach(element => {
        if (!seen.has(element)) observer?.observe(element);
      });
    };

    const onFocus = (event: FocusEvent) => {
      if (!(event.target instanceof Element)) return;
      const element = event.target.closest<HTMLElement>("[data-scroll-reveal]");
      if (!element) return;
      seen.add(element);
      observer?.unobserve(element);
      running.get(element)?.cancel();
      running.delete(element);
    };

    start();
    preference.addEventListener("change", start);
    document.addEventListener("focusin", onFocus);
    return () => {
      stop();
      preference.removeEventListener("change", start);
      document.removeEventListener("focusin", onFocus);
    };
  }, []);

  return null;
}
