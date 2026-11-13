import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Body, Card, MobileFrame, Segmented, TopBar } from "@/components/safqa/ui";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/legal")({ head: () => seo("الشروط والخصوصية", "الشروط والأحكام وسياسة الخصوصية.", "/legal"), component: Legal });
function Legal() {
  const [tab, setTab] = useState<"terms" | "privacy">("terms");
  return (
    <MobileFrame>
      <TopBar title="الشروط والخصوصية" />
      <Body>
        <Segmented value={tab} onChange={setTab} options={[{ id: "terms", label: "الشروط والأحكام" }, { id: "privacy", label: "سياسة الخصوصية" }]} />
        <p className="rounded-[12px] border border-dashed border-gold p-3 text-xs text-accent-foreground">مسودة — الإصدار 0.1 • بانتظار الاعتماد القانوني قبل الإطلاق.</p>
        {tab === "terms" ? <Card className="space-y-3 text-sm leading-relaxed">
          <p><b>1. الخدمة:</b> صفقة منصة وساطة تقنية لنقل طلبات العقار إلى مكاتب معتمدة، ولا تكون طرفًا في أي عقد بيع أو إيجار.</p>
          <p><b>2. المكاتب:</b> يلتزم المكتب بصحة بياناته وتراخيصه ودقة عروضه.</p>
          <p><b>3. الاستخدام:</b> يُمنع نشر معلومات مضللة أو إساءة استخدام المحادثات.</p>
        </Card> : <Card className="space-y-3 text-sm leading-relaxed">
          <p><b>البيانات التي نجمعها:</b> رقم الجوال، تفاصيل الطلب، المحادثات.</p>
          <p><b>المشاركة:</b> لا يظهر رقمك لأي مكتب إلا بموافقة صريحة لكل مكتب، وتُسجّل الموافقة مع وقتها.</p>
          <p><b>حقوقك:</b> يمكنك إيقاف المشاركة أو حذف حسابك من إعدادات الخصوصية.</p>
        </Card>}
      </Body>
    </MobileFrame>
  );
}
