import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Body, Btn, Field, Footer, LinkBtn, MobileFrame, PageHead, TopBar } from "@/components/safqa/ui";
import { supabase } from "@/integrations/supabase/client";
import { seo } from "@/lib/seo";
import { useApp } from "@/lib/store";
import { useHidePaidSubscriptions } from "@/lib/native";

export const Route = createFileRoute("/contract")({ head: () => seo("التعاقد مع صفقة", "للمكاتب العقارية: اطلب التعاقد وتفعيل الاشتراك.", "/contract"), component: Contract });
function Contract() {
  const app = useApp();
  const hidePaid = useHidePaidSubscriptions();
  const [f, setF] = useState({ company: app.office.name, contact_name: "", phone: app.office.phone || app.phone || "", email: app.email, city: app.office.city, notes: "" });
  const [err, setErr] = useState<Record<string, string>>({}); const [loading, setLoading] = useState(false); const [done, setDone] = useState(false);
  const b = (k: keyof typeof f) => ({ value: f[k] ?? "", error: err[k], onChange: (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value }) });
  const send = async () => {
    const e: Record<string, string> = {};
    if (f.company.trim().length < 2) e["company"] = "أدخل اسم المكتب أو الشركة";
    if (f.contact_name.trim().length < 2) e["contact_name"] = "أدخل اسم المسؤول";
    if (!/^\+?\d{9,15}$/.test(f.phone.replace(/\s/g, ""))) e["phone"] = "أدخل رقم جوال صحيح";
    if (f.email && !/^\S+@\S+\.\S+$/.test(f.email)) e["email"] = "بريد غير صحيح";
    if (f.city.trim().length < 2) e["city"] = "أدخل المدينة";
    setErr(e); if (Object.keys(e).length) return;
    setLoading(true);
    const { data: u } = await supabase.auth.getUser();
    const { error } = await supabase.from("contract_requests").insert({ ...f, email: f.email || null, notes: f.notes || null, user_id: u.user?.id ?? null });
    setLoading(false);
    if (error) return setErr({ notes: "تعذّر الإرسال. حاول مجددًا." });
    setDone(true);
  };
  if (hidePaid) return <MobileFrame><TopBar /><PageHead language={false} title="التعاقد مع صفقة" /><Body><p className="rounded-[22px] border bg-card p-5 text-center text-sm">لإدارة اشتراكك تواصل مع فريق صفقة</p></Body></MobileFrame>;
  if (done) return <MobileFrame><TopBar /><PageHead language={false} title="وصلنا طلبك" sub="سيتواصل معك فريق صفقة قريبًا لإتمام التعاقد وتفعيل الاشتراك." /><Body><LinkBtn to="/office/home">العودة</LinkBtn></Body></MobileFrame>;
  return (
    <MobileFrame>
      <TopBar />
      <PageHead language={false} title="التعاقد مع صفقة" sub="للمكاتب والشركات العقارية فقط" />
      <Body>
        <Field label="اسم المكتب / الشركة" {...b("company")} />
        <Field label="اسم المسؤول" {...b("contact_name")} />
        <Field label="رقم الجوال" dir="ltr" inputMode="tel" {...b("phone")} />
        <Field label="البريد الإلكتروني (اختياري)" type="email" dir="ltr" {...b("email")} />
        <Field label="المدينة" {...b("city")} />
        <Field label="ملاحظات (عدد الفروع، الاحتياج…)" {...b("notes")} />
      </Body>
      <Footer><Btn loading={loading} onClick={send}>إرسال طلب التعاقد</Btn></Footer>
    </MobileFrame>
  );
}
