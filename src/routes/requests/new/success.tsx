import { createFileRoute } from "@tanstack/react-router";
import { Bell, Check, Copy } from "lucide-react";
import { toast } from "sonner";
import { Words } from "@/components/safqa/motion";
import { Body, DemoTag, Footer, LinkBtn, Logo, MobileFrame } from "@/components/safqa/ui";
import { useApp } from "@/lib/store";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/requests/new/success")({
  validateSearch: (s: Record<string, unknown>) => ({ id: typeof s["id"] === "string" ? s["id"] : "", edited: Number(s["edited"] ?? 0) }),
  head: () => seo("تم إرسال طلبك", "طلبك وصل للمكاتب المطابقة."), component: Success,
});
const STEPS = [["تم النشر", "تم نشر طلبك الآن للمكاتب المعتمدة."], ["بانتظار العروض", "ستصلك العروض المناسبة قريبًا."], ["اختر الأنسب", "راجع العروض واختر ما يناسبك."]];
function Success() {
  const { id, edited } = Route.useSearch();
  const app = useApp(); const demo = app.requests.find((r) => r.id === id)?.demo;
  return (
    <MobileFrame>
      <Body className="flex flex-col items-center pt-10 text-center">
        <Logo size="sm" />
        {demo && <><DemoTag /><p className="text-sm text-muted-foreground">هذا طلب تجريبي؛ لم يُرسل إلى المكاتب.</p></>}
        <svg viewBox="0 0 80 80" className="anim-pop size-24 text-gold" aria-hidden><circle cx="40" cy="40" r="36" fill="none" stroke="currentColor" strokeWidth="2.5" /><path className="anim-draw" d="M24 41l11 11 22-24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></svg>
        <h1 className="text-[28px] font-bold"><Words text={edited ? "تم تحديث طلبك" : "تم إرسال طلبك"} delay={300} step={140} /></h1>
        {id && <button onClick={() => { navigator.clipboard?.writeText(id); toast("تم نسخ رقم الطلب"); }} className="press anim-fade-up inline-flex max-w-full items-center gap-2 rounded-[22px] border bg-card px-4 py-2 [animation-delay:500ms]"><Copy className="size-4" />رقم الطلب: <span className="ltr break-all font-bold">{id}</span></button>}
        {demo ? null : edited ? <p className="text-muted-foreground">أعدنا مطابقة الطلب وسنُشعر المكاتب المتأثرة بالتغيير.</p> : (
          <ol className="w-full space-y-0 text-start">
            {STEPS.map(([t, d], i) => (
              <li key={t} className="anim-fade-up flex gap-3" style={{ animationDelay: `${700 + i * 200}ms` }}>
                <div className="flex flex-col items-center"><span className={`grid size-7 place-items-center rounded-full border-2 ${i === 0 ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card"}`}>{i === 0 && <Check className="size-4" />}</span>{i < 2 && <span className="h-8 w-px bg-border" />}</div>
                <div className="pb-3"><p className="font-bold">{t}</p><p className="text-sm text-muted-foreground">{d}</p></div>
              </li>))}
          </ol>)}
        {!demo && <p className="anim-fade-up flex w-full items-center gap-3 rounded-[22px] bg-muted p-4 text-sm [animation-delay:1300ms]"><Bell className="size-5 text-gold" />سننبهك عند وصول عرض مناسب.</p>}
      </Body>
      <Footer>
        {id ? <LinkBtn to="/requests/$id" params={{ id }}>متابعة الطلب</LinkBtn> : <LinkBtn to="/requests">طلباتي</LinkBtn>}
        <LinkBtn to="/home" variant="outline">العودة للرئيسية</LinkBtn>
      </Footer>
    </MobileFrame>
  );
}
