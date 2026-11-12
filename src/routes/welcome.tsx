import { createFileRoute } from "@tanstack/react-router";
import { LinkBtn, MobileFrame } from "@/components/safqa/ui";
import villa from "@/assets/villa.jpg";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/welcome")({ head: () => seo("مرحبًا بك", "اطلب عقارك.. والعروض توصلك من مكاتب عقارية معتمدة."), component: Welcome });
function Welcome() {
  return (
    <MobileFrame>
      <img src={villa} alt="" width={1024} height={768} className="h-[46dvh] w-full rounded-b-[28px] object-cover" />
      <div className="flex flex-1 flex-col px-6 pt-8">
        <h1 className="text-[28px] font-bold leading-snug">اطلب عقارك..<br />والعروض توصلك</h1>
        <p className="mt-3 text-muted-foreground">منصة صفقة لطلبات العقارات في السعودية. قدّم طلبك بمواصفاتك، واستقبل عروضًا مناسبة من مكاتب عقارية معتمدة.</p>
        <div className="mt-auto space-y-3 py-6 safe-bottom">
          <LinkBtn to="/choose-role">ابدأ الآن</LinkBtn>
          <LinkBtn to="/home" variant="outline">استكشف أولًا</LinkBtn>
        </div>
      </div>
    </MobileFrame>
  );
}
