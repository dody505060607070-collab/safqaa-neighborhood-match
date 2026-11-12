import { cloudDeleteData, cloudSignOut } from "@/lib/cloud";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { RequireAuth } from "@/components/safqa/guards";
import { Body, Btn, Card, MobileFrame, Sheet, Toggle, TopBar } from "@/components/safqa/ui";
import { officeById } from "@/lib/data";
import { dateAr } from "@/lib/format";
import { seo } from "@/lib/seo";
import { setState, useApp } from "@/lib/store";

export const Route = createFileRoute("/account/privacy")({ head: () => seo("الخصوصية والإشعارات", "تحكم بموافقاتك وإشعاراتك وحذف الحساب."), component: () => <RequireAuth><Privacy /></RequireAuth> });
function Privacy() {
  const app = useApp();
  const nav = useNavigate();
  const [del, setDel] = useState(false);
  const [confirmText, setConfirmText] = useState("");
  const [otpStep, setOtpStep] = useState(false);
  const [otp, setOtp] = useState("");
  const [permMsg, setPermMsg] = useState("");
  const setPref = (k: keyof typeof app.prefs, v: boolean) => setState((s) => ({ prefs: { ...s.prefs, [k]: v } }));
  const push = async (v: boolean) => {
    if (!v) return setPref("push", false);
    if (typeof Notification === "undefined") return setPermMsg("المتصفح لا يدعم الإشعارات. ستتوفر في تطبيق الجوال.");
    const r = await Notification.requestPermission();
    if (r === "granted") { setPref("push", true); setPermMsg(""); } else setPermMsg("رفضت إذن الإشعارات. فعّله من إعدادات الجهاز ← التطبيقات ← صفقة ← الإشعارات.");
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
        </Card>
        {permMsg && <p role="alert" className="rounded-[12px] bg-gold-soft p-3 text-sm">{permMsg}</p>}
        <Card><h3 className="mb-2 font-bold">مشاركة رقم الجوال</h3>
          {shares.length ? shares.map(([id, at]) => <div key={id} className="flex items-center justify-between py-2 text-sm"><span>{officeById(id)?.name}<span className="block text-xs text-muted-foreground">منذ {dateAr(at!)}</span></span>
            <button className="h-11 rounded-[12px] border px-3 text-destructive" onClick={() => setState((s) => ({ phoneShares: { ...s.phoneShares, [id]: null } }))}>إيقاف</button></div>)
            : <p className="text-sm text-muted-foreground">لم تشارك رقمك مع أي مكتب.</p>}
          <p className="mt-2 text-xs text-muted-foreground">الإيقاف يمنع الظهور مستقبلًا ولا يمحو نسخة سبق أن رآها المكتب.</p></Card>
        <Btn variant="ghost" className="text-destructive" onClick={() => setDel(true)}>حذف الحساب</Btn>
      </Body>
      <Sheet open={del} onClose={() => { setDel(false); setOtpStep(false); setOtp(""); }} title="هل تريد حذف حسابك؟">
        <p className="mb-2 text-sm">سيتم حذف حسابك وطلباتك ومحادثاتك نهائيًا، ويُحتفظ ببعض السجلات وفق الأنظمة.</p>
        <p className="mb-3 text-sm text-muted-foreground">لتأكيد الحذف، اكتب «حذف». يتطلب إكمال التحقق من هويتك مرة أخرى قبل الحذف.</p>
        <input value={confirmText} onChange={(e) => setConfirmText(e.target.value)} aria-label="اكتب حذف" className="mb-4 h-12 w-full rounded-[12px] border px-4" />
        {!otpStep ? <div className="grid grid-cols-2 gap-2"><Btn variant="danger" disabled={confirmText.trim() !== "حذف"} onClick={() => setOtpStep(true)}>متابعة التحقق للحذف</Btn><Btn variant="outline" onClick={() => setDel(false)}>إلغاء</Btn></div> : <>
          <input value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))} inputMode="numeric" dir="ltr" aria-label="رمز التحقق" placeholder="رمز التحقق (تجريبي: 123456)" className="mb-3 h-12 w-full rounded-[12px] border px-4 text-center" />
          <Btn variant="danger" disabled={otp !== "123456"} onClick={async () => { await cloudDeleteData(); await cloudSignOut(); localStorage.removeItem("safqa-state-v1"); toast.success("تم حذف الحساب"); setState(() => ({ verified: false, phone: null, role: null })); nav({ to: "/welcome" }); }}>حذف الحساب نهائيًا</Btn></>}
      </Sheet>
    </MobileFrame>
  );
}
