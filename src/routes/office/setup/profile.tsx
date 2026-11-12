import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { RequireAuth } from "@/components/safqa/guards";
import { Body, Btn, Field, Footer, MobileFrame, Steps, TopBar } from "@/components/safqa/ui";
import { seo } from "@/lib/seo";
import { setState, useApp } from "@/lib/store";

export const Route = createFileRoute("/office/setup/profile")({ head: () => seo("بيانات المكتب", "بيانات المنشأة الأساسية."), component: () => <RequireAuth role="office"><Profile /></RequireAuth> });
function Profile() {
  const { office } = useApp();
  const nav = useNavigate();
  const [f, setF] = useState({ name: office.name, cr: office.cr, fal: office.fal, city: office.city, phone: office.phone, manager: "", email: "" });
  const [e, setE] = useState<Record<string, string>>({});
  const save = () => {
    const err: Record<string, string> = {};
    if (f.name.trim().length < 3) err["name"] = "أدخل اسم المكتب";
    if (!/^\d{10}$/.test(f.cr)) err["cr"] = "رقم السجل التجاري 10 أرقام";
    if (!/^\d{10}$/.test(f.fal)) err["fal"] = "رقم رخصة فال 10 أرقام";
    if (!f.city) err["city"] = "أدخل المدينة";
    if (f.manager.trim().length < 3) err["manager"] = "أدخل اسم المسؤول";
    if (!/^\S+@\S+\.\S+$/.test(f.email)) err["email"] = "أدخل بريدًا صحيحًا";
    setE(err); if (Object.keys(err).length) return;
    setState((s) => ({ office: { ...s.office, name: f.name, cr: f.cr, fal: f.fal, city: f.city, phone: f.phone } })); nav({ to: "/office/setup/documents" });
  };
  const b = (k: keyof typeof f) => ({ value: f[k], onChange: (ev: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: ev.target.value }), error: e[k] });
  return (
    <MobileFrame>
      <TopBar title="بيانات المكتب" backTo="/partner" /><Steps step={1} total={3} />
      <Body className="pt-4">
        <Field label="اسم المكتب" {...b("name")} placeholder="مكتب الديار العقاري" />
        <Field label="رقم السجل التجاري" inputMode="numeric" maxLength={10} dir="ltr" {...b("cr")} />
        <Field label="رقم رخصة فال" inputMode="numeric" maxLength={10} dir="ltr" {...b("fal")} hint="رخصة الوساطة العقارية من الهيئة العامة للعقار" />
        <Field label="المدينة الرئيسية" {...b("city")} />
        <Field label="اسم المسؤول" {...b("manager")} />
        <Field label="البريد الإلكتروني" type="email" dir="ltr" {...b("email")} />
        <Field label="هاتف المكتب (اختياري)" inputMode="tel" dir="ltr" {...b("phone")} />
      </Body>
      <Footer><Btn onClick={save}>حفظ ومتابعة</Btn></Footer>
    </MobileFrame>
  );
}
