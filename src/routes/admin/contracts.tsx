import { useT } from '@/lib/prefs';
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { AdminShell } from "@/components/safqa/admin";
import { supabase } from "@/integrations/supabase/client";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/admin/contracts")({ head: () => seo("طلبات التعاقد", "متابعة طلبات التعاقد من المكاتب."), component: Contracts });
const ST: Record<string, string> = { new: "جديد", contacted: "تم التواصل", contracted: "تم التعاقد", rejected: "مرفوض" };
function Contracts() {
  const t = useT();
  const qc = useQueryClient();
  const { data = [] } = useQuery({ queryKey: ["contracts"], queryFn: async () => (await supabase.from("contract_requests").select("*").order("created_at", { ascending: false })).data ?? [] });
  const setStatus = async (id: string, status: string) => {
    const { error } = await supabase.from("contract_requests").update({ status }).eq("id", id);
    if (error) { toast.error(t('تعذّر التحديث')); return; }
    const { data: u } = await supabase.auth.getUser();
    if (u.user) await supabase.from("audit_log").insert({ actor: u.user.id, action: "contract_status", detail: { id, status } });
    void qc.invalidateQueries({ queryKey: ["contracts"] });
  };
  return (
    <AdminShell title="طلبات التعاقد">
      {!data.length ? <p className="text-muted-foreground">لا توجد طلبات تعاقد بعد.</p> :
      <div className="overflow-x-auto rounded-[22px] bg-card"><table className="w-full text-sm"><thead className="bg-muted"><tr>{["المكتب", "المسؤول", "الجوال", "المدينة", "ملاحظات", "الحالة"].map((h) => <th key={h} className="p-3 text-start">{h}</th>)}</tr></thead>
        <tbody>{data.map((c) => <tr key={c.id} className="border-t align-top"><td className="p-3 font-semibold">{c.company}</td><td className="p-3">{c.contact_name}<div className="ltr text-xs text-muted-foreground">{c.email}</div></td><td className="ltr p-3"><a href={`tel:${c.phone}`}>{c.phone}</a></td><td className="p-3">{c.city}</td><td className="p-3 text-muted-foreground">{c.notes}</td>
          <td className="p-3"><select aria-label="الحالة" value={c.status} onChange={(e) => void setStatus(c.id, e.target.value)} className="h-10 rounded-[10px] border bg-card px-2">{Object.entries(ST).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></td></tr>)}</tbody></table></div>}
    </AdminShell>
  );
}
