import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { RequireAuth } from "@/components/safqa/guards";
import { Body, Btn, Chip, Field, Footer, MobileFrame, TextArea, TopBar } from "@/components/safqa/ui";
import { seo } from "@/lib/seo";
import { useApp } from "@/lib/store";
import { createTicket, TICKET_CATEGORIES } from "@/lib/support";

export const Route = createFileRoute("/support/new")({ head: () => seo("تذكرة دعم أو شكوى", "أرسل شكواك أو استفسارك لإدارة صفقة."), component: () => <RequireAuth><NewTicket /></RequireAuth> });
function NewTicket() {
  const app = useApp();
  const nav = useNavigate();
  const [cat, setCat] = useState<string>("شكوى");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);
  const send = async () => {
    if (subject.trim().length < 2 || body.trim().length < 10) return setErr("أدخل الموضوع وتفاصيل لا تقل عن 10 أحرف");
    if (!app.cloudUser) return setErr("سجّل الدخول برقم جوالك (رمز واتساب) لتصل تذكرتك إلى الإدارة");
    setErr(""); setLoading(true);
    try { await createTicket({ category: cat, subject: subject.trim(), body: body.trim(), name: app.name }); toast.success("وصلت تذكرتك إلى الإدارة"); nav({ to: "/support" }); }
    catch (e) { setErr(e instanceof Error ? e.message : "تعذّر الإرسال"); } finally { setLoading(false); }
  };
  return (
    <MobileFrame>
      <TopBar title="تذكرة أو شكوى جديدة" backTo="/support" />
      <Body>
        <div className="flex flex-wrap gap-2">{TICKET_CATEGORIES.map((c) => <Chip key={c} active={cat === c} onClick={() => setCat(c)}>{c}</Chip>)}</div>
        <Field label="الموضوع" value={subject} maxLength={200} onChange={(e) => setSubject(e.target.value)} />
        <TextArea label="التفاصيل" value={body} onChange={(e) => setBody(e.target.value)} maxLength={2000} />
        <p className="text-xs text-muted-foreground">تصل تذكرتك مباشرة إلى لوحة الإدارة، ويصلك إشعار عند الرد.</p>
      </Body>
      <Footer><Btn loading={loading} onClick={() => void send()}>إرسال</Btn>{err && <p role="alert" className="mt-2 text-center text-sm text-destructive">{err}</p>}</Footer>
    </MobileFrame>
  );
}
