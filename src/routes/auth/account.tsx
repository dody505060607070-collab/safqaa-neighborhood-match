import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Body, Btn, Field, MobileFrame, PageHead, TopBar } from "@/components/safqa/ui";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { seo } from "@/lib/seo";
import { getState, setState } from "@/lib/store";

export const Route = createFileRoute("/auth/account")({ head: () => seo("حسابك في صفقة", "سجّل الدخول بالبريد الإلكتروني أو Google لحفظ بياناتك."), component: Account });
const G = <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>;
function Account() {
  const [mode, setMode] = useState<"in" | "up">("in");
  const [email, setEmail] = useState(""); const [pass, setPass] = useState("");
  const [err, setErr] = useState<string>(); const [info, setInfo] = useState<string>(); const [loading, setLoading] = useState(false);
  const nav = useNavigate();
  const go = () => { const s = getState(); const role = s.role ?? "client";
    // Every account must register a phone number (e.g. after Google sign-in).
    if (!s.phone) { setState(() => ({ role })); nav({ to: "/auth/complete" }); return; }
    setState(() => ({ verified: true, afterAuth: null })); nav({ to: s.afterAuth ?? (role === "office" ? "/partner" : "/home") }); };
  const submit = async () => {
    setErr(undefined); setInfo(undefined);
    if (!/^\S+@\S+\.\S+$/.test(email)) return setErr("أدخل بريدًا إلكترونيًا صحيحًا");
    if (pass.length < 8) return setErr("كلمة المرور 8 أحرف على الأقل");
    setLoading(true);
    if (mode === "up") {
      const { data, error } = await supabase.auth.signUp({ email, password: pass, options: { emailRedirectTo: window.location.origin } });
      setLoading(false);
      if (error) return setErr(/registered|exists/i.test(error.message) ? "هذا البريد مسجّل مسبقًا. سجّل الدخول." : "تعذّر إنشاء الحساب. تأكد من البريد وحاول مجددًا.");
      if (!data.session) return setInfo("أرسلنا رابط تأكيد إلى بريدك. افتحه ثم سجّل الدخول.");
      return go();
    }
    const { error } = await supabase.auth.signInWithPassword({ email, password: pass });
    setLoading(false);
    if (error) return setErr("البريد أو كلمة المرور غير صحيحة، أو لم يتم تأكيد البريد بعد.");
    go();
  };
  const google = async () => {
    const r = await lovable.auth.signInWithOAuth("google", { redirect_uri: window.location.origin });
    if (r.error) return setErr("تعذّر الدخول عبر Google");
    if (r.redirected) return;
    go();
  };
  return (
    <MobileFrame>
      <TopBar />
      <PageHead title={mode === "in" ? "سجّل الدخول" : "أنشئ حسابك"} sub="تُحفظ طلباتك وعروضك ومحادثاتك على كل أجهزتك" />
      <Body>
        <button type="button" onClick={google} className="press flex h-[52px] w-full items-center justify-center gap-[10px] rounded-[14px] border border-[#747775] bg-[#FFFFFF] px-3 text-sm font-medium text-[#1F1F1F]">{G}المتابعة باستخدام Google</button>
        <div className="flex items-center gap-3 text-xs text-muted-foreground"><span className="h-px flex-1 bg-border" />أو<span className="h-px flex-1 bg-border" /></div>
        <Field label="البريد الإلكتروني" type="email" dir="ltr" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <Field label="كلمة المرور" type="password" dir="ltr" autoComplete={mode === "in" ? "current-password" : "new-password"} value={pass} onChange={(e) => setPass(e.target.value)} />
        {err && <p role="alert" className="rounded-[12px] bg-destructive-soft p-3 text-sm text-destructive">{err}</p>}
        {info && <p role="status" className="rounded-[12px] bg-gold-soft p-3 text-sm">{info}</p>}
        <Btn loading={loading} onClick={submit}>{mode === "in" ? "دخول" : "إنشاء الحساب"}</Btn>
        <button type="button" className="w-full text-center text-sm font-semibold text-primary" onClick={() => setMode(mode === "in" ? "up" : "in")}>{mode === "in" ? "ليس لديك حساب؟ أنشئ حسابًا" : "لديك حساب؟ سجّل الدخول"}</button>
      </Body>
    </MobileFrame>
  );
}
