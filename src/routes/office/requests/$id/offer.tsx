import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import { useState } from "react";
import { OfficeGate } from "@/components/safqa/office";
import { typeIcon } from "@/components/safqa/cards";
import { Body, Btn, Choice, Empty, Footer, MobileFrame, TextArea, TopBar } from "@/components/safqa/ui";
import { price } from "@/lib/format";
import { seo } from "@/lib/seo";
import { useApp } from "@/lib/store";

export const Route = createFileRoute("/office/requests/$id/offer")({ head: () => seo("إنشاء عرض", "اختر عقارًا لتقديمه."), component: () => <OfficeGate><Create /></OfficeGate> });
function Create() {
  const { id } = Route.useParams();
  const app = useApp();
  const nav = useNavigate();
  const r = app.requests.find((x) => x.id === id);
  const props = app.properties.filter((p) => p.available && (!r || (p.type === r.type && p.purpose === r.purpose)));
  const [sel, setSel] = useState(props[0]?.id ?? "");
  const [note, setNote] = useState("");
  return (
    <MobileFrame>
      <TopBar title="تقديم عرض" />
      <Body>
        <p className="text-center text-sm text-muted-foreground">اربط العرض بعقار من عقارات مكتبك وقدّم تفاصيله</p>
        <h3 className="font-semibold">ربط العرض بعقار</h3>
        {props.length ? <div role="radiogroup" className="space-y-2">{props.map((p) => <Choice key={p.id} active={sel === p.id} onClick={() => setSel(p.id)} icon={typeIcon(p.type)} title={p.title} desc={`${price(p.price, p.period)} • ${p.area}م² • ${p.rooms} غرف`} />)}</div>
          : <Empty title="لا يوجد عقار متاح مطابق" desc="أضف عقارًا مطابقًا لنوع الطلب وغرضه" />}
        <Link to="/office/properties/new" search={{ edit: undefined, back: `/office/requests/${id}/offer` }} className="flex h-12 items-center justify-center gap-2 rounded-[14px] border border-dashed font-semibold text-primary"><Plus className="size-5" />إضافة عقار جديد</Link>
        <TextArea label="رسالة للعميل (اختياري)" value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} />
      </Body>
      <Footer><Btn disabled={!sel} onClick={() => nav({ to: "/office/offers/review", search: { request: id, property: sel, note } })}>مراجعة العرض</Btn></Footer>
    </MobileFrame>
  );
}
