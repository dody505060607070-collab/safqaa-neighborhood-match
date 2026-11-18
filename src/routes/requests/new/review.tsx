import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Pencil } from "lucide-react";
import { useRef, useState } from "react";
import { Body, Btn, Card, Footer, MobileFrame, PageHead, Row, TopBar } from "@/components/safqa/ui";
import { purposeLabel, typeLabel, type Req } from "@/lib/data";
import { range } from "@/lib/format";
import { conditionApplies, conditionLabel } from "@/lib/condition";
import { seo } from "@/lib/seo";
import { getState, resetDraft, setState, submitRequest, useApp } from "@/lib/store";

export const Route = createFileRoute("/requests/new/review")({ head: () => seo("مراجعة الطلب", "راجع طلبك قبل الإرسال."), component: Review });
function Edit({ to }: { to: string }) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return <Link to={to as any} className="inline-flex items-center gap-1 text-sm text-primary"><Pencil className="size-4" />تعديل</Link>;
}
function Review() {
  const app = useApp();
  const d = app.draft;
  const nav = useNavigate();
  const [agree, setAgree] = useState(false);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");
  const inflight = useRef(false);
  const complete = d.purpose && d.type && d.city && d.min && d.max;
  const submit = async () => {
    if (!complete) return setErr("الطلب غير مكتمل، أكمل الخطوات السابقة");
    if (!agree) return setErr("يلزم الموافقة على إرسال الطلب للمكاتب المطابقة");
    if (!app.verified || !app.cloudUser) { setState(() => ({ afterAuth: "/requests/new/review" })); nav({ to: "/auth/phone" }); return; }
    if (inflight.current) return; // prevent duplicate submit
    inflight.current = true; setLoading(true); setErr("");
    try {
      const s = getState();
      const { purpose, type, city, min, max } = d;
      if (!purpose || !type || !city || !min || !max || min > max) throw new Error("تأكد من الموقع والسعر ونوع العقار");
      const id = d.editingId ?? s.draft.submissionId ?? `SF-${crypto.randomUUID()}`;
      setState((st) => ({ draft: { ...st.draft, submissionId: id } }));
      const req: Req = { id, purpose, type, region: d.region ?? "", city, districts: d.allDistricts ? ["كل الأحياء"] : d.districts,
        min, max, period: purpose === "rent" ? "yearly" : "once", areaMin: d.areaMin ?? 0, areaMax: d.areaMax ?? 0, rooms: d.rooms ?? 3, baths: d.baths ?? 2,
        family: d.family ?? "عائلي", title: d.title ?? "", category: d.category ?? "سكني", ...(conditionApplies(d.type) && d.condition ? { condition: d.condition } : {}), attachments: d.attachments ?? [], features: d.features, when: d.when ?? "مرن", notes: d.notes ?? "", status: "active", createdAt: s.requests.find((r) => r.id === id)?.createdAt ?? new Date().toISOString() };
      await submitRequest(req, !!d.editingId);
      await nav({ to: "/requests/new/success", search: { id, edited: d.editingId ? 1 : 0 } });
      resetDraft();
    } catch (error) { setErr(error instanceof Error ? error.message : "تعذّر إرسال الطلب"); }
    finally { inflight.current = false; setLoading(false); }
  };
  return (
    <MobileFrame>
      <TopBar backTo="/requests/new/specs" />
      <PageHead language={false} title="نظرة أخيرة على طلبك" sub="تأكد من التفاصيل وأرسله" />
      <Body className="pt-3">
        <Card><div className="flex justify-between"><h3 className="font-bold">نوع الطلب</h3><Edit to="/requests/new/type" /></div>
          <Row label="الغرض والنوع" value={d.type && d.purpose ? `${typeLabel(d.type)} ${purposeLabel(d.purpose)} • ${d.category ?? "سكني"}` : "—"} />
          {conditionApplies(d.type) && d.condition && <Row label="حالة العقار" value={conditionLabel(d.condition)} />}</Card>
        <Card><div className="flex justify-between"><h3 className="font-bold">الموقع</h3><Edit to="/requests/new/location" /></div>
          <Row label="المنطقة" value={[...new Set([d.region, d.city].filter(Boolean))].join(" • ") || "—"} />
          <Row label="الأحياء" value={d.allDistricts ? "كل الأحياء" : d.districts.join("، ") || "—"} /></Card>
        <Card><div className="flex justify-between"><h3 className="font-bold">السعر والمساحة</h3><Edit to="/requests/new/specs" /></div>
          <Row label="نطاق السعر" value={d.min && d.max ? range(d.min, d.max, d.purpose === "rent" ? "yearly" : "once") : "—"} />
          <Row label="المساحة" value={d.areaMin || d.areaMax ? `${d.areaMin ?? "—"} – ${d.areaMax ?? "—"} م²` : "—"} />
</Card>
        <p className="rounded-[22px] bg-gold-soft/60 p-3 text-sm">طلبك يوصل للمكاتب المعتمدة في منطقتك بس، ورقمك ما ينعطى لأحد بدون إذنك.</p>
        <label className="flex items-start gap-3 text-sm">
          <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-0.5 size-5 accent-[var(--primary)]" />
          <span>أوافق على إرسال طلبي للمكاتب المعتمدة المطابقة لنطاقه، وأن تتواصل معي على واتساب أو داخل التطبيق.</span>
        </label>
        {err && <p role="alert" className="rounded-[22px] bg-destructive-soft p-3 text-sm text-destructive">{err}</p>}
      </Body>
      <Footer><Btn loading={loading} onClick={submit}>{app.verified ? (d.editingId ? "حفظ التعديلات" : "إرسال الطلب") : "تحقق من جوالك للإرسال"}</Btn></Footer>
    </MobileFrame>
  );
}
