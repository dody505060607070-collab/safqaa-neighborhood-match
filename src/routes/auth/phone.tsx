import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Body, Btn, Field, Footer, MobileFrame, PageHead, TopBar } from "@/components/safqa/ui";
import { COUNTRIES, toE164 } from "@/lib/phone";
import { seo } from "@/lib/seo";
import { getState, setState, useApp } from "@/lib/store";
import { accountDestination } from "@/lib/auth-access";
import { demoRole } from "@/lib/demo-auth";
import { sendPhoneCode } from "@/lib/phone-auth.functions";

export const Route = createFileRoute("/auth/phone")({ head: () => seo("دخولك بخطوة", "أدخل رقم جوالك للدخول."), component: Phone });
export const validSaudiMobile = (v: string) => /^5\d{8}$/.test(v);
function Phone() {
  const app = useApp();
  const [phone, setPhone] = useState("");
  const [cc, setCc] = useState("966");
  const [name, setName] = useState("");
  const [agree, setAgree] = useState(false);
  const [err, setErr] = useState<string>();
  const [loading, setLoading] = useState(false);
  const [off, setOff] = useState<false | "not_configured" | "disconnected">(false);
  const nav = useNavigate();
  useEffect(() => { if (app.ready && app.verified && app.cloudUser) void nav({ to: accountDestination(app.role, app.office.status, app.afterAuth), replace: true }); }, [app.ready, app.verified, app.cloudUser, app.role, app.office.status, app.afterAuth, nav]);
  const submit = () => {
    if (loading) return;
    const e164 = toE164(phone, cc);
    if (!e164) return setErr(cc === "966" ? "أدخل رقم جوال سعودي صحيح يبدأ بـ 5 ومكوّن من 9 أرقام" : "أدخل رقم جوال صحيح");
    const digits = e164.startsWith("+966") ? e164.slice(4) : e164;
    if (name.trim().length < 2) return setErr("أدخل اسمك");
    if (!agree) return setErr("يلزم الموافقة على الشروط والأحكام وسياسة الخصوصية");
    setErr(undefined); setLoading(true); setOff(false);
    sendPhoneCode({ data: { phone: e164 } }).then((r) => {
      if (r.status === "sent") { setState(() => ({ name: name.trim(), phone: digits, verified: false })); nav({ to: "/auth/verify" }); return; }
      if (r.status === "wait") return setErr(`انتظر ${r.waitSec} ثانية قبل طلب رمز جديد`);
      setOff(r.status);
    }).catch((e) => setErr(e instanceof Error ? e.message : "تعذّر إرسال الرمز")).finally(() => setLoading(false));
  };
  const demo = () => {
    // WhatsApp not connected: demo session only, never admin.
    const e = toE164(phone, cc); if (!e) return;
    const st = getState(); const role = demoRole(st.role);
    const dest = accountDestination(role, st.office.status, st.afterAuth);
    setState(() => ({ name: name.trim(), phone: e.startsWith("+966") ? e.slice(4) : e, verified: true, role, afterAuth: null }));
    nav({ to: dest });
  };
  return (
    <MobileFrame>
      <TopBar />
      <PageHead language={false} title="دخولك بخطوة" sub="سنرسل لك رمز دخول على واتساب" />
      <Body>
        <Field label="الاسم" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
        <div className="flex h-14 items-center gap-3 rounded-[22px] border bg-card px-4 focus-within:border-gold" dir="ltr">
          <select aria-label="رمز الدولة" value={cc} onChange={(e) => setCc(e.target.value)} className="h-full shrink-0 bg-transparent font-semibold outline-none">{COUNTRIES.map((c) => <option key={c.cc} value={c.cc}>{c.label}</option>)}</select><span className="h-6 w-px bg-border" />
          <input inputMode="numeric" autoComplete="tel-national" aria-label="رقم الجوال" placeholder={cc === "966" ? "5X XXX XXXX" : ""} value={phone} maxLength={16}
            onChange={(e) => setPhone(e.target.value.replace(/[^0-9٠-٩۰-۹+]/g, ""))} className="h-full flex-1 bg-transparent text-lg outline-none" />
        </div>
        <label className="flex items-start gap-3 text-sm">
          <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-0.5 size-5 accent-[var(--primary)]" />
          <span>أوافق على <Link to="/legal" className="font-semibold text-primary underline">الشروط والأحكام</Link> و<Link to="/legal" className="font-semibold text-primary underline">سياسة الخصوصية</Link></span>
        </label>
        {off && <div role="status" className="space-y-3 rounded-[22px] border border-dashed border-gold bg-gold-soft/50 p-3 text-sm">
          <p>{off === "disconnected" ? "رقم واتساب الخاص بإرسال الرموز غير متصل حاليًا، لذلك لا يمكن إرسال الرمز الآن. حاول لاحقًا، أو تابع كتجربة (بدون صلاحيات الإدارة)." : "إرسال الرمز عبر واتساب غير مفعّل بعد. يمكنك المتابعة كتجربة (بدون صلاحيات الإدارة)."}</p>
          <Btn variant="ghost" onClick={demo}>متابعة تجريبية</Btn>
        </div>}
        {err && <p role="alert" className="rounded-[22px] bg-destructive-soft p-3 text-sm text-destructive">{err}</p>}
      </Body>
      <Footer><Btn loading={loading} onClick={submit}>إرسال الرمز على واتساب</Btn></Footer>
    </MobileFrame>
  );
}
