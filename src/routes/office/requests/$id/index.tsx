import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { MessageCircle, ShieldCheck } from "lucide-react";
import { OfficeGate, visibleRequests } from "@/components/safqa/office";
import { statusPill } from "@/components/safqa/cards";
import { Body, Btn, Card, Empty, Footer, LinkBtn, MobileFrame, Row, TopBar } from "@/components/safqa/ui";
import { purposeLabel, typeLabel } from "@/lib/data";
import { dateAr, range } from "@/lib/format";
import { Attachments } from "@/components/safqa/attachments";
import { seo } from "@/lib/seo";
import { setState, useApp } from "@/lib/store";

export const Route = createFileRoute("/office/requests/$id/")({ head: ({ params }) => seo(`طلب ${params.id}`, "تفاصيل طلب العميل."), component: () => <OfficeGate><Detail /></OfficeGate> });
function Detail() {
  const { id } = Route.useParams();
  const app = useApp();
  const r = visibleRequests(app).find((x) => x.id === id) ?? app.requests.find((x) => x.id === id && x.status !== "active" && false);
  if (!r) return <MobileFrame><TopBar backTo="/office/requests" /><Body><Empty title="الطلب غير متاح لمكتبك" desc="قد يكون خارج نطاق خدمتك أو مغلقًا." action={<LinkBtn to="/office/requests">الطلبات</LinkBtn>} /></Body></MobileFrame>;
  const nav = useNavigate();
  const existing = app.threads.find((x) => x.requestId === id && x.officeId === "me");
  // Offices contact the requester directly in a conversation linked to this request.
  const contact = () => {
    const threadId = existing?.id ?? `c-${id}-me`;
    if (!existing) setState((s) => ({ threads: [{ id: threadId, requestId: id, officeId: "me", unread: 0, messages: [] }, ...s.threads] }));
    void nav({ to: "/messages/$id", params: { id: threadId } });
  };
  return (
    <MobileFrame>
      <TopBar title={`${typeLabel(r.type)} ${purposeLabel(r.purpose)}`} backTo="/office/requests" />
      <Body>
        <Attachments paths={r.attachments} />
        <div className="flex items-center gap-2"><span className="ltr text-sm">{r.id}</span>{statusPill(r.status)}<span className="text-xs text-muted-foreground">{dateAr(r.createdAt)}</span></div>
        <Card className="space-y-2"><p className="flex items-center gap-2"><span className="text-muted-foreground">صاحب الطلب:</span><b>عميل صفقة</b></p>
          <p className="rounded-[10px] bg-gold-soft/60 p-2 text-xs">راسل صاحب الطلب مباشرة؛ يظهر رقمه لك عندما يشاركه في المحادثة</p></Card>
        <Card><Row label="الموقع" value={`${r.city} • ${r.districts.join("، ")}`} /><Row label="الميزانية" value={range(r.min, r.max, r.period)} />
          {r.areaMin > 0 && <Row label="المساحة" value={`${r.areaMin} – ${r.areaMax} م²`} />}<Row label="الغرف" value={`${r.rooms} غرف • ${r.baths} دورات مياه`} />
          <Row label="نوع السكن" value={r.family} /><Row label="المميزات" value={r.features.join("، ") || "—"} /><Row label="الموعد" value={r.when} /></Card>
        {r.notes && <Card><p className="text-sm">{r.notes}</p></Card>}
        <p className="flex items-center gap-2 text-xs text-muted-foreground"><ShieldCheck className="size-4 text-success" />هوية العميل ورقمه محميان حتى يوافق على المشاركة.</p>
      </Body>
      <Footer><Btn onClick={contact} className="gap-2"><MessageCircle className="size-5" />{existing?.messages.length ? "متابعة المحادثة مع صاحب الطلب" : "تواصل مع صاحب الطلب"}</Btn></Footer>
    </MobileFrame>
  );
}
