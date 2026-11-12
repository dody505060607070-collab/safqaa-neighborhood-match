import { createFileRoute, Link } from "@tanstack/react-router";
import { Pencil, Plus } from "lucide-react";
import { OfficeGate } from "@/components/safqa/office";
import { typeIcon } from "@/components/safqa/cards";
import { Body, BottomNav, Empty, IconTile, LinkBtn, MobileFrame, PageHead, Pill, Toggle } from "@/components/safqa/ui";
import { price } from "@/lib/format";
import { seo } from "@/lib/seo";
import { setState, useApp } from "@/lib/store";

export const Route = createFileRoute("/office/properties/")({ head: () => seo("عقارات المكتب", "إدارة عقارات مكتبك وتوفرها."), component: () => <OfficeGate needEntitlement={false}><Props /></OfficeGate> });
function Props() {
  const app = useApp();
  return (
    <MobileFrame>
      <PageHead title="عقارات المكتب" sub={`${app.properties.length} عقارات`} />
      <Body>
        <LinkBtn to="/office/properties/new"><Plus className="size-5" />إضافة عقار</LinkBtn>
        {app.properties.length === 0 ? <Empty title="لا توجد عقارات" desc="أضف عقاراتك لتقديمها في العروض" /> : app.properties.map((p) => (
          <div key={p.id} className="rounded-[18px] border bg-card p-4">
            <div className="flex items-center gap-3"><IconTile icon={typeIcon(p.type)} />
              <div className="flex-1"><p className="font-bold">{p.title}</p><p className="text-sm text-muted-foreground">{p.city} • حي {p.district}</p><p className="text-sm font-semibold text-primary">{price(p.price, p.period)}</p></div>
              <Link to="/office/properties/new" search={{ edit: p.id, back: undefined }} aria-label="تعديل" className="grid size-12 place-items-center rounded-full hover:bg-muted"><Pencil className="size-5" /></Link></div>
            <div className="mt-2 flex items-center justify-between border-t pt-1">{p.available ? <Pill tone="success">متاح</Pill> : <Pill>غير متاح</Pill>}
              <div className="w-40"><Toggle checked={p.available} onChange={(v) => setState((s) => ({ properties: s.properties.map((x) => (x.id === p.id ? { ...x, available: v } : x)) }))} label="التوفر" /></div></div>
          </div>
        ))}
      </Body>
      <BottomNav kind="office" />
    </MobileFrame>
  );
}
