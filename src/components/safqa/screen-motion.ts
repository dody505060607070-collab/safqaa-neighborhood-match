import { useEffect, type RefObject } from "react";

/** Direction of the next screen change: +1 = next tab, -1 = previous tab, 0 = ordinary page. */
let pendingDir: -1 | 0 | 1 = 0;
export const setScreenDir = (d: -1 | 0 | 1) => { pendingDir = d; };
/** Read by the incoming screen so it slides in from the matching side; cleared once it has mounted. */
export const peekScreenDir = () => pendingDir;
export const clearScreenDir = () => { pendingDir = 0; };

const BLOCKED = "input, textarea, select, [contenteditable], [data-no-swipe], .leaflet-container, .overflow-x-auto, [role=dialog], [role=menu]";

/**
 * Finger-following swipe between bottom tabs. Only transform/opacity change per frame
 * (one rAF write), so it stays smooth on low-end phones; vertical scrolling is untouched.
 */
export function useTabSwipe(navRef: RefObject<HTMLElement | null>, index: number, count: number, go: (target: number) => void) {
  useEffect(() => {
    const nav = navRef.current;
    const frame = nav?.parentElement;
    if (!nav || !frame || index < 0 || typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    frame.style.touchAction = "pan-y";
    let sx = 0, sy = 0, st = 0, dx = 0, w = 1, rtl = true, raf = 0;
    let mode: "skip" | "none" | "h" | "v" = "skip";
    let els: HTMLElement[] = [];
    const stepFor = (d: number) => (d > 0 ? 1 : -1) * (rtl ? 1 : -1);
    const paint = () => {
      raf = 0;
      const p = Math.min(Math.abs(dx) / w, 1);
      for (const el of els) { el.style.transform = `translate3d(${dx}px,0,0)`; el.style.opacity = String(1 - p * 0.45); }
      const target = index + stepFor(dx);
      nav.style.setProperty("--pos", String(target >= 0 && target < count ? index + stepFor(dx) * p : index));
    };
    const reset = (animate: boolean) => {
      for (const el of els) {
        el.style.transition = animate ? "transform 420ms cubic-bezier(.22,1,.36,1), opacity 420ms ease" : "";
        el.style.transform = ""; el.style.opacity = "";
      }
      nav.removeAttribute("data-dragging"); nav.style.removeProperty("--pos");
      const done = els; window.setTimeout(() => done.forEach((el) => { el.style.transition = ""; el.style.willChange = ""; }), 440);
    };
    const start = (e: TouchEvent) => {
      const t = e.touches[0];
      if (e.touches.length !== 1 || !t || (e.target as Element | null)?.closest?.(BLOCKED) || nav.contains(e.target as Node)) { mode = "skip"; return; }
      sx = t.clientX; sy = t.clientY; st = performance.now(); dx = 0; mode = "none";
    };
    const move = (e: TouchEvent) => {
      const t = e.touches[0];
      if (!t || mode === "skip" || mode === "v") return;
      const ddx = t.clientX - sx, ddy = t.clientY - sy;
      if (mode === "none") {
        if (Math.abs(ddx) < 12 && Math.abs(ddy) < 12) return;
        mode = Math.abs(ddx) > Math.abs(ddy) * 1.3 ? "h" : "v";
        if (mode === "v") return;
        rtl = getComputedStyle(frame).direction === "rtl";
        w = frame.clientWidth || 1;
        els = Array.from(frame.querySelectorAll<HTMLElement>(":scope > header, :scope > main"));
        for (const el of els) { el.style.transition = "none"; el.style.willChange = "transform, opacity"; }
        nav.setAttribute("data-dragging", "");
      }
      const target = index + stepFor(ddx);
      dx = target >= 0 && target < count ? ddx : ddx * 0.22; // edge resistance
      if (!raf) raf = requestAnimationFrame(paint);
    };
    const end = () => {
      if (mode !== "h") { mode = "skip"; return; }
      mode = "skip";
      if (raf) { cancelAnimationFrame(raf); raf = 0; }
      const step = stepFor(dx), target = index + step;
      const speed = Math.abs(dx) / Math.max(1, performance.now() - st);
      const commit = target >= 0 && target < count && (Math.abs(dx) > w * 0.26 || (speed > 0.45 && Math.abs(dx) > 40));
      if (!commit) { reset(true); return; }
      for (const el of els) {
        el.style.transition = "transform 300ms cubic-bezier(.4,0,.2,1), opacity 300ms ease";
        el.style.transform = `translate3d(${Math.sign(dx) * w * 0.6}px,0,0)`; el.style.opacity = "0";
      }
      nav.style.setProperty("--pos", String(target));
      setScreenDir(step as -1 | 1);
      window.setTimeout(() => go(target), 180);
      // Safety net: if the screen didn't change, bring the content back.
      const moved = els; window.setTimeout(() => { if (moved.some((el) => el.isConnected)) { els = moved; reset(false); } }, 1200);
    };
    frame.addEventListener("touchstart", start, { passive: true });
    frame.addEventListener("touchmove", move, { passive: true });
    frame.addEventListener("touchend", end, { passive: true });
    frame.addEventListener("touchcancel", end, { passive: true });
    return () => {
      frame.removeEventListener("touchstart", start); frame.removeEventListener("touchmove", move);
      frame.removeEventListener("touchend", end); frame.removeEventListener("touchcancel", end);
      if (raf) cancelAnimationFrame(raf);
      frame.style.touchAction = "";
    };
  }, [navRef, index, count, go]);
}
