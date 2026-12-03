import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { AdminShell, Card } from "@/components/safqa/admin";
import { supabase } from "@/integrations/supabase/client";
import { dateAr } from "@/lib/format";
import { COUNTRIES, toE164 } from "@/lib/phone";
import { seo } from "@/lib/seo";
import { useT } from '@/lib/prefs';
import { Btn } from '@/components/safqa/ui';

export const Route = createFileRoute("/admin/staff")({ head: () => seo("الصلاحيات والأدوار", "أرقام المالكين والمديرين."), component: Staff });
const ROLE: Record<string, string> = { super_admin: "مالك (كل الصلاحيات)", admin: "مدير (بدون إدارة الصلاحيات)" };
const ERR: Record<string, string> = { "cannot remove yourself": "لا يمكنك حذف رقمك", "cannot demote yourself": "لا يمكنك خفض صلاحية رقمك", "last super admin": "يجب أن يبقى مالك واحد على الأقل", "protected staff phone": "هذا رقم مدير محمي ولا يمكن حذفه أو سحب صلاحيته", "invalid phone": "رقم غير صالح", "not allowed": "هذه الصفحة للمالك فقط" };

function Staff() {
  const t = useT();
  const qc = useQueryClient();
  const { data: isSuper } = useQuery({ queryKey: ["is-super"], queryFn: async () => { const { data: u } = await supabase.auth.getUser(); if (!u.user) return false; const { data } = await supabase.from("user_roles").select("role").eq("user_id", u.user.id).eq("role", "super_admin"); return !!data?.length; } });
  const { data = [], isLoading } = useQuery({ queryKey: ["staff-phones"], enabled: !!isSuper, queryFn: async () => { const { data, error } = await supabase.rpc("staff_phones_list"); if (error) throw error; return data ?? []; } });
  const [cc, setCc] = useState("966"); const [phone, setPhone] = useState(""); const [role, setRole] = useState<"admin" | "super_admin">("admin"); const [busy, setBusy] = useState(false);
  const run = async (fn: () => PromiseLike<{ error: { message: string } | null }>, ok: string) => {
    setBusy(true);
    const { error } = await fn(); setBusy(false);
    if (error) { toast.error(t(ERR[Object.keys(ERR).find((k) => error.message.includes(k)) ?? ''] ?? 'تعذّر التنفيذ')); return false; }
    toast.success(t(ok)); void qc.invalidateQueries({ queryKey: ['staff-phones'] }); return true;
  };
  const add = async () => {
    const e = toE164(phone, cc); if (!e) { toast.error(t('أدخل رقم جوال صحيح')); return; }
    if (await run(() => supabase.rpc("staff_phone_set", { _phone: e, _role: role }), "تمت الإضافة. تُفعّل الصلاحية فور دخوله برقمه")) setPhone("");
  };
  if (isSuper === false) return <AdminShell title="الصلاحيات والأدوار"><Card><p className="text-muted-foreground">إدارة الصلاحيات متاحة للمالك فقط.</p></Card></AdminShell>;
  return (
    <AdminShell title="الصلاحيات والأدوار" subtitle="أضف أرقام المالكين والمديرين. تُمنح الصلاحية فقط بعد أن يدخل صاحب الرقم برمز واتساب.">
      <Card title="إضافة رقم">
        <div className="flex flex-wrap items-end gap-3">
          <div className="flex h-11 items-center gap-2 rounded-[22px] border bg-background px-3" dir="ltr">
            <select aria-label="رمز الدولة" value={cc} onChange={(e) => setCc(e.target.value)} className="bg-transparent text-sm font-semibold outline-none">{COUNTRIES.map((c) => <option key={c.cc} value={c.cc}>{c.label}</option>)}</select>
            <input aria-label="رقم الجوال" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="5X XXX XXXX" className="w-40 bg-transparent text-sm outline-none" />
          </div>
          <select aria-label="الدور" value={role} onChange={(e) => setRole(e.target.value as never)} className="h-11 rounded-[22px] border bg-background px-3 text-sm">{Object.entries(ROLE).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
          <Btn disabled={busy} onClick={() => void add()} className="h-11 w-auto text-sm">{t('إضافة')}</Btn>
        </div>
      </Card>
      <Card title="الأرقام الحالية">
        {isLoading ? <div className="skeleton h-24" /> : <div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="text-muted-foreground">{["الرقم", "الاسم", "الدور", "آخر دخول", ""].map((h) => <th key={h} className="p-2 text-start font-normal">{h}</th>)}</tr></thead>
          <tbody>{data.map((r) => <tr key={r.phone} className="border-t">
            <td className="ltr p-2 font-semibold">+{r.phone}</td>
            <td className="p-2">{r.name || (r.user_id ? "—" : <span className="text-muted-foreground">لم يدخل بعد</span>)}</td>
            <td className="p-2"><select aria-label="تغيير الدور" value={r.role} disabled={busy} onChange={(e) => void run(() => supabase.rpc("staff_phone_set", { _phone: r.phone, _role: e.target.value as never }), "تم تغيير الدور")} className="h-9 rounded-[28px] border bg-background px-2">{Object.entries(ROLE).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></td>
            <td className="p-2 text-muted-foreground">{r.last_sign_in_at ? dateAr(r.last_sign_in_at) : "—"}</td>
            <td className="p-2">{r.locked ? <span className="inline-flex h-8 items-center rounded-full border px-3 text-xs font-semibold text-muted-foreground">{t('محمي')}</span> : <Btn variant="ghost" disabled={busy} onClick={() => { if (confirm(`${t('حذف الصلاحيات؟')} +${r.phone}`)) void run(() => supabase.rpc('staff_phone_remove', { _phone: r.phone }), 'تم الحذف وسُحبت الصلاحيات'); }} className="h-10 w-auto text-sm text-destructive">{t('حذف')}</Btn>}</td>
          </tr>)}</tbody></table></div>}
      </Card>
    </AdminShell>
  );
}
