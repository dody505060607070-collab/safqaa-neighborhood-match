import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { RequireAuth } from "@/components/safqa/guards";
import { Body, Btn, Field, Footer, Initials, MobileFrame, TopBar } from "@/components/safqa/ui";
import { seo } from "@/lib/seo";
import { setState, useApp } from "@/lib/store";

export const Route = createFileRoute("/account/edit")({ head: () => seo("تعديل البيانات", "تعديل اسمك وبريدك ورقم جوالك."), component: () => <RequireAuth><Edit /></RequireAuth> });
function Edit() {
  const app = useApp();
  const nav = useNavigate();
  const [name, setName] = useState(app.name);
  const [email, setEmail] = useState(app.email);
  const [phone, setPhone] = useState(app.phone ?? "");
  const [e, setE] = useState<Record<string, string>>({});
  const save = () => {
    const err: Record<string, string> = {};
    if (name.trim().length < 2) err["name"] = "أدخل اسمك";
    if (email && !/^\S+@\S+\.\S+$/.test(email)) err["email"] = "بريد غير صحيح";
    if (!/^5\d{8}$/.test(phone)) err["phone"] = "رقم جوال غير صحيح";
    setE(err); if (Object.keys(err).length) return;
    if (phone !== app.phone) { setState(() => ({ name, email, phone, verified: false, afterAuth: "/account" })); toast("أكّد رقمك الجديد برمز التحقق"); nav({ to: "/auth/verify" }); return; }
    setState(() => ({ name, email })); toast.success("تم الحفظ"); nav({ to: "/account" });
  };
  return (
    <MobileFrame>
      <TopBar title="تعديل البيانات" backTo="/account" />
      <Body>
        <div className="flex justify-center"><Initials name={name || "؟"} size={80} /></div>
        <Field label="الاسم" value={name} error={e["name"]} onChange={(ev) => setName(ev.target.value)} />
        <Field label="البريد الإلكتروني (اختياري)" type="email" dir="ltr" value={email} error={e["email"]} onChange={(ev) => setEmail(ev.target.value)} />
        <Field label="رقم الجوال" dir="ltr" inputMode="numeric" value={phone} error={e["phone"]} onChange={(ev) => setPhone(ev.target.value.replace(/\D/g, ""))} hint="تغيير الرقم يتطلب إعادة التحقق" />
      </Body>
      <Footer><Btn onClick={save}>حفظ</Btn></Footer>
    </MobileFrame>
  );
}
