import { createFileRoute } from "@tanstack/react-router";
import { CheckCircle2 } from "lucide-react";
import { Body, Footer, LinkBtn, MobileFrame } from "@/components/safqa/ui";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/requests/new/success")({
  validateSearch: (s: Record<string, unknown>) => ({ id: typeof s["id"] === "string" ? s["id"] : "", edited: Number(s["edited"] ?? 0) }),
  head: () => seo("تم إرسال طلبك", "طلبك وصل للمكاتب المطابقة."), component: Success,
});
function Success() {
  const { id, edited } = Route.useSearch();
  return (
    <MobileFrame>
      <Body className="flex flex-col items-center justify-center pt-24 text-center">
        <CheckCircle2 className="size-20 text-success" strokeWidth={1.3} />
        <h1 className="text-[28px] font-bold">{edited ? "تم تحديث طلبك" : "تم إرسال طلبك"}</h1>
        {id && <p className="text-muted-foreground">رقم الطلب <span className="ltr font-bold text-foreground">{id}</span></p>}
        <p className="text-muted-foreground">{edited ? "أعدنا مطابقة الطلب وسنُشعر المكاتب المتأثرة بالتغيير." : "سنرسله للمكاتب المعتمدة المطابقة لنطاقه، وسنُشعرك عند وصول العروض."}</p>
      </Body>
      <Footer>
        {id ? <LinkBtn to="/requests/$id" params={{ id }}>متابعة الطلب</LinkBtn> : <LinkBtn to="/requests">طلباتي</LinkBtn>}
        <LinkBtn to="/home" variant="ghost">العودة للرئيسية</LinkBtn>
      </Footer>
    </MobileFrame>
  );
}
