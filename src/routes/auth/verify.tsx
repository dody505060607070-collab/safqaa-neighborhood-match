import { phoneDisplay } from "@/lib/phone";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Body, Btn, Footer, MobileFrame, PageHead, TopBar } from "@/components/safqa/ui";
import { seo } from "@/lib/seo";
import { getState, setState, useApp } from "@/lib/store";
import { accountDestination } from "@/lib/auth-access";
import { restoreSignedInAccount } from "@/lib/cloud";
import { supabase } from "@/integrations/supabase/client";
import { sendPhoneCode, verifyPhoneCode } from "@/lib/phone-auth.functions";
import { greetAfterSignIn } from "@/components/safqa/greeting";

export const Route = createFileRoute("/auth/verify")({ head: () => seo("رمز التحقق", "أدخل الرمز المكوّن من 6 أرقام."), component: Verify });
const REASONS: Record<string, string> = { missing: "اطلب رمزًا جديدًا", expired: "انتهت صلاحية الرمز، اطلب رمزًا جديدًا", locked: "تجاوزت حد المحاولات، اطلب رمزًا جديدًا" };
function Verify() {
  const app = useApp();
  const nav = useNavigate();
  const [code, setCode] = useState(["", "", "", "", "", ""]);
  const [left, setLeft] = useState(60);
  const [err, setErr] = useState<string>();
  const [loading, setLoading] = useState(false);
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  useEffect(() => { if (left <= 0) return; const t = setTimeout(() => setLeft(left - 1), 1000); return () => clearTimeout(t); }, [left]);
  useEffect(() => { if (app.ready && !app.phone) nav({ to: "/auth/phone" }); }, [app.ready, app.phone, nav]);
  const set = (i: number, v: string) => {
    const d = v.replace(/\D/g, "");
    if (d.length > 1) { const arr = d.slice(0, 6).split(""); setCode([...arr, ...Array(6 - arr.length).fill("")]); refs.current[Math.min(arr.length, 5)]?.focus(); return; }
    const next = [...code]; next[i] = d; setCode(next); if (d && i < 5) refs.current[i + 1]?.focus();
  };
  const confirm = async () => {
    if (loading) return;
    const c = code.join("");
    if (c.length < 6) return setErr("أدخل الرمز كاملًا");
    setErr(undefined); setLoading(true);
    try {
      const s = getState();
      const r = await verifyPhoneCode({ data: { phone: s.phone ?? "", code: c, name: s.name ?? "" } });
      if (!r.ok) { setErr(r.reason === "wrong" ? `الرمز غير صحيح. المحاولات المتبقية: ${r.left}` : REASONS[r.reason]); return; }
      const { data, error } = await supabase.auth.verifyOtp({ token_hash: r.tokenHash, type: "magiclink" });
      if (error || !data.user) throw new Error(error?.message ?? "تعذّر تسجيل الدخول");
      await restoreSignedInAccount(data.user);
      if (r.clientOnly) setState(() => ({ role: "client", roleIntent: null }));
      const restored = getState();
      const destination = accountDestination(restored.role, restored.office.status, s.afterAuth);
      setState(() => ({ afterAuth: null }));
      await nav({ to: destination });
      greetAfterSignIn();
    } catch (e) { setErr(e instanceof Error ? e.message : "تعذّر التحقق"); } finally { setLoading(false); }
  };
  const resend = async () => {
    try {
      const r = await sendPhoneCode({ data: { phone: getState().phone ?? "" } });
      if (r.status === "sent" || r.status === "review") { setLeft(60); setCode(["", "", "", "", "", ""]); setErr(undefined); toast(r.status === "review" ? "يمكنك استخدام رمز المراجعة المخصص" : "أُرسل رمز جديد على واتساب"); }
      else setErr(r.status === "wait" ? `انتظر ${r.waitSec} ثانية` : r.status === "disconnected" ? "رقم واتساب الخاص بإرسال الرموز غير متصل حاليًا" : "إرسال الرمز عبر واتساب غير مفعّل");
    } catch (e) { setErr(e instanceof Error ? e.message : "تعذّر الإرسال"); }
  };
  return (
    <MobileFrame>
      <TopBar />
      <PageHead language={false} title="أدخل رمز الدخول" sub="أدخل الرمز المكوّن من 6 أرقام لإكمال الدخول" />
      <p className="-mt-3 text-center"><span className="ltr font-semibold">{phoneDisplay(app.phone)}</span></p>
      <Body className="pt-6">
        <div className="flex justify-center gap-2" dir="ltr">
          {code.map((c, i) => (
            <input key={i} ref={(el) => { refs.current[i] = el; }} value={c} inputMode="numeric" autoComplete={i === 0 ? "one-time-code" : "off"} aria-label={`الرقم ${i + 1}`}
              onChange={(e) => set(i, e.target.value)} onKeyDown={(e) => e.key === "Backspace" && !c && i > 0 && refs.current[i - 1]?.focus()}
              className="size-12 rounded-[22px] border bg-card text-center text-xl font-semibold outline-none focus:border-gold sm:size-14" />
          ))}
        </div>
        {err && <p role="alert" className="text-center text-sm text-destructive">{err}</p>}
        <div className="text-center text-sm text-muted-foreground">
          {left > 0 ? <>إعادة إرسال الرمز بعد <span className="ltr">00:{String(left).padStart(2, "0")}</span></> :
            <Btn variant="ghost" onClick={resend}>إعادة إرسال الرمز</Btn>}
        </div>
      </Body>
      <Footer><Btn loading={loading} onClick={confirm}>تأكيد</Btn></Footer>
    </MobileFrame>
  );
}
