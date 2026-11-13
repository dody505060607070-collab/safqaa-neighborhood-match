import { createFileRoute } from "@tanstack/react-router";
import { Body, Card, Logo, MobileFrame, TopBar } from "@/components/safqa/ui";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/about")({ head: () => seo("من نحن", "صفقة سوق طلبات عقارية في السعودية.", "/about"), component: About });
function About() {
  return (
    <MobileFrame>
      <TopBar title="من نحن" />
      <Body>
        <div className="py-6"><Logo size="lg" /></div>
        <Card><p className="leading-relaxed">صفقة سوق طلبات عقارية: العميل يحدد احتياجه، والمكاتب المعتمدة في نطاقه ترسل عروضها. لا نعرض إعلانات عامة، بل نوصل طلبك لمن يستطيع خدمته.</p></Card>
        <Card><h2 className="mb-1 font-bold">مبادئنا</h2><ul className="space-y-1 text-sm text-muted-foreground"><li>• خصوصيتك أولًا: رقمك لا يظهر إلا بموافقتك.</li><li>• مكاتب معتمدة بعد التحقق من السجل والترخيص.</li><li>• اختيار العرض يعني بدء التواصل، لا إتمام صفقة.</li></ul></Card>
      </Body>
    </MobileFrame>
  );
}
