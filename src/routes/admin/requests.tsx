import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { Btn } from "@/components/safqa/ui";
import { recordData } from "@/lib/admin-operations";
import { FileText, Trash2 } from "lucide-react";
import { AdminShell, Card, Pill, RequestDrawer, statusLabel, useMatchedOffices } from "@/components/safqa/admin";
import { purposeLabel, typeLabel, type Req } from "@/lib/data";
import { num } from "@/lib/format";
import { seo } from "@/lib/seo";
import { useApp, loadAdminOperations, saveAdminRecord, adminDeleteRequest } from "@/lib/store";

export const Route = createFileRoute("/admin/requests")({
  validateSearch: (s: Record<string, unknown>): { q?: string } => (typeof s["q"] === "string" ? { q: s["q"] } : {}),
  head: () => seo("الطلبات والتوزيع", "مراجعة المطابقة والتسليم."), component: Requests,
});
const sel = "h-12 w-full rounded-[22px] border bg-card px-4 text-sm";
function Requests() {
  const app = useApp();
  const { q: q0 } = Route.useSearch();
  const [q, setQ] = useState(q0 ?? "");
  const [status, setStatus] = useState("");
  const [type, setType] = useState("");
  const [open, setOpen] = useState<Req | null>(() => (q0 ? app.requests.find((r) => r.id === q0) ?? null : null));
  const match = useMatchedOffices();
  const filters=useQuery({queryKey:["admin-operations"],queryFn:loadAdminOperations,enabled:!!app.cloudUser});
  const [filterName,setFilterName]=useState("");
  const del = async (r: Req) => {
    if (!window.confirm(`حذف الطلب ${r.id} نهائيًا مع عروضه ومحادثاته؟`)) return;
    try { await adminDeleteRequest(r.id); toast.success("تم حذف الطلب"); if (open?.id === r.id) setOpen(null); }
    catch (e) { toast.error(e instanceof Error ? e.message : "تعذّر حذف الطلب"); }
  };
  const list = app.requests.filter((r) => (!q || r.id.toLowerCase().includes(q.toLowerCase()) || r.city.includes(q)) && (!status || r.status === status) && (!type || r.type === type));
  return (
    <AdminShell title="الطلبات والتوزيع">
      <Card><p className="flex items-center gap-4 text-[15px]"><FileText className="size-[18px] text-muted-foreground" />المطابقة حسب اعتماد المكتب واستحقاقه ونطاقه ونوع الطلب</p></Card>
      <Card title="الطلبات الحالية">
        <div className="mb-4 flex flex-wrap gap-3"><input aria-label="اسم مجموعة الفلاتر" className="h-11 rounded-lg border bg-card px-3" placeholder="اسم مجموعة الفلاتر" value={filterName} onChange={e=>setFilterName(e.target.value)}/><Btn className="h-11 w-auto" disabled={!filterName.trim()} onClick={async()=>{try{await saveAdminRecord("filter","requests",{name:filterName,q,status,type});await filters.refetch();toast.success("حُفظت الفلاتر");}catch(e){toast.error(e instanceof Error?e.message:"تعذّر");}}}>حفظ الفلاتر</Btn><select aria-label="الفلاتر المحفوظة" className="h-11 rounded-lg border bg-card px-3" defaultValue="" onChange={e=>{const r=filters.data?.records.find(r=>r.id===e.target.value);if(r){const d=recordData(r);setQ(String(d["q"]??""));setStatus(String(d["status"]??""));setType(String(d["type"]??""));}}}><option value="">الفلاتر المحفوظة</option>{(filters.data?.records??[]).filter(r=>r.kind==="filter"&&r.subject_id==="requests").map(r=><option key={r.id} value={r.id}>{String(recordData(r)["name"])}</option>)}</select></div>
        <div className="mb-6 grid gap-5 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="رقم الطلب أو المدينة" aria-label="بحث" className={sel} />
          <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="الحالة" className={sel}><option value="">الحالة: الكل</option><option value="active">نشط</option><option value="closed">مغلق</option><option value="expired">منتهي</option></select>
          <select value={type} onChange={(e) => setType(e.target.value)} aria-label="نوع العقار" className={sel}><option value="">نوع العقار: الكل</option>{[...new Set(app.requests.map((r) => r.type))].map((t) => <option key={t} value={t}>{typeLabel(t)}</option>)}</select>
        </div>
        <div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="bg-muted text-xs text-muted-foreground">{["الطلب", "المدينة", "نطاق السعر", "المكاتب المطابقة", "العروض", "الحالة", "حذف"].map((h, i) => <th key={h} className={`p-4 text-start font-normal ${i === 0 ? "rounded-s-[12px]" : ""} ${i === 6 ? "rounded-e-[12px]" : ""}`}>{h}</th>)}</tr></thead>
          <tbody>{list.map((r) => { const m = match(r); return (
            <tr key={r.id} tabIndex={0} onClick={() => setOpen(r)} onKeyDown={(e) => e.key === "Enter" && setOpen(r)} className="cursor-pointer border-b hover:bg-muted/50 focus-visible:outline-2 focus-visible:outline-primary">
              <td className="p-5 font-bold"><span className="ltr">{r.id}</span> • {typeLabel(r.type)} {purposeLabel(r.purpose)}</td><td className="p-5">{r.city}</td><td className="ltr p-5 text-end">{num(r.min)} – {num(r.max)}</td>
              <td className="p-5">{r.status !== "active" ? "مغلق — لا توزيع" : m.length ? m.map((x) => x.short).join("، ") : <span className="text-destructive">لا يوجد مكتب مطابق</span>}</td>
              <td className="p-5">{app.offers.filter((o) => o.requestId === r.id).length}</td><td className="p-5"><Pill muted={r.status !== "active"}>{statusLabel(r.status)}</Pill></td>
              <td className="p-5"><button type="button" aria-label={`حذف الطلب ${r.id}`} onClick={(e) => { e.stopPropagation(); void del(r); }} className="grid size-10 place-items-center rounded-full border border-destructive/40 text-destructive hover:bg-destructive/10"><Trash2 className="size-4" /></button></td></tr>); })}</tbody></table>
          {list.length === 0 && <p className="p-6 text-center text-muted-foreground">لا توجد طلبات مطابقة</p>}</div>
        <p className="mt-6 text-xs text-muted-foreground">اضغط صف الطلب لفتح التفاصيل في لوحة جانبية</p>
      </Card>
      <RequestDrawer req={open} onClose={() => setOpen(null)} />
    </AdminShell>
  );
}
