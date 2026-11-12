import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { CheckCircle2 } from "lucide-react";
import { useRef, useState } from "react";
import { OfficeGate } from "@/components/safqa/office";
import { Body, Btn, Card, Empty, Footer, LinkBtn, MobileFrame, Row, TopBar } from "@/components/safqa/ui";
import { price } from "@/lib/format";
import { seo } from "@/lib/seo";
import { getState, setState, useApp } from "@/lib/store";

export const Route = createFileRoute("/office/offers/review")({
  validateSearch: (s: Record<string, unknown>) => ({ request: String(s["request"] ?? ""), property: String(s["property"] ?? ""), note: String(s["note"] ?? "") }),
  head: () => seo("مراجعة العرض", "راجع العرض قبل إرساله."), component: () => <OfficeGate><Review /></OfficeGate>,
});
function Review() {
  const { request, property, note } = Route.useSearch();
  const app = useApp();
  const nav = useNavigate();
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(false);
  const once = useRef(false);
  const r = app.requests.find((x) => x.id === request);
  const p = app.properties.find((x) => x.id === property);
  if (done) return <MobileFrame><Body className="flex flex-col items-center justify-center pt-24 text-center"><CheckCircle2 className="size-20 text-success" strokeWidth={1.3} /><h1 className="text-2xl font-bold">تم إرسال العرض</h1><p className="text-muted-foreground">سيُشعر العميل بعرضك، وتصلك رسالة عند تواصله.</p></Body><Footer><LinkBtn to="/office/offers">عروضي</LinkBtn><LinkBtn to="/office/requests" variant="ghost">الطلبات المتاحة</LinkBtn></Footer></MobileFrame>;
  if (!r || !p) return <MobileFrame><TopBar /><Body><Empty title="بيانات العرض غير مكتملة" action={<LinkBtn to="/office/requests">الطلبات</LinkBtn>} /></Body></MobileFrame>;
  const closed = r.status !== "active";
  const send = () => {
    if (once.current || closed || getState().office.entitlement === "expired") return;
    once.current = true; setLoading(true);
    setTimeout(() => {
      setState((s) => ({ offers: [...s.offers, { id: `of-${Date.now()}`, requestId: r.id, officeId: "me", title: p.title, price: p.price, period: p.period, area: p.area, rooms: p.rooms, baths: p.baths, district: p.district, features: p.features, missing: r.features.filter((f) => !p.features.includes(f)), payment: p.period === "yearly" ? "دفعة سنوية" : "حسب الاتفاق", status: "sent" }] }));
      setDone(true);
    }, 600);
  };
  return (
    <MobileFrame>
      <TopBar title="مراجعة العرض" />
      <Body>
        <Card><h3 className="mb-1 font-bold">الطلب <span className="ltr">{r.id}</span></h3><Row label="الميزانية" value={price(r.min) + " – " + price(r.max, r.period)} /></Card>
        <Card><h3 className="mb-1 font-bold">{p.title}</h3><Row label="السعر" value={price(p.price, p.period)} /><Row label="المساحة" value={`${p.area}م²`} /><Row label="الغرف" value={`${p.rooms} غرف • ${p.baths} دورات مياه`} /><Row label="الحي" value={p.district} /><Row label="المرافق" value={p.features.join("، ") || "—"} /></Card>
        {note && <Card><p className="text-sm">{note}</p></Card>}
        {p.price > r.max && <p className="rounded-[12px] bg-gold-soft p-3 text-sm">السعر أعلى من ميزانية العميل.</p>}
        {closed && <p className="rounded-[12px] bg-destructive-soft p-3 text-sm text-destructive">الطلب مغلق ولا يستقبل عروضًا.</p>}
      </Body>
      <Footer><Btn loading={loading} disabled={closed} onClick={send}>تأكيد الإرسال</Btn><Btn variant="ghost" onClick={() => nav({ to: "/office/requests/$id/offer", params: { id: r.id } })}>تعديل</Btn></Footer>
    </MobileFrame>
  );
}
