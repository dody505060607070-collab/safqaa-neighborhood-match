import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Building2, Home } from "lucide-react";
import { useState } from "react";
import { Body, Btn, Choice, Footer, MobileFrame, PageHead, TopBar } from "@/components/safqa/ui";
import { seo } from "@/lib/seo";
import { setState } from "@/lib/store";

export const Route = createFileRoute("/choose-role")({ head: () => seo("اختر نوع حسابك", "باحث عن عقار أو ممثل مكتب عقاري."), component: ChooseRole });
function ChooseRole() {
  const [role, setRole] = useState<"client" | "office">("client");
  const nav = useNavigate();
  return (
    <MobileFrame>
      <TopBar backTo="/welcome" />
      <PageHead language={false} title="اختر نوع حسابك" sub="لنتمكن من تقديم تجربة مناسبة لك" />
      <Body>
        <div role="radiogroup" className="space-y-3">
          <Choice active={role === "client"} onClick={() => setRole("client")} icon={Home} title="أبحث عن عقار" desc="قدّم طلبًا لعقار بمواصفاتك واستقبل العروض من المكاتب العقارية" />
          <Choice active={role === "office"} onClick={() => setRole("office")} icon={Building2} title="أمثّل مكتبًا عقاريًا" desc="استقبل طلبات الباحثين عن العقارات وقدّم عروضك المناسبة" />
        </div>
      </Body>
      <Footer><Btn onClick={() => { setState((s) => ({ role, roleIntent: role, afterAuth: role === "office" ? "/office/setup/profile" : s.afterAuth ?? "/home" })); nav({ to: "/auth/phone" }); }}>متابعة</Btn></Footer>
    </MobileFrame>
  );
}
