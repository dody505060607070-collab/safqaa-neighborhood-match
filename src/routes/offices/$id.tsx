import { createFileRoute } from "@tanstack/react-router";
import { BadgeCheck, MapPin } from "lucide-react";
import { Body, Card, DemoTag, Empty, Initials, LinkBtn, MobileFrame, Row, TopBar } from "@/components/safqa/ui";
import { OFFICES } from "@/lib/data";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/offices/$id")({ head: () => seo("صفحة المكتب", "تعرّف على المكتب العقاري."), component: OfficePage });
function OfficePage() {
  const { id } = Route.useParams();
  const o = OFFICES.find((x) => x.id === id);
  if (!o) return <MobileFrame><TopBar /><Body><Empty title="المكتب غير موجود" action={<LinkBtn to="/home">الرئيسية</LinkBtn>} /></Body></MobileFrame>;
  return (
    <MobileFrame>
      <TopBar />
      <Body>
        <div className="flex flex-col items-center gap-2 text-center"><Initials name={o.name} size={88} /><h1 className="flex items-center gap-1 text-2xl font-bold">{o.name}{o.verified && <BadgeCheck className="size-5 text-gold" aria-label="معتمد" />}</h1>
          <p className="flex items-center gap-1 text-sm text-muted-foreground"><MapPin className="size-4" />{o.city}</p><DemoTag /></div>
        <Card><p className="text-sm leading-relaxed">{o.about}</p></Card>
        <Card><Row label="الحالة" value={o.verified ? "مكتب معتمد من صفقة" : "غير معتمد"} /><Row label="في صفقة منذ" value={o.since} /><Row label="نطاق الخدمة" value={o.city} /></Card>
        <p className="text-xs text-muted-foreground">لا تُعرض مستندات التحقق في الصفحة العامة.</p>
        <LinkBtn to="/requests/new/type">قدّم طلبًا ليصلك عرض</LinkBtn>
      </Body>
    </MobileFrame>
  );
}
