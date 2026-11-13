import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Body, Btn, Field, Footer, MobileFrame, PageHead, TopBar } from "@/components/safqa/ui";
import { toSaudiE164 } from "@/lib/phone";
import { seo } from "@/lib/seo";
import { getState, setState, useApp } from "@/lib/store";

export const Route = createFileRoute("/auth/complete")({ head: () => seo("أكمل بياناتك", "أدخل اسمك ورقم جوالك لإكمال حسابك."), component: Complete });

const latin = (v: string) => v.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660)).replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0));

function Complete() {
  const app = useApp();
  const nav = useNavigate();
  const [name, setName] = useState("");
  const [code, setCode] = useState("+966");
  const [phone, setPhone] = useState("");
  const [err, setErr] = useState<string>();
  useEffect(() => { if (app.ready && !app.cloudUser) nav({ to: "/auth/account" }); }, [app.ready, app.cloudUser, nav]);
  useEffect(() => { if (app.name && !name) setName(app.name); }, [app.name]); // eslint-disable-line react-hooks/exhaustive-deps
  const submit = () => {
    const n = name.trim();
    if (n.length < 2) return setErr("أدخل اسمك");
    const cc = latin(code).replace(/[^\d]/g, "");
    if (!cc || cc.length > 4) return setErr("أدخل رمز دولة صحيح مثل +966 أو +20");
    let stored: string;
    if (cc === "966") {
      const e = toSaudiE164(phone);
      if (!e) return setErr("أدخل رقم جوال سعودي صحيح يبدأ بـ 5 ومكوّن من 9 أرقام");
      stored = e.slice(4);
    } else {
      const d = latin(phone).replace(/\D/g, "").replace(/^0+/, "");
      if (d.length < 6 || d.length > 12) return setErr("أدخل رقم جوال صحيح");
      stored = `+${cc}${d}`;
    }
    setErr(undefined);
    const st = getState(); const role = st.role ?? "client";
    const dest = st.afterAuth && !st.afterAuth.startsWith("/auth") ? st.afterAuth : role === "office" ? "/partner" : role === "admin" ? "/admin" : "/home";
    setState(() => ({ name: n, phone: stored, verified: true, role, afterAuth: null }));
    nav({ to: dest });
  };
  return (
    <MobileFrame>
      <TopBar />
      <PageHead title="أكمل بياناتك" sub="خطوة واحدة: اسمك ورقم جوالك" />
      <Body>
        <Field label="الاسم" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
        <div className="flex h-14 items-center gap-3 rounded-[12px] border bg-card px-4 focus-within:border-gold" dir="ltr">
          <input aria-label="رمز الدولة" value={code} maxLength={5} inputMode="tel"
            onChange={(e) => setCode("+" + e.target.value.replace(/[^0-9٠-٩۰-۹]/g, ""))} className="w-16 shrink-0 bg-transparent font-semibold outline-none" />
          <span className="h-6 w-px bg-border" />
          <input inputMode="numeric" autoComplete="tel-national" aria-label="رقم الجوال" placeholder={code === "+966" ? "5X XXX XXXX" : ""} value={phone} maxLength={16}
            onChange={(e) => setPhone(e.target.value.replace(/[^0-9٠-٩۰-۹]/g, ""))} className="h-full flex-1 bg-transparent text-lg outline-none" />
        </div>
        <p className="text-xs text-muted-foreground">الرمز الافتراضي للسعودية +966، ويمكنك تغييره لأي دولة.</p>
        {err && <p role="alert" className="rounded-[12px] bg-destructive-soft p-3 text-sm text-destructive">{err}</p>}
      </Body>
      <Footer><Btn onClick={submit}>متابعة</Btn></Footer>
    </MobileFrame>
  );
}
