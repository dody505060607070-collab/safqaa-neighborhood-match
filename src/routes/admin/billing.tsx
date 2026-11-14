import { useT } from '@/lib/prefs';
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { AdminShell } from "@/components/safqa/admin";
import { periodLabel } from "@/components/safqa/plans";
import { supabase } from "@/integrations/supabase/client";
import { seo } from "@/lib/seo";
import { Btn } from '@/components/safqa/ui';
import { Layers3, Plus, Check, CreditCard, Pencil, X } from 'lucide-react';
import { Stat } from '@/components/safqa/admin';
import { useApp, loadAdminOperations, activateSubscription, changeSubscription } from '@/lib/store';

export const Route = createFileRoute("/admin/billing")({ head: () => seo("الباقات والاشتراكات", "إدارة باقات المكاتب وتفعيل الاشتراكات."), component: Billing });
const input = "h-11 rounded-[12px] border bg-card px-3";
async function audit(action: string, detail: object) { const { data: u } = await supabase.auth.getUser(); if (u.user) await supabase.from("audit_log").insert({ actor: u.user.id, action, detail: detail as never }); }
function Billing() {
  const t = useT();
  const qc = useQueryClient();
  const app = useApp();
  const operations = useQuery({queryKey:["admin-operations"],queryFn:loadAdminOperations,enabled:!!app.cloudUser});
  const [change,setChange]=useState({id:"",action:"extend",end:"",reason:""});
  const plans = useQuery({ queryKey: ["plans-admin"], queryFn: async () => (await supabase.from("plans").select("*").order("created_at")).data ?? [] });
  const subs = useQuery({ queryKey: ["subs"], queryFn: async () => (await supabase.from("subscriptions").select("*").order("ends_at", { ascending: false })).data ?? [] });
  const [editId, setEditId] = useState<string | null>(null);
  const [p, setP] = useState({ name: "", period: "monthly", price: "" });
  const [s, setS] = useState({ office_user_id: "", office_name: "", plan_id: "", ends_at: "" });
  const addPlan = async () => {
    if (p.name.trim().length < 2) { toast.error(t('أدخل اسم الباقة')); return; }
    const price = p.price ? Number(p.price) : null;
    if (price != null && !(price > 0)) { toast.error(t('السعر يجب أن يكون رقمًا موجبًا')); return; }
    const row = { name: p.name, period: p.period, price_sar: price };
    const { error } = editId ? await supabase.from("plans").update(row).eq("id", editId) : await supabase.from("plans").insert(row);
    if (error) { toast.error(t('إدارة الباقات متاحة للمالكين فقط')); return; }
    await audit(editId ? "plan_edit" : "plan_create", p); setEditId(null); setP({ name: "", period: "monthly", price: "" }); void qc.invalidateQueries({ queryKey: ["plans-admin"] });
  };
  const toggle = async (id: string, active: boolean) => { const { error } = await supabase.from("plans").update({ active }).eq("id", id); if (error) { toast.error(t('للمالكين فقط')); return; } await audit("plan_toggle", { id, active }); void qc.invalidateQueries({ queryKey: ["plans-admin"] }); };
  const activate = async () => {
    if (!/^[0-9a-f-]{36}$/i.test(s.office_user_id) || s.office_name.trim().length < 2 || !s.ends_at) { toast.error(t('أكمل بيانات الاشتراك (معرّف حساب المكتب، الاسم، تاريخ الانتهاء)')); return; }
    try { await activateSubscription(s.office_user_id,s.office_name,s.plan_id,s.ends_at); } catch {toast.error(t("تعذّر التفعيل"));return;}
    await audit("subscription_activate", s); toast.success(t('تم تفعيل الاشتراك')); setS({ office_user_id: "", office_name: "", plan_id: "", ends_at: "" }); void qc.invalidateQueries({ queryKey: ["subs"] });
  };
  const now = Date.now();
  return (
    <AdminShell title="الباقات والاشتراكات" subtitle="">
      <div className="grid gap-4 sm:grid-cols-3"><Stat featured label="الباقات المتاحة" value={(plans.data ?? []).filter(x => x.active).length} /><Stat label="اشتراكات فعالة" value={(subs.data ?? []).filter(x => new Date(x.ends_at).getTime() > now).length} /><Stat label="اشتراكات منتهية" value={(subs.data ?? []).filter(x => new Date(x.ends_at).getTime() <= now).length} /></div>
      <section className="space-y-4 border-y py-5">
        <h2 className="font-bold">الباقات</h2>
        <p className="text-sm text-muted-foreground">اترك السعر فارغًا لعرض «الأسعار قريبًا» للمكاتب.</p>
        <div className="flex flex-wrap gap-2">
          <input aria-label="اسم الباقة" placeholder="اسم الباقة" className={input} value={p.name} onChange={(e) => setP({ ...p, name: e.target.value })} />
          <select aria-label="المدة" className={input} value={p.period} onChange={(e) => setP({ ...p, period: e.target.value })}><option value="monthly">شهري</option><option value="yearly">سنوي</option></select>
          <input aria-label="السعر بالريال" placeholder="السعر (ريال)" inputMode="decimal" className={input} value={p.price} onChange={(e) => setP({ ...p, price: e.target.value })} />
          <Btn onClick={() => void addPlan()} className="h-11 w-auto px-4"><Plus className="size-4" />{editId ? "حفظ الباقة" : "إضافة باقة"}</Btn>{editId && <Btn variant="ghost" className="h-11 w-auto" onClick={() => { setEditId(null); setP({ name: "", period: "monthly", price: "" }); }}><X className="size-4" />إلغاء</Btn>}
        </div>
      </section>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{(plans.data ?? []).map(x => <article key={x.id} className="admin-glass flex min-h-64 flex-col rounded-lg border p-6" data-interactive><div className="flex items-center justify-between"><Layers3 className="size-6 text-primary" /><span className="rounded-full bg-accent px-3 py-1 text-xs text-accent-foreground">{x.active ? 'متاحة' : 'موقوفة'}</span></div><div className="mt-5 flex items-center gap-2"><h3 className="min-w-0 flex-1 break-words text-xl font-bold">{x.name}</h3><Btn variant="ghost" className="size-8 p-0" aria-label="تعديل الباقة" title="تعديل الباقة" onClick={() => { setEditId(x.id); setP({ name: x.name, period: x.period, price: x.price_sar == null ? "" : String(x.price_sar) }); }}><Pencil className="size-4" /></Btn></div><p className="mt-3 text-3xl font-bold">{x.price_sar != null ? x.price_sar.toLocaleString('ar-SA') : 'الأسعار قريبًا'}{x.price_sar != null && <span className="ms-2 text-sm font-normal text-muted-foreground">ريال</span>}</p><p className="mt-2 text-sm text-muted-foreground">{periodLabel(x.period)}</p><div className="mt-5 flex items-center gap-2 border-t pt-4 text-sm"><Check className="size-4 text-primary" />اشتراك للمكاتب العقارية</div><Btn className="mt-5 h-10" variant={x.active ? 'outline' : 'primary'} onClick={() => void toggle(x.id, !x.active)}>{x.active ? 'إيقاف الباقة' : 'تفعيل الباقة'}</Btn></article>)}</div>
      <section className="space-y-4 border-y py-5">
        <h2 className="font-bold">تفعيل اشتراك بعد التعاقد</h2>
        <div className="flex flex-wrap gap-2">
          <select aria-label="المكتب المشترك" className={input} value={s.office_user_id} onChange={e=>{const o=app.adminOffices.find(o=>o.user_id===e.target.value);setS({...s,office_user_id:e.target.value,office_name:o?.name??""});}}><option value="">اختر المكتب</option>{app.adminOffices.map(o=><option key={o.user_id} value={o.user_id}>{o.name} · {o.city}</option>)}</select>
          <select aria-label="الباقة" className={input} value={s.plan_id} onChange={(e) => setS({ ...s, plan_id: e.target.value })}><option value="">بدون باقة</option>{(plans.data ?? []).map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select>
          <input aria-label="تاريخ الانتهاء" type="date" className={input} value={s.ends_at} onChange={(e) => setS({ ...s, ends_at: e.target.value })} />
          <Btn onClick={() => void activate()} className="h-11 w-auto px-4"><CreditCard className="size-4" />تفعيل</Btn>
        </div>
        <p className="text-xs text-muted-foreground">تفعيل يدوي بعد التعاقد · لا يمثل تحصيل دفعة مالية</p>
        {(subs.data ?? []).map((x) => <div key={x.id} className="flex items-center gap-3 border-t pt-2 text-sm"><b className="flex-1">{x.office_name}</b><span>حتى {new Date(x.ends_at).toLocaleDateString("ar-SA")}</span><span className={new Date(x.ends_at).getTime() > now ? "font-semibold text-primary" : "text-destructive"}>{new Date(x.ends_at).getTime() > now ? "فعّال" : "منتهي"}</span></div>)}
      </section>
      <section className="space-y-4 border-y py-5"><h2 className="font-bold">تجديد أو تغيير الاشتراك</h2><div className="flex flex-wrap gap-3"><select aria-label="الاشتراك المراد تغييره" className={input} value={change.id} onChange={e=>setChange({...change,id:e.target.value})}><option value="">اختر الاشتراك</option>{(operations.data?.subscriptions??[]).map(x=><option key={x.id} value={x.id}>{x.office_name} · {x.ends_at.slice(0,10)} · {x.lifecycle}</option>)}</select><select aria-label="إجراء الاشتراك" className={input} value={change.action} onChange={e=>setChange({...change,action:e.target.value})}>{[["extend","تمديد"],["renew","تجديد"],["suspend","تعليق"],["cancel","إلغاء"],["resume","استئناف"]].map(([v,l])=><option key={v} value={v}>{l}</option>)}</select><input aria-label="تاريخ الانتهاء الجديد" className={input} type="date" value={change.end} onChange={e=>setChange({...change,end:e.target.value})}/><input aria-label="سبب تغيير الاشتراك" className={input} placeholder="سبب التغيير" value={change.reason} onChange={e=>setChange({...change,reason:e.target.value})}/><Btn className="w-auto" disabled={!change.id||!change.reason.trim()} onClick={async()=>{if(["suspend","cancel"].includes(change.action)&&!confirm("تأكيد تغيير الاستحقاق؟"))return;try{await changeSubscription(change.id,change.action,change.end?new Date(change.end).toISOString():"",change.reason);await qc.invalidateQueries();toast.success("حُفظ تغيير الاشتراك");}catch(e){toast.error(e instanceof Error?e.message:"تعذّر");}}}>حفظ التغيير</Btn></div></section>
    </AdminShell>
  );
}
