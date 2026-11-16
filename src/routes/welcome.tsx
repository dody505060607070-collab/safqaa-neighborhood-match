import { createFileRoute } from "@tanstack/react-router";
import { LinkBtn, Logo, MobileFrame } from "@/components/safqa/ui";
import { Typewriter, Words } from "@/components/safqa/motion";
import { seo } from "@/lib/seo";
import villaNight from "@/assets/backdrop-villa.webp";

export const Route = createFileRoute("/welcome")({ head: () => seo("مرحبًا بك", "قل وش تبي من عقار، وطلبك يوصل لمكاتب مدينتك المعتمدة وهم يتواصلون معك.", "/welcome"), component: Welcome });
function Welcome() {
  return (
    <MobileFrame backdrop={false}>
      <div className="relative flex min-h-dvh flex-1 flex-col overflow-hidden">
        <img src={villaNight} alt="" width={720} height={1271} fetchPriority="high" className="anim-ken absolute inset-0 h-full w-full object-cover" />
        <div aria-hidden className="absolute inset-0 bg-gradient-to-b from-background via-background/70 to-background" />
        {/* Logo and message sit together at the top centre; actions stay at the bottom. */}
        <div className="relative z-10 flex flex-1 flex-col items-center px-6 pt-[calc(env(safe-area-inset-top)+3rem)] text-center">
          <Logo size="lg" animate />
          <h1 className="mt-6 text-[30px] font-bold leading-snug"><Words text={"قل وش تبي..\nوالعروض تجيك"} delay={200} step={120} /></h1>
          <p className="mt-2 h-6 font-semibold text-primary"><Typewriter phrases={["شقة للإيجار في بريدة", "فيلا للشراء في الرياض", "استراحة في القصيم"]} /></p>
          <p className="mt-3 max-w-sm text-muted-foreground anim-fade-up [animation-delay:700ms]">اكتب طلبك بمواصفاتك، ويوصل على طول لمكاتب مدينتك المعتمدة، وهم يتواصلون معك.</p>
          <div className="mt-auto w-full space-y-3 py-6 safe-bottom anim-fade-up [animation-delay:900ms]">
            <LinkBtn to="/choose-role">يلا نبدأ</LinkBtn>
            <LinkBtn to="/home" variant="outline">خلني أتصفح أول</LinkBtn>
          </div>
        </div>
      </div>
    </MobileFrame>
  );
}
