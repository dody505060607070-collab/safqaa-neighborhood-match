import { createFileRoute } from "@tanstack/react-router";
import { AdminShell } from "@/components/safqa/admin";
import { OFFICES, purposeLabel, typeLabel } from "@/lib/data";
import { range } from "@/lib/format";
import { officeCanReceive } from "@/lib/matching";
import { asMatchOffice } from "@/components/safqa/office";
import { seo } from "@/lib/seo";
import { useApp } from "@/lib/store";

export const Route = createFileRoute("/admin/requests")({ head: () => seo("الطلبات والتوزيع", "مراجعة المطابقة والتسليم."), component: Requests });
const DEMO_COVER = { aldiyar: "بريدة", almaskan: "بريدة", alofoq: "بريدة" } as Record<string, string>;
function Requests() {
  const app = useApp();
  const offices = [
    ...OFFICES.map((o) => ({ name: o.name, m: { status: "approved" as const, entitlement: "active" as const, coverage: [{ city: DEMO_COVER[o.id]!, districts: "all" as const }], types: ["apartment" as const, "villa" as const], purposes: ["rent" as const, "buy" as const] } })),
    ...(app.office.status !== "none" ? [{ name: app.office.name + " (حسابك)", m: asMatchOffice(app.office) }] : []),
  ];
  return (
    <AdminShell title="الطلبات والتوزيع">
      <p className="text-sm text-muted-foreground">المطابقة: مكتب معتمد + غير موقوف + استحقاق فعّال + مدينة/حي ضمن النطاق + نوع وغرض مطابقان.</p>
      <div className="overflow-x-auto rounded-[18px] border bg-card"><table className="w-full text-sm"><thead className="bg-muted"><tr>{["الطلب", "التفاصيل", "الميزانية", "المكاتب المطابقة", "العروض"].map((h) => <th key={h} className="p-3 text-start">{h}</th>)}</tr></thead>
        <tbody>{app.requests.map((r) => { const matched = offices.filter((o) => officeCanReceive(o.m, { ...r, districts: r.districts.includes("كل الأحياء") ? "all" : r.districts })); return (
          <tr key={r.id} className="border-t align-top"><td className="ltr p-3">{r.id}</td><td className="p-3">{typeLabel(r.type)} {purposeLabel(r.purpose)} • {r.city}</td><td className="p-3">{range(r.min, r.max, r.period)}</td>
            <td className="p-3">{r.status !== "active" ? <span className="text-muted-foreground">مغلق — لا توزيع</span> : matched.length ? matched.map((m) => <div key={m.name}>{m.name}</div>) : <span className="text-destructive">لا يوجد مكتب مطابق</span>}</td>
            <td className="p-3">{app.offers.filter((o) => o.requestId === r.id).length}</td></tr>); })}</tbody></table></div>
    </AdminShell>
  );
}
