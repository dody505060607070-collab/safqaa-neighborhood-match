import { createFileRoute, Link } from "@tanstack/react-router";
import { CheckCircle2, HelpCircle, LifeBuoy, ShieldCheck, Smartphone } from "lucide-react";
import { useState } from "react";
import { Body, Btn, Card, Field, LinkBtn, MobileFrame, PageHead, TextArea, TopBar } from "@/components/safqa/ui";
import { toE164 } from "@/lib/phone";
import { useT } from "@/lib/prefs";
import { seo } from "@/lib/seo";
import { useApp } from "@/lib/store";
import { sendContactMessage } from "@/lib/support";

export const Route = createFileRoute("/contact")({ head: () => seo("الدعم والتواصل", "تواصل مع فريق دعم صفقة: أرسل سؤالك أو مشكلتك ونرد عليك على رقمك.", "/contact"), component: Contact });

/** Public support page (the support URL for Google Play and the App Store): works without signing in. */
function Contact() {
  const t = useT();
  const app = useApp();
  const [f, setF] = useState({ name: app.cloudUser ? app.name ?? "" : "", phone: app.cloudUser ? app.phone ?? "" : "", email: "", message: "", website: "" });
  const [err, setErr] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const send = async () => {
    if (busy) return;
    if (f.website) { setSent(true); return; } // hidden field only bots fill in
    const e: Record<string, string> = {};
    const phone = toE164(f.phone);
    if (f.name.trim().length < 2) e["name"] = "أدخل اسمك";
    if (!phone) e["phone"] = "أدخل رقم جوال صحيح";
    if (f.email.trim() && !/^\S+@\S+\.\S+$/.test(f.email.trim())) e["email"] = "صيغة البريد الإلكتروني غير صحيحة";
    if (f.message.trim().length < 5) e["message"] = "اكتب رسالتك";
    setErr(e); if (Object.keys(e).length || !phone) return;
    setBusy(true);
    try { await sendContactMessage({ name: f.name.trim(), phone, email: f.email.trim() || null, message: f.message.trim() }); setSent(true); }
    catch (x) { setErr({ submit: x instanceof Error ? x.message : "تعذّر الإرسال، حاول مجددًا" }); }
    finally { setBusy(false); }
  };
  return (
    <MobileFrame>
      <TopBar title="الدعم والتواصل" />
      <PageHead language={false} title="كيف نقدر نساعدك؟" sub="اكتب لنا، وفريق صفقة يرد عليك على رقمك في أقرب وقت." />
      <Body>
        {sent ? (
          <Card className="space-y-2 text-center" data-testid="contact-sent">
            <CheckCircle2 className="mx-auto size-10 text-gold" />
            <h2 className="text-lg font-bold">{t("وصلتنا رسالتك")}</h2>
            <p className="text-sm text-muted-foreground">{t("فريق صفقة بيتواصل معك على رقمك قريبًا.")}</p>
            <LinkBtn to="/" variant="outline">{t("العودة إلى صفقة")}</LinkBtn>
          </Card>
        ) : (
          <>
            <Field label="اسمك" autoComplete="name" value={f.name} error={err["name"]} onChange={(e) => setF({ ...f, name: e.target.value })} />
            <Field label="رقم جوالك" inputMode="tel" dir="ltr" autoComplete="tel" placeholder="05XXXXXXXX" value={f.phone} error={err["phone"]} onChange={(e) => setF({ ...f, phone: e.target.value })} />
            <Field label="البريد الإلكتروني (اختياري)" type="email" dir="ltr" value={f.email} error={err["email"]} onChange={(e) => setF({ ...f, email: e.target.value })} />
            <TextArea label="رسالتك" maxLength={2000} value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} />
            {err["message"] && <p role="alert" className="text-sm text-destructive">{t(err["message"])}</p>}
            <input tabIndex={-1} autoComplete="off" aria-hidden className="hidden" value={f.website} onChange={(e) => setF({ ...f, website: e.target.value })} />
            {err["submit"] && <p role="alert" className="text-sm text-destructive">{t(err["submit"])}</p>}
            <Btn loading={busy} onClick={() => void send()}>{t("أرسل الرسالة")}</Btn>
          </>
        )}
        <div className="grid gap-2 pt-2">
          <Link to="/help/faq" className="press flex items-center gap-3 rounded-[22px] border bg-card p-4 text-sm font-semibold hover:border-gold/50"><HelpCircle className="size-5 text-gold" />{t("الأسئلة الشائعة")}</Link>
          <Link to="/support" className="press flex items-center gap-3 rounded-[22px] border bg-card p-4 text-sm font-semibold hover:border-gold/50"><LifeBuoy className="size-5 text-gold" />{t("تذاكري (بعد تسجيل الدخول)")}</Link>
          <Link to="/legal" className="press flex items-center gap-3 rounded-[22px] border bg-card p-4 text-sm font-semibold hover:border-gold/50"><ShieldCheck className="size-5 text-gold" />{t("الشروط وسياسة الخصوصية")}</Link>
          <Link to="/app" className="press flex items-center gap-3 rounded-[22px] border bg-card p-4 text-sm font-semibold hover:border-gold/50"><Smartphone className="size-5 text-gold" />{t("حمّل تطبيق صفقة")}</Link>
        </div>
        <p className="text-center text-xs text-muted-foreground">{t("صفقة — الرياض، المملكة العربية السعودية")}</p>
      </Body>
    </MobileFrame>
  );
}
