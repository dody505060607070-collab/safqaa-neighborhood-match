import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Building2, Check, Clock, Pencil, Scale, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { RequireAuth } from "@/components/safqa/guards";
import { OfferRow, statusPill, typeIcon } from "@/components/safqa/cards";
import { Body, Btn, Card, Chip, DemoTag, Empty, Footer, LinkBtn, MobileFrame, Row, Section, Sheet, TextArea, TopBar } from "@/components/safqa/ui";
import { purposeLabel, typeLabel } from "@/lib/data";
import { range } from "@/lib/format";
import { Attachments } from "@/components/safqa/attachments";
import { seo } from "@/lib/seo";
import { conditionLabel } from "@/lib/condition";
import { setState, useApp } from "@/lib/store";

export const Route = createFileRoute("/requests/$id/")({ head: ({ params }) => seo(`الطلب ${params.id}`, "تفاصيل الطلب والعروض الواردة."), component: () => <RequireAuth><Detail /></RequireAuth> });
const REASONS = ["وجدت عبر صفقة", "وجدت خارج التطبيق", "لم أعد أبحث", "لم تناسبني العروض"];
function Detail() {
  const { id } = Route.useParams();
  const app = useApp();
  const nav = useNavigate();
  const r = app.requests.find((x) => x.id === id);
  const offers = app.offers.filter((o) => o.requestId === id && o.status !== "withdrawn");
  const [closeOpen, setCloseOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  if (!r) return <MobileFrame><TopBar backTo="/requests" /><Body><Empty title="الطلب غير موجود" action={<LinkBtn to="/requests">طلباتي</LinkBtn>} /></Body></MobileFrame>;
  const Icon = typeIcon(r.type);
  const edit = () => {
    setState(() => ({ draft: { editingId: r.id, title: r.title ?? "", category: r.category === "تجاري" ? "تجاري" : "سكني", condition: r.condition, attachments: r.attachments ?? [], purpose: r.purpose, type: r.type, region: r.region, city: r.city, districts: r.districts.filter((d) => d !== "كل الأحياء"), allDistricts: r.districts.includes("كل الأحياء"), min: r.min, max: r.max, areaMin: r.areaMin, areaMax: r.areaMax, rooms: r.rooms, baths: r.baths, family: r.family, features: r.features, when: r.when, notes: r.notes } }));
    nav({ to: "/requests/new/type" });
  };
  return (
    <MobileFrame>
      <TopBar backTo="/requests" title="" actions={r.status === "active" ? <>
        <button aria-label="تعديل الطلب" onClick={edit} className="grid size-12 place-items-center rounded-full hover:bg-muted"><Pencil className="size-5" /></button>
        <button aria-label="إغلاق الطلب" onClick={() => setCloseOpen(true)} className="grid size-12 place-items-center rounded-full hover:bg-muted"><X className="size-5" /></button></> : undefined} />
      <div className="px-6 pb-4 text-center"><h1 className="text-2xl font-bold">طلب: {typeLabel(r.type)} {purposeLabel(r.purpose)}</h1>
        <div className="mt-2 flex items-center justify-center gap-2"><span className="ltr text-sm">{r.id}</span>{statusPill(r.status)}{r.demo && <DemoTag />}</div></div>
      <Body>
        <Attachments paths={r.attachments} />
        <Card><div className="mb-1 flex items-center gap-2 font-bold"><Icon className="size-5 text-gold" />ملخص الطلب</div>
          <Row label="الموقع المطلوب" value={`${r.city} • ${r.districts.map((d) => (d === "كل الأحياء" ? d : "حي " + d)).join("، ")}`} />
          <Row label="الميزانية" value={range(r.min, r.max, r.period)} />
          {r.areaMin > 0 && <Row label="المساحة" value={`${r.areaMin} – ${r.areaMax} م²`} />}
          <Row label="الفئة" value={r.category || "سكني"} />{r.condition && <Row label="حالة العقار" value={conditionLabel(r.condition)} />}</Card>
        {offers.length === 0 ? (
          <div className="space-y-4 rounded-[26px] border bg-card p-6 text-center">
            <span className="anim-float mx-auto grid size-28 place-items-center rounded-full bg-gold-soft"><Clock className="size-14 text-gold" strokeWidth={1.2} /></span>
            <h2 className="text-xl font-bold">طلبك بانتظار العروض</h2>
            <p className="text-sm text-muted-foreground">أرسلنا طلبك للمكاتب المعتمدة المطابقة في {r.city}. ستصلك العروض هنا وسنُشعرك فور وصولها.</p>
            {r.status === "active" && <Btn variant="outline" onClick={edit}>تعديل البحث</Btn>}
            <LinkBtn to="/requests" variant="ghost">العودة لطلباتي</LinkBtn>
          </div>
        ) : (
          <>
            <Section title={`العروض الواردة (${offers.length})`}>{offers.map((o) => <OfferRow key={o.id} o={o} />)}</Section>
            <Section title="أسباب العروض لطلبك">
              <div className="flex flex-wrap gap-2">{["الموقع المطلوب", "ضمن الميزانية", "مواصفات مناسبة"].map((x) => <span key={x} className="inline-flex items-center gap-1 rounded-full bg-gold-soft px-3 py-1.5 text-xs font-medium text-accent-foreground"><Check className="size-3.5" />{x}</span>)}</div>
            </Section>
          </>
        )}
        {r.status !== "active" && <p className="rounded-[22px] bg-muted p-3 text-center text-sm text-muted-foreground">هذا الطلب مغلق ولا يستقبل عروضًا جديدة.</p>}
      </Body>
      {offers.length >= 2 && <Footer><Link to="/requests/$id/compare" params={{ id }} data-flow="primary" data-arrow="" className="flow-btn inline-flex h-[52px] w-full items-center justify-center gap-2 rounded-[22px] bg-primary font-semibold text-primary-foreground"><Scale className="size-5" />قارن العروض</Link></Footer>}
      <Sheet open={closeOpen} onClose={() => setCloseOpen(false)} title="هل وجدت العقار المناسب؟">
        <p className="mb-3 text-sm text-muted-foreground">بعد الإغلاق لن يستقبل الطلب عروضًا جديدة، وتبقى محادثاتك السابقة متاحة.</p>
        <div className="mb-4 flex flex-wrap gap-2">{REASONS.map((x) => <Chip key={x} active={reason === x} onClick={() => setReason(x)}>{x}</Chip>)}</div>
        {reason === "وجدت عبر صفقة" && <label className="mb-4 block space-y-1.5"><span className="text-sm font-medium">اختر المكتب (اختياري)</span><select className="h-12 w-full rounded-[22px] border bg-card px-3">{offers.map((o) => <option key={o.id}>{o.title}</option>)}</select></label>}
        <p className="mb-2 font-medium">ما تقييم تجربتك مع صفقة؟ (اختياري)</p>
        <div className="mb-3 flex gap-1" dir="ltr">{[1, 2, 3, 4, 5].map((n) => <button key={n} aria-label={`${n} نجوم`} onClick={() => setRating(n)} className={`size-11 text-2xl ${n <= rating ? "text-gold" : "text-border"}`}>★</button>)}</div>
        <TextArea label="ملاحظات (اختياري)" value={comment} onChange={(e) => setComment(e.target.value)} />
        <Btn className="mt-4" variant="danger" disabled={!reason} onClick={() => { setState((s) => ({ requests: s.requests.map((x) => (x.id === id ? { ...x, status: "closed" } : x)) })); setCloseOpen(false); toast.success("تم إغلاق الطلب"); }}>تأكيد الإغلاق</Btn>
      </Sheet>
      <span className="hidden"><Building2 /></span>
    </MobileFrame>
  );
}
