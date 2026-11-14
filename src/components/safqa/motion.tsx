import { useEffect, useRef, useState, type ReactNode } from "react";
import { useT } from '@/lib/prefs';

/** Text that appears word by word. */
export function Words({ text, delay = 0, step = 70, className }: { text: string; delay?: number; step?: number; className?: string }) {
  text = useT()(text);
  const lines = text.split("\n");
  let i = 0;
  return (
    <span className={className} aria-label={text.replace(/\n/g, " ")}>
      {lines.map((line, li) => (
        <span key={li} aria-hidden>
          {line.split(" ").map((w, wi) => <span key={wi} className="word" style={{ animationDelay: `${delay + i++ * step}ms` }}>{w}{"\u00A0"}</span>)}
          {li < lines.length - 1 && <br />}
        </span>
      ))}
    </span>
  );
}

/** Types a sentence letter by letter, then cycles through phrases. */
export function Typewriter({ phrases, className }: { phrases: string[]; className?: string }) {
  const [p, setP] = useState(0);
  const [n, setN] = useState(0);
  const [del, setDel] = useState(false);
  useEffect(() => {
    const full = phrases[p] ?? "";
    const t = setTimeout(() => {
      if (!del && n < full.length) setN(n + 1);
      else if (!del) setDel(true);
      else if (n > 0) setN(n - 1);
      else { setDel(false); setP((p + 1) % phrases.length); }
    }, !del && n === full.length ? 1800 : del ? 30 : 65);
    return () => clearTimeout(t);
  }, [n, del, p, phrases]);
  return <span className={`type-caret ${className ?? ""}`} aria-label={phrases[p]}>{(phrases[p] ?? "").slice(0, n)}</span>;
}

/** Adds scroll-reveal to direct children of every <main> inside it (alternating sides). */
export function useScrollReveal(dep?: unknown) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const showAll = () => root.querySelectorAll(".reveal:not(.is-in)").forEach((el) => el.classList.add("is-in"));
    if (typeof IntersectionObserver === "undefined") return;
    document.documentElement.classList.add("js-reveal");
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); } }), { threshold: 0.01 });
    // Safety net: content must never stay hidden if the observer misses an element.
    let timer: ReturnType<typeof setTimeout> | undefined;
    const armFallback = () => { if (timer) clearTimeout(timer); timer = setTimeout(showAll, 1200); };
    const scan = () => {
      root.querySelectorAll<HTMLElement>("main > *:not(.reveal), main > section > *:not(h2):not(.reveal), [data-reveal]:not(.reveal)").forEach((el, i) => {
        if (el.closest("[role=dialog]") || el.tagName === "DIV" && el.classList.contains("sticky")) return;
        el.classList.add("reveal");
        el.dataset["side"] = el.dataset["side"] ?? (i % 3 === 1 ? "start" : i % 3 === 2 ? "end" : "up");
        el.style.transitionDelay = `${Math.min(i, 6) * 60}ms`;
        io.observe(el);
      });
      armFallback();
    };
    scan();
    // Coalesce bursts of DOM changes (typing, live updates) into one scan per frame.
    let frame = 0;
    const queueScan = () => { if (!frame) frame = requestAnimationFrame(() => { frame = 0; scan(); }); };
    const mo = new MutationObserver(queueScan);
    mo.observe(root, { childList: true, subtree: true });
    return () => { io.disconnect(); mo.disconnect(); if (frame) cancelAnimationFrame(frame); if (timer) clearTimeout(timer); showAll(); };
  }, [dep]);
  return ref;
}

export function Marquee({ children }: { children: ReactNode }) {
  return (
    <div className="overflow-hidden [mask-image:linear-gradient(to_left,transparent,black_10%,black_90%,transparent)]" aria-hidden>
      <div className="marquee-track gap-3 hover:[animation-play-state:paused]">{children}{children}</div>
    </div>
  );
}
