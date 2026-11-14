import { useT } from '@/lib/prefs';
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { AdminShell, Stat } from "@/components/safqa/admin";
import { periodLabel } from "@/components/safqa/plans";
import { SubscriptionGrant } from "@/components/safqa/subscription-grant";
import { supabase } from "@/integrations/supabase/client";
import { seo } from "@/lib/seo";
import { Btn } from '@/components/safqa/ui';
import { Layers3, Plus, Pencil, X, BellRing } from 'lucide-react';
import { useApp, loadAdminOperations, changeSubscription } from '@/lib/store';
import { subscriptionIsActive } from '@/lib/admin-rules';
import { dateAr } from '@/lib/format';

export const Route = createFileRoute("/admin/billing")({ head: () => seo("الاشتراكات", "اشتراكات المكاتب وتنبيهات التجديد والباقات."), component: Billing });
const input = "h-11 rounded-[12px] border bg-card px-3";
const DAY = 864e5;
async function audit(action: string, detail: object) { const { data: u } = await supabase.auth.getUser(); if (u.user) await supabase.from("audit_log").insert({ actor: u.user.id, action, detail: detail as never }); }

function Billing() {
  const t = useT();
  const qc = useQueryClient();
  const app = useApp();
  const ops = useQuery({ queryKey: ["admin-operations"], queryFn: loadAdminOperations, enabled: !!app.cloudUser });
  const subs = ops.data?.subscriptions ?? [];
  const plans = ops.data?.plans ?? [];
  const [grantFor, setGrantFor] = useState<string>("");
  const [month, setMonth] = useState("");
  const [change, setChange] = useState({ id: "", action: "extend", end: "", reason: "" });
  const [editId, setEditId] = useState<string | null>(null);
  const [p, setP] = useState({ name: "", period: "monthly", price: "" });
  const now = Date.now();
  const activeFor = (office: string) => subs.some((x) => x.office_user_id === office && subscriptionIsActive(x, now));
  const latest = Object.values(subs.reduce<Record<string, (typeof subs)[number]>>((a, s) => { const cur = a[s.office_user_id]; if (!cur || s.ends_at > cur.ends_at) a[s.office_user_id] = s; return a; }, {}));
  const notRenewed = latest.filter((s) => s.lifecycle === "active" && Date.parse(s.ends_at) <= now && !activeFor(s.office_user_id));
  const endingSoon = latest.filter((s) => subscriptionIsActive(s, now) && Date.parse(s.ends_at) - now < 7 * DAY);
  const noSub = app.adminOffices.filter((o) => o.status !== "rejected" && !subs.some((x) => x.office_user_id === o.user_id));
  const pick = (id: string) => { setGrantFor(id); requestAnimationFrame(() => document.getElementById("grant")?.scrollIntoView({ behavior: "smooth", block: "center" })); };
  const statusOf = (s: (typeof subs)[number]) => s.lifecycle === "suspended" ? "معلق" : s.lifecycle === "cancelled" ? "ملغي" : Date.parse(s.starts_at) > now ? "يبدأ لاحقًا" : Date.parse(s.ends_at) > now ? "فعّال" : "منتهي";
  const addPlan = async () => {
    if (p.name.trim().length < 2) { toast.error(t('أدخل اسم الباقة')); return; }
    const price = p.price ? Number(p.price) : null;
    if (price != null && !(price > 0)) { toast.error(t('السعر يجب أن يكون رقمًا موجبًا')); return; }
    const row = { name: p.name, period: p.period, price_sar: price };
    const { error } = editId ? await supabase.from("plans").update(row).eq("id", editId) : await supabase.from("plans").insert(row);
    if (error) { toast.error(t('إدارة الباقات متاحة للمالكين فقط')); return; }
    await audit(editId ? "plan_edit" : "plan_create", p); setEditId(null); setP({ name: "", period: "monthly", price: "" }); void qc.invalidateQueries({ queryKey: ["admin-operations"] });
  };
  const toggle = async (id: string, active: boolean) => { const { error } = await supabase.from("plans").update({ active }).eq("id", id); if (error) { toast.error(t('للمالكين فقط')); return; } await audit("plan_toggle", { id, active }); void qc.invalidateQueries({ queryKey: ["admin-operations"] }); };
  const alertRow = (s: (typeof subs)[number], label: string, tone: string) => <li key={s.id} className="flex flex-wrap items-center gap-3 rounded-lg border p-4"><BellRing className={`size-4 ${tone}`} /><Link to="/admin/offices/$id" params={{ id: s.office_user_id }} className="min-w-0 flex-1 truncate font-bold underline" data-user-content>{s.office_name}</Link><span className={`text-sm ${tone}`}>{label} {dateAr(s.ends_at)}</span><Btn className="h-10 w-auto px-4 text-sm" onClick={() => pick(s.office_user_id)}>تجديد</Btn></li>;
  const listed = subs.filter((s) => !month || s.ends_at.startsWith(month)).slice().reverse();
  return (
    <AdminShell title="الاشتراكات" subtitle="كل اشتراك تضيفه من «طلبات الاشتراك» يظهر هنا، ويصلك تنبيه إذا انتهت مدة مكتب ولم يجدد.">
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat featured label="اشتراكات فعالة" value={subs.filter((s) => subscriptionIsActive(s, now)).length} />
        <Stat label="تنتهي خلال 7 أيام" value={endingSoon.length} />
        <Stat label="انتهت ولم تُجدَّد" value={notRenewed.length} />
      </div>
      {ops.isError && <p role="alert" className="text-destructive">تعذّر تحميل الاشتراكات</p>}

      {(notRenewed.length > 0 || endingSoon.length > 0) && <section className="space-y-3 border-y py-5">
        <h2 className="font-bold">تحتاج انتباهك</h2>
        <ul className="grid gap-3 lg:grid-cols-2">{notRenewed.map((s) => alertRow(s, "انتهت ولم يجدد في", "text-destructive"))}{endingSoon.map((s) => alertRow(s, "تنتهي في", "text-primary"))}</ul>
      </section>}

      <section id="grant" className="space-y-4 border-y py-5">
        <h2 className="font-bold">إضافة أو تجديد اشتراك</h2>
        {noSub.length > 0 && <div className="flex flex-wrap items-center gap-2 text-sm"><span className="text-muted-foreground">مكاتب بلا اشتراك:</span>{noSub.slice(0, 12).map((o) => <button key={o.user_id} type="button" onClick={() => pick(o.user_id)} className={`h-9 rounded-full border px-3 text-xs ${grantFor === o.user_id ? "border-primary bg-accent font-bold" : "text-muted-foreground hover:text-foreground"}`} data-user-content>{o.name}</button>)}</div>}
        <SubscriptionGrant key={grantFor || "none"} officeId={grantFor || undefined} plans={plans.filter((x) => x.active).map((x) => ({ id: x.id, name: x.name }))} onDone={() => setGrantFor("")} />
      </section>

      <section className="space-y-3 border-y py-5">
        <div className="flex flex-wrap items-center gap-3"><h2 className="flex-1 font-bold">كل الاشتراكات</h2><label className="text-sm text-muted-foreground">تنتهي في شهر<input aria-label="شهر الانتهاء" type="month" className={input + " ms-2"} value={month} onChange={(e) => setMonth(e.target.value)} /></label></div>
        {listed.length === 0 && <p className="text-sm text-muted-foreground">لا توجد اشتراكات بعد.</p>}
        <div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="text-xs">{["المكتب", "مجاني", "مدفوع", "المبلغ", "من", "إلى", "الحالة"].map((h) => <th key={h} className="p-3 text-start font-normal">{h}</th>)}</tr></thead>
          <tbody>{listed.map((s) => <tr key={s.id} className="border-t"><td className="p-3 font-bold" data-user-content>{s.office_name}</td><td className="p-3">{s.free_days} يوم</td><td className="p-3">{s.paid_days} يوم</td><td className="p-3">{s.amount_sar != null ? `${Number(s.amount_sar).toLocaleString("en-US")} ريال` : "—"}</td><td className="p-3">{dateAr(s.starts_at)}</td><td className="p-3">{dateAr(s.ends_at)}</td><td className={`p-3 font-semibold ${statusOf(s) === "فعّال" ? "text-primary" : statusOf(s) === "يبدأ لاحقًا" ? "" : "text-destructive"}`}>{statusOf(s)}</td></tr>)}</tbody></table></div>
      </section>

      <details className="border-y py-5"><summary className="cursor-pointer font-bold">تمديد أو تعليق أو إلغاء اشتراك</summary>
        <div className="mt-4 flex flex-wrap gap-3"><select aria-label="الاشتراك" className={input} value={change.id} onChange={(e) => setChange({ ...change, id: e.target.value })}><option value="">اختر الاشتراك</option>{subs.map((x) => <option key={x.id} value={x.id}>{x.office_name} · {x.ends_at.slice(0, 10)}</option>)}</select><select aria-label="الإجراء" className={input} value={change.action} onChange={(e) => setChange({ ...change, action: e.target.value })}>{[["extend", "تمديد"], ["suspend", "تعليق"], ["cancel", "إلغاء"], ["resume", "استئناف"]].map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>{change.action === "extend" && <input aria-label="تاريخ الانتهاء الجديد" className={input} type="date" value={change.end} onChange={(e) => setChange({ ...change, end: e.target.value })} />}<input aria-label="السبب" className={input} placeholder="السبب" value={change.reason} onChange={(e) => setChange({ ...change, reason: e.target.value })} /><Btn className="w-auto" disabled={!change.id || !change.reason.trim()} onClick={async () => { if (["suspend", "cancel"].includes(change.action) && !confirm("تأكيد تغيير الاشتراك؟")) return; try { await changeSubscription(change.id, change.action, change.end ? new Date(`${change.end}T23:59:59`).toISOString() : "", change.reason); await qc.invalidateQueries(); toast.success("حُفظ التغيير"); } catch (e) { toast.error(e instanceof Error ? e.message : "تعذّر"); } }}>حفظ</Btn></div>
      </details>

      <details className="border-y py-5"><summary className="cursor-pointer font-bold">الباقات ({plans.filter((x) => x.active).length} متاحة)</summary>
        <p className="mt-3 text-sm text-muted-foreground">اترك السعر فارغًا لعرض «الأسعار قريبًا» للمكاتب.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <input aria-label="اسم الباقة" placeholder="اسم الباقة" className={input} value={p.name} onChange={(e) => setP({ ...p, name: e.target.value })} />
          <select aria-label="المدة" className={input} value={p.period} onChange={(e) => setP({ ...p, period: e.target.value })}><option value="monthly">شهري</option><option value="yearly">سنوي</option></select>
          <input aria-label="السعر بالريال" placeholder="السعر (ريال)" inputMode="decimal" className={input} value={p.price} onChange={(e) => setP({ ...p, price: e.target.value })} />
          <Btn onClick={() => void addPlan()} className="h-11 w-auto px-4"><Plus className="size-4" />{editId ? "حفظ الباقة" : "إضافة باقة"}</Btn>{editId && <Btn variant="ghost" className="h-11 w-auto" onClick={() => { setEditId(null); setP({ name: "", period: "monthly", price: "" }); }}><X className="size-4" />إلغاء</Btn>}
        </div>
        <ul className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">{plans.map((x) => <li key={x.id} className="flex items-center gap-3 rounded-lg border p-4"><Layers3 className="size-5 text-primary" /><div className="min-w-0 flex-1"><p className="truncate font-bold">{x.name}</p><p className="text-xs text-muted-foreground">{x.price_sar != null ? `${x.price_sar.toLocaleString('en-US')} ريال` : 'الأسعار قريبًا'} · {periodLabel(x.period)}</p></div><Btn variant="ghost" className="size-8 p-0" aria-label="تعديل الباقة" onClick={() => { setEditId(x.id); setP({ name: x.name, period: x.period, price: x.price_sar == null ? "" : String(x.price_sar) }); }}><Pencil className="size-4" /></Btn><Btn className="h-9 w-auto px-3 text-xs" variant={x.active ? 'outline' : 'primary'} onClick={() => void toggle(x.id, !x.active)}>{x.active ? 'إيقاف' : 'تفعيل'}</Btn></li>)}</ul>
      </details>
    </AdminShell>
  );
}
