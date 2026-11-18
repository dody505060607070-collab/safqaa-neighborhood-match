import { useId, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { useT } from "@/lib/prefs";

/**
 * Premium architectural icon set for the request choices: fine gold-ready
 * strokes ("ln") draw in, while warm "lit" surfaces ("fl") glow with a
 * metallic gradient, inside a round medallion.
 */
type Art = "rent" | "buy" | "apartment" | "villa" | "floor" | "land" | "office" | "shop" | "rest_house" | "chalet" | "farm" | "residential" | "commercial" | "brandNew" | "used";
type Layers = { ln: string[]; fl?: string[] };

const ART: Record<Art, Layers> = {
  // A lease calendar: the glowing band is the rental period.
  rent: {
    ln: ["M10 11h28a3 3 0 0 1 3 3v24a3 3 0 0 1-3 3H10a3 3 0 0 1-3-3V14a3 3 0 0 1 3-3Z", "M15 7v8M33 7v8", "M7 19h34", "M13 25h2M20 25h2M27 25h2M34 25h2", "M34 32h2", "M13 37h2M20 37h2"],
    fl: ["M16.5 29.5h12a2.5 2.5 0 0 1 0 5h-12a2.5 2.5 0 0 1 0-5Z", "M11.5 30.5a1.5 1.5 0 1 1 0 3h0a1.5 1.5 0 1 1 0-3Z"],
  },
  // A home crowned with an ownership seal.
  buy: {
    ln: ["M6 25 20 13l14 12", "M10 22v18h20V22", "M17 40v-8h6v8", "M4 40h34", "M33.5 15.5l2.2 2.2 4.3-4.6"],
    fl: ["M36.5 7a7.5 7.5 0 1 1 0 15a7.5 7.5 0 1 1 0-15Z"],
  },
  // A slim residential tower with a few lit windows.
  apartment: {
    ln: ["M13 42V8.5h17V42", "M30 17h7v25", "M7 42h36", "M19.5 42v-5h4v5", "M33 22h1M33 28h1M33 34h1"],
    fl: ["M16.5 12h3v3h-3Z", "M23.5 12h3v3h-3Z", "M16.5 19h3v3h-3Z", "M23.5 26h3v3h-3Z", "M16.5 26h3v3h-3Z"],
  },
  // A modern Najdi-style villa with cantilevered upper volume and a palm.
  villa: {
    ln: ["M5 40V28h22v12", "M12 28v-9h20v9", "M27 31h8v9", "M3 40h43", "M40 40V25", "M40 25c-2.5-2.2-5.5-1.8-7 .6M40 25c2.5-2.2 5.5-1.8 7 .6M40 25c-.6-3-3-4.4-5.5-3.8M40 25c.6-3 3-4.4 5.5-3.8"],
    fl: ["M15 21.5h14v4H15Z", "M8 31h7v6H8Z", "M18 31h6v9h-6Z"],
  },
  // A building where one floor is the glowing one you get.
  floor: {
    ln: ["M10 42V8h28v34", "M10 18h28M10 30h28", "M15 12.5h4M29 12.5h4M15 35.5h4M29 35.5h4", "M5 42h38"],
    fl: ["M11 19h26v10H11Z"],
  },
  // A surveyed plot with a location pin.
  land: {
    ln: ["M4 34 18 27l26 4-14 9Z", "M11 30.5l22 4.5M25 29l-7 9", "M24 25s7-6.4 7-11.5a7 7 0 1 0-14 0C17 18.6 24 25 24 25Z"],
    fl: ["M24 10.8a2.7 2.7 0 1 1 0 5.4a2.7 2.7 0 1 1 0-5.4Z"],
  },
  // A glass office tower with mullions.
  office: {
    ln: ["M11 42V11l16-5v36", "M27 15h10v27", "M5 42h38", "M16 14v28M22 12v30", "M31 20h2M31 26h2M31 32h2"],
    fl: ["M12 17h3v5h-3Z", "M17 16h4v5h-4Z", "M17 28h4v5h-4Z", "M23 22h3v5h-3Z"],
  },
  // A boutique storefront under a scalloped awning.
  shop: {
    ln: ["M7 19l3.5-10h27L41 19", "M10 24v18h28V24", "M15 42V31h8v11", "M27 31h7v6h-7Z", "M5 42h38"],
    fl: ["M7 19h8.5c0 3-1.9 5-4.25 5S7 22 7 19Z", "M15.5 19H24c0 3-1.9 5-4.25 5s-4.25-2-4.25-5Z", "M24 19h8.5c0 3-1.9 5-4.25 5S24 22 24 19Z", "M32.5 19H41c0 3-1.9 5-4.25 5s-4.25-2-4.25-5Z"],
  },
  // A walled rest house (استراحة) with a shaded majlis tent and a palm.
  rest_house: {
    ln: ["M4 42V30h30v12", "M4 30l4-3h22l4 3", "M10 42v-6h5v6", "M20 34h8", "M3 42h42", "M41 42V27", "M41 27c-2.2-2-4.8-1.6-6.2.5M41 27c2.2-2 4.8-1.6 6.2.5M41 27c-.5-2.6-2.6-3.9-4.8-3.3M41 27c.5-2.6 2.6-3.9 4.8-3.3"],
    fl: ["M10 20l9-7 9 7Z", "M20 33h8v4h-8Z"],
  },
  // A chalet with a steep roof beside a pool.
  chalet: {
    ln: ["M5 32 17 14l12 18", "M9 26v10h16V26", "M14.5 36v-5h5v5", "M29 38c2 1.6 4 1.6 6 0s4-1.6 6 0", "M29 42c2 1.6 4 1.6 6 0s4-1.6 6 0", "M3 36h26"],
    fl: ["M14 20.5 17 16l3 4.5Z", "M29 33h15v3H29Z"],
  },
  // A farm: a grove of three date palms, nothing else.
  farm: {
    ln: [
      "M4 42h40",
      "M26 42c.8-10 .5-20 0-29",
      "M26 13c-2.8-2.5-6.2-2.1-8 .7M26 13c2.8-2.5 6.2-2.1 8 .7M26 13c-.7-3.3-3.4-5-6.2-4.2M26 13c.7-3.3 3.4-5 6.2-4.2M26 13c-.2-2.6.6-4.6 1.8-5.6",
      "M12 42c.5-7 .3-13-.5-19",
      "M11.5 23c-2.3-2-5-1.7-6.5.6M11.5 23c2.3-2 5-1.7 6.5.6M11.5 23c-.6-2.7-2.8-4-5-3.4M11.5 23c.6-2.7 2.8-4 5-3.4",
      "M39 42c-.4-6-.2-11 .5-16",
      "M39.5 26c-2.1-1.8-4.6-1.5-5.9.5M39.5 26c2.1-1.8 4.6-1.5 5.9.5M39.5 26c-.5-2.4-2.5-3.6-4.5-3.1M39.5 26c.5-2.4 2.5-3.6 4.5-3.1",
    ],
    fl: ["M24.4 14.6a1.7 1.7 0 1 1 0 3.4a1.7 1.7 0 1 1 0-3.4Z", "M27.6 14.6a1.7 1.7 0 1 1 0 3.4a1.7 1.7 0 1 1 0-3.4Z", "M11.5 24.4a1.4 1.4 0 1 1 0 2.8a1.4 1.4 0 1 1 0-2.8Z", "M39.5 27.3a1.3 1.3 0 1 1 0 2.6a1.3 1.3 0 1 1 0-2.6Z"],
  },
  // A family home with a warm doorway.
  residential: {
    ln: ["M6 25 24 10l18 15", "M11 21v21h26V21", "M33 15V8h4v10.5", "M4 42h40"],
    fl: ["M20 42V31.5a4 4 0 0 1 8 0V42Z", "M15 25h4v4h-4Z", "M29 25h4v4h-4Z"],
  },
  // A business district skyline.
  commercial: {
    ln: ["M7 42V18h11v24", "M18 42V7h13v35", "M31 42V23h10v19", "M3 42h42", "M10.5 23h4M10.5 29h4M10.5 35h4M35 28h2.5M35 34h2.5"],
    fl: ["M21.5 11h6v4h-6Z", "M21.5 19h6v4h-6Z", "M21.5 27h6v4h-6Z"],
  },
  // A fresh home with a sparkle: brand new.
  brandNew: {
    ln: ["M6 27 20 15l14 12", "M10 24v18h20V24", "M17 42v-8h6v8", "M4 42h34"],
    fl: ["M37 4.5c.7 3.8 2.2 5.3 6 6-3.8.7-5.3 2.2-6 6-.7-3.8-2.2-5.3-6-6 3.8-.7 5.3-2.2 6-6Z", "M29 2.5c.3 1.6 1 2.3 2.6 2.6-1.6.3-2.3 1-2.6 2.6-.3-1.6-1-2.3-2.6-2.6 1.6-.3 2.3-1 2.6-2.6Z"],
  },
  // A lived-in home with its years marked by a clock.
  used: {
    ln: ["M4 27 18 15l14 12", "M8 24v18h20V24", "M15 42v-8h6v8", "M2 42h32", "M37 9.5v4.5l3 2"],
    fl: ["M37 6a8 8 0 1 1 0 16a8 8 0 1 1 0-16Z"],
  },
};

export function DrawnIcon({ art, active, className, small }: { art: Art; active?: boolean; className?: string; small?: boolean }) {
  const g = `pi-${useId().replace(/:/g, "")}`;
  const { ln, fl = [] } = ART[art];
  return (
    <span className={cn("premium-icon", small && "premium-icon-sm", active && "premium-icon-active", className)} aria-hidden>
      <svg key={active ? "on" : "off"} viewBox="0 0 48 48" fill="none" strokeLinecap="round" strokeLinejoin="round" className="drawn-icon">
        <defs>
          <linearGradient id={g} gradientUnits="userSpaceOnUse" x1="4" y1="4" x2="44" y2="44">
            <stop offset="0" style={{ stopColor: "var(--gold-light, var(--gold))" }} />
            <stop offset=".55" style={{ stopColor: "var(--gold)" }} />
            <stop offset="1" style={{ stopColor: "var(--primary)" }} />
          </linearGradient>
        </defs>
        {fl.map((d, i) => <path key={`f${i}`} className="fl" d={d} fill={`url(#${g})`} style={{ animationDelay: `${450 + i * 70}ms` }} />)}
        {ln.map((d, i) => <path key={`l${i}`} className="ln" d={d} pathLength={1} stroke={`url(#${g})`} strokeWidth={1.5} style={{ animationDelay: `${i * 80}ms` }} />)}
      </svg>
    </span>
  );
}

/** Tappable card: medallion icon, title and an optional short line. `compact` = small side-by-side pill for one-screen steps. */
export function ChoiceTile({ active, onClick, art, title, desc, radio, compact }: { active: boolean; onClick: () => void; art: Art; title: string; desc?: string; radio?: boolean; compact?: boolean }) {
  const t = useT();
  const aria = radio ? { role: "radio", "aria-checked": active } : { "aria-pressed": active };
  if (compact) return (
    <button type="button" {...aria} onClick={onClick}
      className={cn("premium-tile press flex min-h-14 items-center gap-2 rounded-[22px] border bg-card px-2.5 py-1.5 text-start transition-colors", active ? "premium-tile-active border-gold" : "hover:border-gold/50")}>
      <DrawnIcon art={art} active={active} small />
      <span className="min-w-0 text-sm font-semibold leading-tight">{t(title)}</span>
    </button>
  );
  return (
    <button type="button" {...aria} onClick={onClick}
      className={cn("premium-tile press flex flex-col items-center justify-center gap-1.5 rounded-[22px] border bg-card px-2 py-2.5 text-center transition-colors", active ? "premium-tile-active border-gold" : "hover:border-gold/50")}>
      <DrawnIcon art={art} active={active} />
      <span className="text-sm font-semibold">{t(title)}</span>
      {desc && <span className="-mt-1 text-xs text-muted-foreground">{t(desc)}</span>}
    </button>
  );
}
export type { Art };
export function TileGrid({ children, cols = 2 }: { children: ReactNode; cols?: 2 | 3 }) {
  return <div className={cn("grid gap-2", cols === 3 ? "grid-cols-3" : "grid-cols-2")}>{children}</div>;
}

export const typeArt = (t: string): Art => (["apartment", "villa", "floor", "land", "office", "shop", "rest_house", "chalet", "farm"].includes(t) ? (t as Art) : "apartment");
