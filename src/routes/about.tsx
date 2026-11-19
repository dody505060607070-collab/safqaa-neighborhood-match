import { createFileRoute } from "@tanstack/react-router";
import { Body, Card, Logo, MobileFrame, TopBar, LinkBtn } from "@/components/safqa/ui";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/about")({ head: () => seo("من نحن", "صفقة سوق طلبات عقارية في السعودية.", "/about"), component: About });
function About() {
  return (
    <MobileFrame>
      <TopBar title="من نحن" />
      <Body>
        <div className="py-6"><Logo size="lg" /></div>
        <Card><p className="leading-relaxed">صفقة سوق طلبات عقارية: العميل يحدد احتياجه، والمكاتب المعتمدة في نطاقه ترسل عروضها. لا نعرض إعلانات عامة، بل نوصل طلبك لمن يستطيع خدمته.</p></Card>
        <Card><h2 className="mb-1 font-bold">مبادئنا</h2><ul className="space-y-1 text-sm text-muted-foreground"><li>• خصوصيتك أولًا: رقمك يصل فقط للمكاتب المعتمدة المطابقة لطلبك وبموافقتك.</li><li>• مكاتب معتمدة بعد التحقق من السجل والترخيص.</li><li>• اختيار العرض يعني بدء التواصل، لا إتمام صفقة.</li></ul></Card>
        <section className="space-y-3 border-t py-5"><h2 className="font-bold">تواصل معنا</h2><p className="text-sm text-muted-foreground">الرياض، المملكة العربية السعودية</p><LinkBtn to="/contact" variant="outline">تواصل مع الدعم</LinkBtn><LinkBtn to="/app" variant="outline">حمّل تطبيق صفقة</LinkBtn></section>
      </Body>
    </MobileFrame>
  );
}
