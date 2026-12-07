import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Body, Card, MobileFrame, Segmented, TopBar, Btn, LinkBtn } from "@/components/safqa/ui";
import { setAnalyticsConsent } from '@/lib/consent';
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/legal")({ head: () => seo("الشروط والخصوصية", "الشروط والأحكام وسياسة الخصوصية.", "/legal"), component: Legal });
function Legal() {
  const [tab, setTab] = useState<"terms" | "privacy">("terms");
  return (
    <MobileFrame>
      <TopBar title="الشروط والخصوصية" />
      <Body>
        <Segmented value={tab} onChange={setTab} options={[{ id: "terms", label: "الشروط والأحكام" }, { id: "privacy", label: "سياسة الخصوصية" }]} />
        <p className="rounded-[22px] border border-dashed border-gold p-3 text-xs text-accent-foreground">الإصدار 1.0 • 3 ديسمبر 2026.</p>
        {tab === "terms" ? <Card className="space-y-3 text-sm leading-relaxed">
          <p><b>1. الخدمة:</b> صفقة منصة وساطة تقنية لنقل طلبات العقار إلى مكاتب معتمدة، ولا تكون طرفًا في أي عقد بيع أو إيجار.</p>
          <p><b>2. المكاتب:</b> يلتزم المكتب بصحة بياناته وتراخيصه ودقة عروضه.</p>
          <p><b>3. الاستخدام:</b> يُمنع نشر معلومات مضللة أو إساءة استخدام المحادثات.</p>
          <p><b>4. التعاقد:</b> المكاتب فقط تدفع الاشتراك وفق الباقة المتفق عليها. الدفع داخل التطبيق غير مفعّل، والعميل يستخدم الخدمة مجانًا.</p>
          <p><b>5. التواصل:</b> يمكن إرسال شكوى أو استفسار من صفحة الدعم. اختيار عرض لا يمثل إتمام معاملة أو ضمانًا للعقار.</p>
        </Card> : <Card className="space-y-3 text-sm leading-relaxed">
          <p><b>البيانات التي نجمعها:</b> رقم الجوال، تفاصيل الطلب، المحادثات.</p>
          <p><b>المشاركة:</b> عند إرسال طلبك وموافقتك، يصل رقمك مع تفاصيل الطلب للمكاتب المعتمدة المطابقة لنطاقه فقط، لتتواصل معك على واتساب أو داخل التطبيق.</p>
          <p><b>حقوقك:</b> يمكنك إيقاف المشاركة أو حذف حسابك من إعدادات الخصوصية.</p>
          <p><b>الملفات:</b> المرفقات خاصة؛ الوصول إليها يخضع لصلاحيات الطلب أو المحادثة وروابط مؤقتة.</p>
          <p><b>تحليلات الاستخدام:</b> نرصد زيارات الصفحات والنشاط لتحسين الخدمة فقط عند الموافقة على التحليلات الاختيارية. يمكنك سحب الموافقة أدناه.</p>
          <p><b>التخزين الضروري:</b> يُستخدم لحفظ تسجيل الدخول واللغة والمظهر والمسودات.</p>
          <Btn variant="outline" onClick={() => setAnalyticsConsent(false)}>إيقاف التحليلات الاختيارية</Btn>
        </Card>}
        <LinkBtn to="/support/new" variant="outline">تواصل مع الدعم</LinkBtn>
        <LinkBtn to="/delete-account" variant="outline">حذف حساب صفقة</LinkBtn>
      </Body>
    </MobileFrame>
  );
}
