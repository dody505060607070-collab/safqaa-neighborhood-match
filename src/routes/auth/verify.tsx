import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Body, Btn, Footer, MobileFrame, PageHead, TopBar } from "@/components/safqa/ui";
import { seo } from "@/lib/seo";
import { getState, setState, useApp } from "@/lib/store";

export const Route = createFileRoute("/auth/verify")({ head: () => seo("رمز التحقق", "أدخل الرمز المكوّن من 6 أرقام."), component: Verify });
// SMS provider is not connected yet: demo mode uses a fixed code and says so on screen.
const DEMO_CODE = "123456";
export const DEMO_ADMIN_PHONE = "500000001";
const MAX_TRIES = 5;
function Verify() {
  const app = useApp();
  const nav = useNavigate();
  const [code, setCode] = useState(["", "", "", "", "", ""]);
  const [left, setLeft] = useState(60);
  const [tries, setTries] = useState(0);
  const [err, setErr] = useState<string>();
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  useEffect(() => { if (left <= 0) return; const t = setTimeout(() => setLeft(left - 1), 1000); return () => clearTimeout(t); }, [left]);
  useEffect(() => { if (app.ready && !app.phone) nav({ to: "/auth/phone" }); }, [app.ready, app.phone, nav]);
  const set = (i: number, v: string) => {
    const d = v.replace(/\D/g, "");
    if (d.length > 1) { const arr = d.slice(0, 6).split(""); setCode([...arr, ...Array(6 - arr.length).fill("")]); refs.current[Math.min(arr.length, 5)]?.focus(); return; }
    const next = [...code]; next[i] = d; setCode(next); if (d && i < 5) refs.current[i + 1]?.focus();
  };
  const confirm = () => {
    if (tries >= MAX_TRIES) return;
    const c = code.join("");
    if (c.length < 6) return setErr("أدخل الرمز كاملًا");
    if (c !== DEMO_CODE) { setTries(tries + 1); return setErr(tries + 1 >= MAX_TRIES ? "تجاوزت حد المحاولات. حاول لاحقًا." : `الرمز غير صحيح. المحاولات المتبقية: ${MAX_TRIES - tries - 1}`); }
    const s = getState();
    const role = s.phone === DEMO_ADMIN_PHONE ? "admin" : s.role ?? "client";
    const dest = role === "admin" ? "/admin" : s.afterAuth ?? (role === "office" ? "/partner" : "/home");
    setState(() => ({ verified: true, role, afterAuth: null }));
    nav({ to: dest });
  };
  return (
    <MobileFrame>
      <TopBar />
      <PageHead title="أدخل رمز التحقق" sub="أدخل الرمز المكوّن من 6 أرقام الذي أرسلناه إلى" />
      <p className="-mt-3 text-center"><span className="ltr font-semibold">+966 {app.phone}</span></p>
      <Body className="pt-6">
        <div className="flex justify-center gap-2" dir="ltr">
          {code.map((c, i) => (
            <input key={i} ref={(el) => { refs.current[i] = el; }} value={c} inputMode="numeric" autoComplete={i === 0 ? "one-time-code" : "off"} aria-label={`الرقم ${i + 1}`}
              onChange={(e) => set(i, e.target.value)} onKeyDown={(e) => e.key === "Backspace" && !c && i > 0 && refs.current[i - 1]?.focus()}
              className="size-12 rounded-[12px] border bg-card text-center text-xl font-semibold outline-none focus:border-gold sm:size-14" />
          ))}
        </div>
        {err && <p role="alert" className="text-center text-sm text-destructive">{err}</p>}
        <div className="text-center text-sm text-muted-foreground">
          {left > 0 ? <>إعادة إرسال الرمز بعد <span className="ltr">00:{String(left).padStart(2, "0")}</span></> :
            <button className="font-semibold text-primary" onClick={() => { setLeft(60); setTries(0); setErr(undefined); toast("تم إرسال رمز جديد"); }}>إعادة إرسال الرمز</button>}
        </div>
        <p className="rounded-[12px] border border-dashed border-gold bg-gold-soft/50 p-3 text-center text-xs text-accent-foreground">
          خدمة الرسائل النصية غير مفعّلة بعد. وضع تجريبي: استخدم الرمز <span className="ltr font-bold">{DEMO_CODE}</span>
        </p>
      </Body>
      <Footer><Btn disabled={tries >= MAX_TRIES} onClick={confirm}>تأكيد</Btn></Footer>
    </MobileFrame>
  );
}
