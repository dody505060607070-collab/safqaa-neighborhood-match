import { useQuery } from "@tanstack/react-query";
import { loadPublicOffice } from "@/lib/store";
import { dateAr } from "@/lib/format";
import { createFileRoute } from "@tanstack/react-router";
import { BadgeCheck, MapPin } from "lucide-react";
import { Body, Card, DemoTag, Empty, Initials, LinkBtn, MobileFrame, Row, TopBar } from "@/components/safqa/ui";
import { OFFICES } from "@/lib/data";
import villa from "@/assets/villa.webp";
import { Link } from "@tanstack/react-router";
import { Flag } from "lucide-react";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/offices/$id")({ head: () => seo("صفحة المكتب", "تعرّف على المكتب العقاري."), component: OfficePage });
function OfficePage() {
  const { id } = Route.useParams();
  const demo = OFFICES.find((x) => x.id === id);
  const result = useQuery({ queryKey: ["public-office", id], queryFn: () => loadPublicOffice(id), enabled: !demo, retry: false });
  const o = demo ?? result.data;
  if (!demo && result.isPending) return <MobileFrame><TopBar /><Body><p>جارٍ التحميل…</p></Body></MobileFrame>;
  if (!o) return <MobileFrame><TopBar /><Body><Empty title="المكتب غير موجود" action={<LinkBtn to="/home">الرئيسية</LinkBtn>} /></Body></MobileFrame>;
  return (
    <MobileFrame>
      <TopBar />
      <img src={villa} alt="صورة عقار توضيحية، وليست صورة مقر المكتب" width={1024} height={768} className="anim-ken mx-6 mb-4 h-44 w-[calc(100%-3rem)] rounded-[26px] object-cover" />
      <Body>
        <div className="flex flex-col items-center gap-2 text-center"><Initials name={o.name} size={88} /><h1 className="flex items-center gap-1 text-2xl font-bold">{o.name}{o.verified && <BadgeCheck className="size-5 text-gold" aria-label="معتمد" />}</h1>
          <p className="flex items-center gap-1 text-sm text-muted-foreground"><MapPin className="size-4" />{o.city}</p>{demo && <DemoTag />}</div>
        <Card><p className="text-sm leading-relaxed">{o.about || "لم تُضف نبذة عن المكتب"}</p></Card>
        <Card><Row label="الحالة" value={o.verified ? "مكتب معتمد من صفقة" : "غير معتمد"} /><Row label="في صفقة منذ" value={demo ? o.since : dateAr(o.since)} /><Row label="نطاق الخدمة" value={o.city} /></Card>
        {!demo && result.data?.address && <Row label="عنوان المكتب" value={result.data.address} />}
        {!demo && typeof result.data?.latitude === 'number' && typeof result.data?.longitude === 'number' && <a target="_blank" rel="noopener noreferrer" className="text-primary underline" href={`https://www.google.com/maps/search/?api=1&query=${result.data.latitude},${result.data.longitude}`}>موقع المكتب على الخريطة</a>}
        <p className="text-xs text-muted-foreground">لا تُعرض مستندات التحقق في الصفحة العامة.</p>
        <div className="grid grid-cols-2 gap-2"><LinkBtn to="/requests/new/type">قدّم طلبًا ليصلك عرض</LinkBtn><Link to="/support/new" className="press inline-flex h-[52px] items-center justify-center gap-2 rounded-[22px] border border-destructive/40 font-semibold text-destructive"><Flag className="size-4" />بلاغ عن المكتب</Link></div>
      </Body>
    </MobileFrame>
  );
}
