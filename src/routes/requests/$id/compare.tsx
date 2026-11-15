import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { BadgeCheck, Check, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { RequireAuth } from "@/components/safqa/guards";
import { Body, Btn, Chip, MobileFrame, Sheet, TopBar } from "@/components/safqa/ui";
import apt from "@/assets/apartment.webp";
import { officeById } from "@/lib/data";
import { num, periodLabel } from "@/lib/format";
import { seo } from "@/lib/seo";
import { setState, useApp } from "@/lib/store";

export const Route = createFileRoute("/requests/$id/compare")({ head: () => seo("مقارنة العروض", "قارن بين عرضين أو ثلاثة."), component: () => <RequireAuth><Compare /></RequireAuth> });
function Compare() {
  const { id } = Route.useParams();
  const app = useApp();
  const nav = useNavigate();
  const all = app.offers.filter((o) => o.requestId === id && o.status !== "withdrawn");
  const [sel, setSel] = useState<string[]>(all.slice(0, 2).map((o) => o.id));
  const [choose, setChoose] = useState<string | null>(null);
  const list = all.filter((o) => sel.includes(o.id));
  const rows: [string, (o: (typeof all)[number]) => React.ReactNode][] = [
    ["الحي", (o) => "حي " + o.district], ["المساحة", (o) => `${o.area}م²`], ["الغرف", (o) => `${o.rooms} غرف`], ["دورات المياه", (o) => o.baths],
    ...["مصعد", "موقف", "مطبخ راكب", "مكيفات"].map((f) => [f, (o: (typeof all)[number]) => o.features.includes(f) ? <span className="inline-flex items-center gap-1 text-success"><Check className="size-4" />متوفر</span> : <span className="inline-flex items-center gap-1 text-destructive"><X className="size-4" />غير متوفر</span>] as [string, (o: (typeof all)[number]) => React.ReactNode]),
    ["الدفعات", (o) => o.payment],
  ];
  return (
    <MobileFrame>
      <TopBar title={`مقارنة ${list.length === 3 ? "ثلاثة عروض" : "بين عرضين"}`} backTo={`/requests/${id}`} />
      <Body>
        <div className="flex flex-wrap gap-2">{all.map((o) => <Chip key={o.id} active={sel.includes(o.id)} onClick={() => setSel(sel.includes(o.id) ? (sel.length > 2 ? sel.filter((x) => x !== o.id) : sel) : sel.length < 3 ? [...sel, o.id] : sel)}>{officeById(o.officeId)?.name.replace("مكتب ", "")}</Chip>)}</div>
        <div className="overflow-x-auto rounded-[26px] border bg-card">
          <table className="w-full text-sm">
            <thead><tr><th className="w-20" />{list.map((o) => <th key={o.id} className="p-2 align-top">
              <img src={apt} alt="" loading="lazy" width={1024} height={768} className="mb-2 h-16 w-full rounded-[28px] object-cover" />
              <div className="flex items-center justify-center gap-1 text-xs"><BadgeCheck className="size-3.5 text-gold" />{officeById(o.officeId)?.name}</div>
              <div className="mt-1 rounded-[28px] bg-gold-soft p-2"><div className="text-lg font-bold">{num(o.price)}</div><div className="text-xs">ريال {periodLabel(o.period)}</div></div></th>)}</tr></thead>
            <tbody>{rows.map(([l, f]) => <tr key={l} className="border-t"><th className="p-2 text-start text-xs font-semibold">{l}</th>{list.map((o) => <td key={o.id} className="p-2 text-center">{f(o)}</td>)}</tr>)}</tbody>
          </table>
        </div>
        <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${list.length},1fr)` }}>{list.map((o) => <Btn key={o.id} className="h-12 text-sm" onClick={() => setChoose(o.id)}>اختيار العرض</Btn>)}</div>
      </Body>
      <Sheet open={!!choose} onClose={() => setChoose(null)} title="اختيار العرض">
        <p className="mb-4 text-sm text-muted-foreground">اختيار العرض يعني متابعة التواصل مع المكتب فقط، ولا يعني إتمام صفقة أو دفع عربون.</p>
        <Btn onClick={() => { const o = all.find((x) => x.id === choose)!; setState((s) => ({ offers: s.offers.map((x) => (x.id === o.id ? { ...x, status: "chosen" } : x)) })); const t = app.threads.find((t) => t.officeId === o.officeId && t.requestId === id); toast.success("تم اختيار العرض"); nav(t ? { to: "/messages/$id", params: { id: t.id } } : { to: "/offers/$id", params: { id: o.id } }); }}>متابعة التواصل مع المكتب</Btn>
      </Sheet>
    </MobileFrame>
  );
}
