import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Body, Btn, Field, Footer, MobileFrame, PageHead, TopBar } from "@/components/safqa/ui";
import { toSaudiE164 } from "@/lib/phone";
import { seo } from "@/lib/seo";
import { getState, setState } from "@/lib/store";
import { demoRole } from "@/lib/demo-auth";

export const Route = createFileRoute("/auth/phone")({ head: () => seo("دخولك بخطوة", "أدخل رقم جوالك للدخول."), component: Phone });
export const validSaudiMobile = (v: string) => /^5\d{8}$/.test(v);
function Phone() {
  const [phone, setPhone] = useState("");
  const [name, setName] = useState("");
  const [agree, setAgree] = useState(false);
  const [err, setErr] = useState<string>();
  const [loading, setLoading] = useState(false);
  const nav = useNavigate();
  const submit = () => {
    const e164 = toSaudiE164(phone);
    const digits = e164 ? e164.slice(4) : "";
    if (!validSaudiMobile(digits)) return setErr("أدخل رقم جوال سعودي صحيح يبدأ بـ 5 ومكوّن من 9 أرقام");
    if (name.trim().length < 2) return setErr("أدخل اسمك");
    if (!agree) return setErr("يلزم الموافقة على الشروط والأحكام وسياسة الخصوصية");
    setErr(undefined); setLoading(true);
    setTimeout(() => {
      // No SMS code for now: phone entry signs in directly (demo session, never admin).
      const st = getState(); const role = demoRole(st.role);
      const dest = st.afterAuth?.startsWith("/admin") ? "/home" : st.afterAuth ?? (role === "office" ? "/partner" : "/home");
      setState(() => ({ name: name.trim(), phone: digits, verified: true, role, afterAuth: null }));
      nav({ to: dest });
    }, 400);
  };
  return (
    <MobileFrame>
      <TopBar />
      <PageHead title="دخولك بخطوة" sub="الدخول برقم الجوال مباشرة (تجريبي) — رمز التحقق غير مفعّل حاليًا" />
      <Body>
        <Field label="الاسم" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
        <div className="flex h-14 items-center gap-3 rounded-[12px] border bg-card px-4 focus-within:border-gold" dir="ltr">
          <span dir="ltr" className="shrink-0 whitespace-nowrap font-semibold">🇸🇦 +966</span><span className="h-6 w-px bg-border" />
          <input inputMode="numeric" autoComplete="tel-national" aria-label="رقم الجوال" placeholder="5X XXX XXXX" value={phone} maxLength={16}
            onChange={(e) => setPhone(e.target.value.replace(/[^0-9٠-٩۰-۹]/g, ""))} className="h-full flex-1 bg-transparent text-lg outline-none" />
        </div>
        <label className="flex items-start gap-3 text-sm">
          <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-0.5 size-5 accent-[var(--primary)]" />
          <span>أوافق على <Link to="/legal" className="font-semibold text-primary underline">الشروط والأحكام</Link> و<Link to="/legal" className="font-semibold text-primary underline">سياسة الخصوصية</Link></span>
        </label>
        {err && <p role="alert" className="rounded-[12px] bg-destructive-soft p-3 text-sm text-destructive">{err}</p>}
      </Body>
      <Footer><Btn loading={loading} onClick={submit}>دخول</Btn>
        <Link to="/auth/account" className="mt-3 block text-center text-sm font-semibold text-primary underline">الدخول بالبريد الإلكتروني أو Google (حفظ بياناتك على كل أجهزتك)</Link></Footer>
    </MobileFrame>
  );
}
