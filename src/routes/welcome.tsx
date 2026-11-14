import { createFileRoute } from "@tanstack/react-router";
import { LinkBtn, MobileFrame } from "@/components/safqa/ui";
import villa from "@/assets/villa.webp";
import { Typewriter, Words } from "@/components/safqa/motion";
import { seo } from "@/lib/seo";
import { HowItWorks } from "@/components/safqa/how-it-works";

export const Route = createFileRoute("/welcome")({ head: () => seo("مرحبًا بك", "اطلب عقارك.. ومكاتب مدينتك تتواصل معك مباشرة.", "/welcome"), component: Welcome });
function Welcome() {
  return (
    <MobileFrame>
      <div className="h-[46dvh] overflow-hidden rounded-b-[28px]"><img src={villa} alt="" width={1024} height={768} className="anim-ken h-full w-full object-cover" /></div>
      <div className="flex flex-1 flex-col px-6 pt-8">
        <h1 className="text-[28px] font-bold leading-snug"><Words text={"اطلب عقارك..\nوالمكاتب تتواصل معك"} delay={200} step={120} /></h1>
        <p className="mt-2 h-6 font-semibold text-primary"><Typewriter phrases={["شقة للإيجار في بريدة", "فيلا للشراء في الرياض", "دور عائلي في جدة"]} /></p>
        <p className="mt-3 text-muted-foreground anim-fade-up [animation-delay:700ms]">منصة صفقة لطلبات العقارات في السعودية. قدّم طلبك بمواصفاتك، فيصل فورًا للمكاتب المعتمدة في مدينتك لتتواصل معك مباشرة.</p>
        <HowItWorks className="mt-5" />
        <div className="mt-auto space-y-3 py-6 safe-bottom anim-fade-up [animation-delay:900ms]">
          <LinkBtn to="/choose-role">ابدأ الآن</LinkBtn>
          <LinkBtn to="/home" variant="outline">استكشف أولًا</LinkBtn>
        </div>
      </div>
    </MobileFrame>
  );
}
