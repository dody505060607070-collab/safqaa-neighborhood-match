import { Link } from "@tanstack/react-router";
import { BadgeCheck, Building, Building2, ChevronLeft, Home, LandPlot, MapPin, Store, Tag } from "lucide-react";
import type { Offer, Req } from "@/lib/data";
import { officeById, purposeLabel, typeLabel } from "@/lib/data";
import { price, range } from "@/lib/format";
import type { PropType } from "@/lib/matching";
import { DemoTag, IconTile, Pill } from "./ui";
import apt from "@/assets/apartment.webp";

export const typeIcon = (t: PropType) => ({ apartment: Building2, villa: Home, floor: Building, land: LandPlot, office: Building, shop: Store } as Record<string, typeof Building2>)[t] ?? Building2;
export const statusPill = (s: Req["status"]) =>
  s === "active" ? <Pill tone="success">نشط</Pill> : s === "closed" ? <Pill>مغلق</Pill> : s === "expired" ? <Pill tone="danger">منتهي</Pill> : <Pill tone="gold">مسودة</Pill>;

export function RequestCard({ r, offers, to = "client" }: { r: Req; offers: number; to?: "client" | "office" }) {
  return (
    <Link to={to === "client" ? "/requests/$id" : "/office/requests/$id"} params={{ id: r.id }} className="flex items-center gap-3 rounded-[18px] border bg-card p-4 transition hover:border-gold">
      <IconTile icon={typeIcon(r.type)} />
      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex items-center gap-2 text-xs text-muted-foreground"><span className="ltr">{r.id}</span>{statusPill(r.status)}{r.demo && <DemoTag />}</div>
        <div className="font-bold">{typeLabel(r.type)} {purposeLabel(r.purpose)}</div>
        <div className="flex items-center gap-1 text-sm text-muted-foreground"><MapPin className="size-3.5" />{r.city} • {r.districts.map((d) => "حي " + d).join("، ")}</div>
        <div className="text-sm">{range(r.min, r.max, r.period)}</div>
        {to === "client" && offers > 0 && <Pill tone="gold" icon={Tag}>{offers} عروض</Pill>}
      </div>
      <ChevronLeft className="size-5 text-muted-foreground" />
    </Link>
  );
}
export function OfferRow({ o }: { o: Offer }) {
  const off = officeById(o.officeId);
  return (
    <Link to="/offers/$id" params={{ id: o.id }} className="flex items-center gap-3 rounded-[18px] border bg-card p-3 transition hover:border-gold">
      <img src={apt} alt="" loading="lazy" width={1024} height={768} className="h-16 w-20 rounded-[12px] object-cover" />
      <div className="min-w-0 flex-1">
        <div className="font-bold">{price(o.price, o.period)}</div>
        <div className="flex items-center gap-1 text-sm text-muted-foreground">{off?.verified && <BadgeCheck className="size-4 text-gold" aria-label="معتمد" />}{off?.name}</div>
        <div className="text-xs text-muted-foreground">{o.area}م² • {o.rooms} غرف • {o.baths} دورات مياه</div>
      </div>
      <ChevronLeft className="size-5 text-muted-foreground" />
    </Link>
  );
}
