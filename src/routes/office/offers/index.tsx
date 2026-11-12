import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { OfficeGate } from "@/components/safqa/office";
import { Body, BottomNav, Btn, Empty, LinkBtn, MobileFrame, PageHead, Pill, Segmented, Sheet } from "@/components/safqa/ui";
import { price } from "@/lib/format";
import { seo } from "@/lib/seo";
import { setState, useApp } from "@/lib/store";

export const Route = createFileRoute("/office/offers/")({ head: () => seo("عروضي", "متابعة العروض المرسلة."), component: () => <OfficeGate needEntitlement={false}><Offers /></OfficeGate> });
function Offers() {
  const app = useApp();
  const [tab, setTab] = useState<"sent" | "talk" | "chosen" | "archived">("sent");
  const [w, setW] = useState<string | null>(null);
  const all = app.offers.filter((o) => o.officeId === "me");
  const inTalk = (o: (typeof all)[number]) => app.threads.some((t) => t.requestId === o.requestId && t.officeId === "me" && t.messages.length > 0);
  const f = { sent: (o: (typeof all)[number]) => o.status === "sent" || o.status === "viewed", talk: (o: (typeof all)[number]) => o.status !== "withdrawn" && inTalk(o), chosen: (o: (typeof all)[number]) => o.status === "chosen", archived: (o: (typeof all)[number]) => o.status === "withdrawn" };
  const mine = all.filter(f[tab]);
  return (
    <MobileFrame>
      <PageHead title="عروضي" sub="جميع العروض التي قدّمها مكتبك على الطلبات" />
      <Body>
        <Segmented value={tab} onChange={setTab} options={[{ id: "sent", label: `مرسلة (${all.filter(f.sent).length})` }, { id: "talk", label: `قيد النقاش (${all.filter(f.talk).length})` }, { id: "chosen", label: `مختارة (${all.filter(f.chosen).length})` }, { id: "archived", label: `مؤرشفة (${all.filter(f.archived).length})` }]} />
        {mine.length === 0 ? <Empty title="لا توجد عروض" desc="قدّم عرضًا على أحد الطلبات المتاحة" action={<LinkBtn to="/office/requests">الطلبات المتاحة</LinkBtn>} /> : mine.map((o) => (
          <div key={o.id} className="rounded-[18px] border bg-card p-4">
            <div className="flex items-center justify-between"><Link to="/office/requests/$id" params={{ id: o.requestId }} className="ltr text-sm text-primary">{o.requestId}</Link>
              {o.status === "chosen" ? <Pill tone="success">اختاره العميل</Pill> : o.status === "withdrawn" ? <Pill tone="danger">مسحوب</Pill> : <Pill tone="gold">مرسل</Pill>}</div>
            <p className="mt-1 font-bold">{o.title}</p><p className="text-sm text-primary">{price(o.price, o.period)}</p>
            {o.status !== "withdrawn" && <div className="mt-3 flex gap-2"><LinkBtn to="/office/requests/$id/offer" params={{ id: o.requestId }} variant="outline" className="h-11">تعديل</LinkBtn><Btn variant="ghost" className="h-11 text-destructive" onClick={() => setW(o.id)}>سحب</Btn></div>}
          </div>))}
      </Body>
      <Sheet open={!!w} onClose={() => setW(null)} title="سحب العرض">
        <p className="mb-4 text-sm text-muted-foreground">لن يظهر العرض للعميل بعد سحبه، وتبقى المحادثة السابقة متاحة.</p>
        <Btn variant="danger" onClick={() => { setState((s) => ({ offers: s.offers.map((o) => (o.id === w ? { ...o, status: "withdrawn" } : o)) })); setW(null); toast("تم سحب العرض"); }}>تأكيد السحب</Btn>
      </Sheet>
      <BottomNav kind="office" />
    </MobileFrame>
  );
}
