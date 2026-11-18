import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { BadgeCheck, Bath, BedDouble, ChevronLeft, Flag, Heart, MapPin, MessageCircle, Ruler, X, Check } from "lucide-react";
import { useState } from "react";
import { RequireAuth } from "@/components/safqa/guards";
import { Body, Card, DemoTag, Empty, Footer, Initials, LinkBtn, MobileFrame, Section, TopBar } from "@/components/safqa/ui";
import apt from "@/assets/apartment.webp";
import villa from "@/assets/villa.webp";
import { officeById } from "@/lib/data";
import { price } from "@/lib/format";
import { seo } from "@/lib/seo";
import { setState, useApp } from "@/lib/store";
import { ensureThread } from "@/lib/threads";

export const Route = createFileRoute("/offers/$id/")({ head: () => seo("تفاصيل العرض", "تفاصيل العرض المقدم من المكتب."), component: () => <RequireAuth><OfferDetail /></RequireAuth> });
function OfferDetail() {
  const { id } = Route.useParams();
  const app = useApp();
  const nav = useNavigate();
  const [gallery, setGallery] = useState(false);
  const [idx, setIdx] = useState(0);
  const o = app.offers.find((x) => x.id === id);
  if (!o) return <MobileFrame><TopBar /><Body><Empty title="العرض غير متاح" desc="ربما سحبه المكتب" action={<LinkBtn to="/requests">طلباتي</LinkBtn>} /></Body></MobileFrame>;
  const off = officeById(o.officeId)!;
  const fav = app.favorites.includes(o.id);
  const imgs = [apt, villa, apt];
  return (
    <MobileFrame>
      <TopBar actions={<>
        <Link to="/offers/$id/report" params={{ id }} aria-label="الإبلاغ عن العرض" className="grid size-12 place-items-center rounded-full hover:bg-muted"><Flag className="size-5" /></Link>
        <button aria-label={fav ? "إزالة من المفضلة" : "إضافة للمفضلة"} aria-pressed={fav} onClick={() => setState((s) => ({ favorites: fav ? s.favorites.filter((x) => x !== id) : [...s.favorites, id] }))} className="grid size-12 place-items-center rounded-full hover:bg-muted"><Heart className={`size-5 ${fav ? "fill-gold text-gold" : ""}`} /></button></>} />
      <button onClick={() => setGallery(true)} className="relative mx-6 block overflow-hidden rounded-[26px]" aria-label="عرض الصور بملء الشاشة">
        <img src={imgs[idx]} alt={o.title} width={1024} height={768} className="h-56 w-full object-cover" />
        <span className="absolute bottom-3 start-3 rounded-full bg-ink/60 px-2 py-0.5 text-xs text-ink-foreground"><span className="ltr">{idx + 1} / {imgs.length}</span></span>
      </button>
      <p className="mt-1 px-6 text-[11px] text-muted-foreground">الصور توضيحية وليست توثيقًا لهذا العقار.</p>
      <Body className="pt-3">
        <div className="flex items-start justify-between"><div><h1 className="text-2xl font-bold">{o.title}</h1><p className="text-xl font-bold text-primary">{price(o.price, o.period)}</p></div>{o.demo && <DemoTag />}</div>
        <div className="grid grid-cols-3 divide-x divide-x-reverse rounded-[26px] border bg-card py-3 text-center text-sm">
          <div><BedDouble className="mx-auto mb-1 size-5" />{o.rooms} غرف</div><div><Bath className="mx-auto mb-1 size-5" />{o.baths} دورات مياه</div><div><Ruler className="mx-auto mb-1 size-5" />{o.area}م²</div>
        </div>
        <Section title="أبرز المزايا"><div className="flex flex-wrap gap-2">
          {o.features.map((f) => <span key={f} className="inline-flex items-center gap-1 rounded-full bg-success-soft px-3 py-1.5 text-sm text-success"><Check className="size-4" />{f}</span>)}
          {o.missing.map((f) => <span key={f} className="inline-flex items-center gap-1 rounded-full bg-destructive-soft px-3 py-1.5 text-sm text-destructive"><X className="size-4" />بدون {f}</span>)}
        </div></Section>
        <Link to="/offices/$id" params={{ id: off.id }} className="flex items-center gap-3 rounded-[26px] border bg-card p-4"><Initials name={off.name} />
          <div className="flex-1"><div className="flex items-center gap-1 font-bold">{off.name}{off.verified && <BadgeCheck className="size-4 text-gold" aria-label="معتمد" />}</div><div className="text-sm text-muted-foreground">مكتب معتمد في منطقة {off.city}</div></div><ChevronLeft className="size-5" /></Link>
        <Section title="الموقع التقريبي"><Card className="flex items-center gap-2 bg-muted"><MapPin className="size-5 text-gold" />حي {o.district}، {off.city}<span className="ms-auto text-xs text-muted-foreground">يُحدد الموقع الدقيق مع المكتب</span></Card></Section>
      </Body>
      <Footer><button onClick={() => nav({ to: "/messages/$id", params: { id: ensureThread(o.officeId, o.requestId) } })} className="inline-flex h-[52px] w-full items-center justify-center gap-2 rounded-[22px] bg-primary font-semibold text-primary-foreground"><MessageCircle className="size-5" />تواصل مع المكتب</button></Footer>
      {gallery && <div role="dialog" aria-label="معرض الصور" className="fixed inset-0 z-50 flex flex-col bg-ink">
        <button aria-label="إغلاق" onClick={() => setGallery(false)} className="m-3 grid size-12 place-items-center self-end rounded-full text-ink-foreground"><X /></button>
        <div className="flex flex-1 snap-x snap-mandatory overflow-x-auto" onScroll={(e) => setIdx(Math.round(Math.abs(e.currentTarget.scrollLeft) / e.currentTarget.clientWidth))}>
          {imgs.map((s, i) => <img key={i} src={s} alt="" loading="lazy" decoding="async" width={1024} height={768} className="w-full shrink-0 snap-center object-contain" />)}</div>
        <p className="p-4 text-center text-ink-foreground"><span className="ltr">{idx + 1} / {imgs.length}</span></p></div>}
    </MobileFrame>
  );
}
