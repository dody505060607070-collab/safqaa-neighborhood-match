import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { RequireAuth } from "@/components/safqa/guards";
import { Body, Btn, Chip, Field, Footer, MobileFrame, TextArea, TopBar } from "@/components/safqa/ui";
import { seo } from "@/lib/seo";
import { setState } from "@/lib/store";

export const Route = createFileRoute("/support/new")({ head: () => seo("تذكرة دعم جديدة", "أرسل استفسارك لفريق الدعم."), component: () => <RequireAuth><NewTicket /></RequireAuth> });
function NewTicket() {
  const nav = useNavigate();
  const [cat, setCat] = useState("استفسار عام");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);
  return (
    <MobileFrame>
      <TopBar title="تذكرة دعم جديدة" backTo="/support" />
      <Body>
        <div className="flex flex-wrap gap-2">{["استفسار عام", "مشكلة تقنية", "الحساب", "المكتب والاشتراك"].map((c) => <Chip key={c} active={cat === c} onClick={() => setCat(c)}>{c}</Chip>)}</div>
        <Field label="الموضوع" value={subject} error={err && !subject ? err : undefined} onChange={(e) => setSubject(e.target.value)} />
        <TextArea label="التفاصيل" value={body} onChange={(e) => setBody(e.target.value)} maxLength={2000} />
      </Body>
      <Footer><Btn loading={loading} onClick={() => { if (!subject.trim() || body.trim().length < 10) return setErr("أدخل الموضوع وتفاصيل لا تقل عن 10 أحرف"); setLoading(true); setTimeout(() => { setState((s) => ({ tickets: [{ id: `TK-${1000 + s.tickets.length + 1}`, subject: `${cat}: ${subject}`, body, status: "open", at: new Date().toISOString() }, ...s.tickets] })); toast.success("تم إرسال التذكرة"); nav({ to: "/support" }); }, 500); }}>إرسال</Btn>{err && <p className="text-center text-sm text-destructive">{err}</p>}</Footer>
    </MobileFrame>
  );
}
