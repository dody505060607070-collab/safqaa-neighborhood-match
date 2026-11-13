import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { AdminShell, Stat } from "@/components/safqa/admin";
import { OFFICES, purposeLabel, typeLabel } from "@/lib/data";
import { dateAr } from "@/lib/format";
import { seo } from "@/lib/seo";
import { useApp } from "@/lib/store";

export const Route = createFileRoute("/admin/")({ head: () => seo("لوحة الإدارة", "نظرة عامة على المنصة."), component: Overview });
function Overview() {
  const app = useApp();
  const today = new Date().toISOString().slice(0, 10);
  const [from, setFrom] = useState(new Date(Date.now() - 30 * 864e5).toISOString().slice(0, 10));
  const [to, setTo] = useState(today);
  const inRange = (iso: string) => iso.slice(0, 10) >= from && iso.slice(0, 10) <= to;
  const reqs = app.requests.filter((r) => inRange(r.createdAt));
  return (
    <AdminShell title="نظرة عامة" actions={<div className="flex items-center gap-2 text-sm"><input type="date" value={from} max={to} onChange={(e) => setFrom(e.target.value)} className="h-10 rounded-[10px] border px-2" aria-label="من" />–<input type="date" value={to} min={from} onChange={(e) => setTo(e.target.value)} className="h-10 rounded-[10px] border px-2" aria-label="إلى" /></div>}>
      <p className="text-sm text-muted-foreground">الفترة: {dateAr(from)} – {dateAr(to)}. الأرقام محسوبة من البيانات الحالية.</p>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat featured label="طلبات في الفترة" value={reqs.length} /><Stat label="عروض" value={app.offers.filter((o) => reqs.some((r) => r.id === o.requestId)).length} />
        <Stat label="مكاتب معتمدة" value={OFFICES.length + (app.office.status === "approved" ? 1 : 0)} /><Stat label="مكاتب قيد المراجعة" value={app.office.status === "pending" ? 1 : 0} />
      </div>
      <div className="overflow-x-auto rounded-[18px] border bg-card"><table className="w-full text-sm"><thead className="bg-muted"><tr>{["الطلب", "النوع", "المدينة", "الحالة", "التاريخ"].map((h) => <th key={h} className="p-3 text-start">{h}</th>)}</tr></thead>
        <tbody>{reqs.map((r) => <tr key={r.id} className="border-t"><td className="ltr p-3">{r.id}</td><td className="p-3">{typeLabel(r.type)} {purposeLabel(r.purpose)}</td><td className="p-3">{r.city}</td><td className="p-3">{r.status}</td><td className="p-3">{dateAr(r.createdAt)}</td></tr>)}</tbody></table>
        {reqs.length === 0 && <p className="p-6 text-center text-muted-foreground">لا توجد طلبات في هذه الفترة</p>}</div>
    </AdminShell>
  );
}
