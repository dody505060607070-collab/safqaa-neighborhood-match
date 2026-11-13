import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { RequireAuth } from "@/components/safqa/guards";
import { Body, Btn, Card, MobileFrame, Sheet, Toggle, TopBar } from "@/components/safqa/ui";
import { officeById } from "@/lib/data";
import { dateAr } from "@/lib/format";
import { seo } from "@/lib/seo";
import { enablePush } from "@/lib/push";
import { setState, useApp } from "@/lib/store";

export const Route = createFileRoute("/account/privacy")({ head: () => seo("الخصوصية والإشعارات", "تحكم بموافقاتك وإشعاراتك وحذف الحساب."), component: () => <RequireAuth><Privacy /></RequireAuth> });
function Privacy() {
  const app = useApp();
  const [del, setDel] = useState(false);
  const [permMsg, setPermMsg] = useState("");
  const setPref = (k: keyof typeof app.prefs, v: boolean) => setState((s) => ({ prefs: { ...s.prefs, [k]: v } }));
  const push = async (v: boolean) => {
    if (!v) return setPref("push", false);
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
        </Card>
        {permMsg && <p role="alert" className="rounded-[12px] bg-gold-soft p-3 text-sm">{permMsg}</p>}
        <Card><h3 className="mb-2 font-bold">مشاركة رقم الجوال</h3>
          {shares.length ? shares.map(([id, at]) => <div key={id} className="flex items-center justify-between py-2 text-sm"><span>{officeById(id)?.name}<span className="block text-xs text-muted-foreground">منذ {dateAr(at!)}</span></span>
            <button className="h-11 rounded-[12px] border px-3 text-destructive" onClick={() => setState((s) => ({ phoneShares: { ...s.phoneShares, [id]: null } }))}>إيقاف</button></div>)
            : <p className="text-sm text-muted-foreground">لم تشارك رقمك مع أي مكتب.</p>}
          <p className="mt-2 text-xs text-muted-foreground">الإيقاف يمنع الظهور مستقبلًا ولا يمحو نسخة سبق أن رآها المكتب.</p></Card>
        <Btn variant="ghost" className="text-destructive" onClick={() => setDel(true)}>حذف الحساب</Btn>
      </Body>
      <Sheet open={del} onClose={() => setDel(false)} title="حذف الحساب غير مفعّل">
        <p className="mb-4 text-sm">الحذف النهائي غير متاح بعد. لم يُحذف حسابك أو طلباتك أو محادثاتك؛ الرمز التجريبي لا يثبت هويتك ولا يحذف الحساب.</p>
        <Btn variant="outline" onClick={() => setDel(false)}>إغلاق</Btn>
      </Sheet>
    </MobileFrame>
  );
}
