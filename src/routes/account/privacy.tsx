import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import { RequireAuth } from "@/components/safqa/guards";
import { Body, Btn, Card, Field, MobileFrame, Sheet, Toggle, TopBar } from "@/components/safqa/ui";
import { officeById } from "@/lib/data";
import { dateAr } from "@/lib/format";
import { seo } from "@/lib/seo";
import { disablePush, enablePush } from "@/lib/push";
import { hasAnalyticsConsent, setAnalyticsConsent } from '@/lib/consent';
import { useEffect } from 'react';
import { LinkBtn } from '@/components/safqa/ui';
import { clearAccountState, setState, useApp } from "@/lib/store";
import { cloudSignOut } from "@/lib/cloud";
import { deleteAccount } from "@/lib/account.functions";

export const Route = createFileRoute("/account/privacy")({ head: () => seo("الخصوصية والإشعارات", "تحكم بموافقاتك وإشعاراتك وحذف الحساب."), component: () => <RequireAuth><Privacy /></RequireAuth> });
function Privacy() {
  const app = useApp();
  const [del, setDel] = useState(false);
  const [confirmation, setConfirmation] = useState(""); const [deleting, setDeleting] = useState(false); const [deleteError, setDeleteError] = useState("");
  const removeAccount = useServerFn(deleteAccount); const nav = useNavigate();
  const [permMsg, setPermMsg] = useState("");
  const [analytics, setAnalytics] = useState(false);
  useEffect(() => { const update = () => setAnalytics(hasAnalyticsConsent()); update(); window.addEventListener('safqa-consent', update); return () => window.removeEventListener('safqa-consent', update); }, []);
  const setPref = (k: keyof typeof app.prefs, v: boolean) => setState((s) => ({ prefs: { ...s.prefs, [k]: v } }));
  const push = async (v: boolean) => {
    if (!v) { try { if (app.cloudUser) await disablePush(app.cloudUser); setPref('push', false); } catch { setPermMsg('تعذّر إيقاف إشعارات الجهاز، حاول مرة أخرى.'); } return; }
    const r = await enablePush();
    if (r === "registered") { setPref("push", true); setPermMsg(""); }
    else setPermMsg({ "web-unsupported": "إشعارات الهاتف تعمل داخل تطبيق صفقة على الجوال. في المتصفح تصلك الإشعارات داخل الجرس.", denied: "رفضت إذن الإشعارات. فعّله من إعدادات الجهاز ← التطبيقات ← صفقة ← الإشعارات.", "signed-out": "سجّل الدخول أولًا لتفعيل الإشعارات.", error: "تعذّر تسجيل الجهاز للإشعارات، حاول مرة أخرى." }[r]);
  };
  const shares = Object.entries(app.phoneShares).filter(([, v]) => v);
  return (
    <MobileFrame>
      <TopBar title="الخصوصية والإشعارات" backTo="/account" />
      <Body>
        <Card className="divide-y py-1">
          <Toggle checked={app.prefs.push} onChange={push} label="إشعارات التطبيق" desc="العروض والرسائل الجديدة" />
          <Toggle checked={app.prefs.email} onChange={(v) => setPref("email", v)} label="البريد الإلكتروني" />
          <Toggle checked={false} onChange={() => toast("تنبيهات واتساب غير مفعّلة بعد؛ ستحتاج موافقة منفصلة عند إتاحتها")} label="تنبيهات واتساب" desc="غير مفعّلة — قيد الربط" />
          <Toggle checked={app.prefs.marketing} onChange={(v) => setPref("marketing", v)} label="رسائل تسويقية" />
          <Toggle checked={analytics} onChange={setAnalyticsConsent} label="تحليلات الاستخدام الاختيارية" />
        </Card>
        {permMsg && <p role="alert" className="rounded-[22px] bg-gold-soft p-3 text-sm">{permMsg}</p>}
        <Card><h3 className="mb-2 font-bold">مشاركة رقم الجوال</h3>
          {shares.length ? shares.map(([id, at]) => <div key={id} className="flex items-center justify-between py-2 text-sm"><span>{officeById(id)?.name}<span className="block text-xs text-muted-foreground">منذ {dateAr(at ?? '')}</span></span>
            <button className="h-11 rounded-[22px] border px-3 text-destructive" onClick={() => setState((s) => ({ phoneShares: { ...s.phoneShares, [id]: null } }))}>إيقاف</button></div>)
            : <p className="text-sm text-muted-foreground">لم تشارك رقمك مع أي مكتب.</p>}
          <p className="mt-2 text-xs text-muted-foreground">الإيقاف يمنع الظهور مستقبلًا ولا يمحو نسخة سبق أن رآها المكتب.</p></Card>
        <Btn variant="ghost" className="text-destructive" onClick={() => setDel(true)}>حذف الحساب</Btn>
        <LinkBtn to="/delete-account" variant="outline">تفاصيل حذف الحساب والبيانات</LinkBtn>
      </Body>
      <Sheet open={del} onClose={() => { if (!deleting) setDel(false); }} title="حذف الحساب">
        {!app.cloudUser ? <p className="mb-4 text-sm">الدخول التجريبي لا يثبت هويتك؛ سجّل الدخول بحساب حقيقي لحذفه.</p> : <>
          <p className="mb-4 text-sm">سيُحذف حسابك وطلباتك وعروضك ومحادثاتك وملفاتك نهائيًا. لا يمكن التراجع عن الحذف.</p>
          <Field label="اكتب حذف للتأكيد" value={confirmation} onChange={(e) => setConfirmation(e.target.value)} />
          {deleteError && <p role="alert" className="my-3 text-sm text-destructive">{deleteError}</p>}
          <Btn className="my-3" variant="danger" loading={deleting} disabled={confirmation !== "حذف"} onClick={async () => { setDeleting(true); setDeleteError(""); try { await removeAccount({ data: { confirmation: "حذف" } }); await cloudSignOut(); clearAccountState(); await nav({ to: "/welcome" }); toast.success("تم حذف الحساب"); } catch(e) { setDeleteError(e instanceof Error ? e.message : "تعذّر حذف الحساب"); } finally { setDeleting(false); } }}>حذف الحساب نهائيًا</Btn>
        </>}
        <Btn variant="outline" disabled={deleting} onClick={() => setDel(false)}>إلغاء</Btn>
      </Sheet>
    </MobileFrame>
  );
}
