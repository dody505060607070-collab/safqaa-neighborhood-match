import { cn } from "@/lib/utils";

/**
 * Hand-drawn line illustrations for the request choices. Each stroke uses
 * pathLength=1 so CSS can "draw" it in; selecting a card re-draws it in gold.
 */
type Art = "rent" | "buy" | "apartment" | "villa" | "floor" | "land" | "office" | "shop" | "residential" | "commercial";

const ART: Record<Art, string[]> = {
  // Key turning in a door frame
  rent: ["M14 44V10h22v34", "M10 44h30", "M30 27h0.01", "M20 27a5 5 0 1 0 10 0a5 5 0 1 0 -10 0", "M25 32v8M25 36h4"],
  // House with a price tag
  buy: ["M8 24L22 12l14 12", "M12 21v19h20V21", "M19 40v-9h6v9", "M32 10h8l4 4v8l-8 8-12-12z", "M38 15h0.01"],
  apartment: ["M12 42V8h18v34", "M30 18h8v24", "M8 42h34", "M17 14h3M23 14h3M17 21h3M23 21h3M17 28h3M23 28h3", "M19 42v-6h4v6", "M33 24h2M33 30h2M33 36h2"],
  villa: ["M6 24L20 12l14 12", "M10 21v19h20V21", "M30 26h12v14H30", "M28 22l8-7 8 7", "M17 40v-8h6v8", "M34 31h4", "M12 12V7h4v5"],
  floor: ["M10 42V10h28v32", "M10 20h28M10 30h28", "M15 25h4M23 25h4M31 25h3", "M6 42h36", "M15 15h4M29 35h4"],
  land: ["M6 34l12-6 12 4 12-6", "M6 40l12-6 12 4 12-6", "M24 30V10", "M24 10l10 4-10 4", "M14 30c0-3 2-5 4-5"],
  office: ["M10 42V12l14-4v34", "M24 16h14v26", "M6 42h36", "M14 17h5M14 24h5M14 31h5", "M28 22h6M28 29h6M28 36h6"],
  shop: ["M8 18l3-9h26l3 9", "M8 18c0 3 3 5 5 5s5-2 5-5c0 3 3 5 6 5s6-2 6-5c0 3 3 5 5 5s5-2 5-5", "M10 23v19h28V23", "M15 42v-12h8v12", "M27 30h7v6h-7z"],
  residential: ["M8 24L24 10l16 14", "M12 20v22h24V20", "M20 42v-9h8v9", "M24 22a3 3 0 1 0 0.01 0", "M33 14V8h4v9"],
  commercial: ["M8 42V16h12v26", "M20 42V8h14v34", "M34 42V22h8v20", "M4 42h40", "M12 21h4M12 28h4M12 35h4M24 14h6M24 21h6M24 28h6M24 35h6M37 28h2M37 34h2"],
};

export function DrawnIcon({ art, active, className }: { art: Art; active?: boolean; className?: string }) {
  return (
    <svg key={active ? "on" : "off"} viewBox="0 0 48 48" aria-hidden fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round"
      className={cn("drawn-icon size-11 shrink-0", active ? "text-gold drawn-icon-active" : "text-foreground/80", className)}>
      {ART[art].map((d, i) => <path key={i} d={d} pathLength={1} style={{ animationDelay: `${i * 90}ms` }} />)}
    </svg>
  );
}

export const typeArt = (t: string): Art => (["apartment", "villa", "floor", "land", "office", "shop"].includes(t) ? (t as Art) : "apartment");
