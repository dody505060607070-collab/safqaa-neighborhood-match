import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Pencil } from "lucide-react";
import { useRef, useState } from "react";
import { Body, Btn, Card, Footer, MobileFrame, Row, Steps, TopBar } from "@/components/safqa/ui";
import { purposeLabel, typeLabel, type Req } from "@/lib/data";
import { range } from "@/lib/format";
import { seo } from "@/lib/seo";
import { getState, nextRequestId, resetDraft, setState, useApp } from "@/lib/store";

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
  const submit = () => {
    if (!complete) return setErr("الطلب غير مكتمل، أكمل الخطوات السابقة");
    if (!agree) return setErr("يلزم الموافقة على إرسال الطلب للمكاتب المطابقة");
    if (!app.verified) { setState(() => ({ afterAuth: "/requests/new/review" })); nav({ to: "/auth/phone" }); return; }
    if (inflight.current) return; // prevent duplicate submit
    inflight.current = true; setLoading(true);
    setTimeout(() => {
      const s = getState();
      const id = d.editingId ?? nextRequestId(s.requests);
      const req: Req = { id, purpose: d.purpose!, type: d.type!, region: d.region ?? "", city: d.city!, districts: d.allDistricts ? ["كل الأحياء"] : d.districts,
        min: d.min!, max: d.max!, period: d.purpose === "rent" ? "yearly" : "once", areaMin: d.areaMin ?? 0, areaMax: d.areaMax ?? 0, rooms: d.rooms ?? 3, baths: d.baths ?? 2,
        family: d.family ?? "عائلي", features: d.features, when: d.when ?? "مرن", notes: d.notes ?? "", status: "active", createdAt: new Date().toISOString() };
      setState((st) => ({ requests: d.editingId ? st.requests.map((r) => (r.id === id ? { ...r, ...req, createdAt: r.createdAt } : r)) : [req, ...st.requests] }));
      resetDraft();
      nav({ to: "/requests/new/success", search: { id, edited: d.editingId ? 1 : 0 } });
    }, 700);
  };
  return (
    <MobileFrame>
      <TopBar title="مراجعة الطلب" backTo="/requests/new/details" />
      <Steps step={5} />
      <Body className="pt-3">
        <Card><div className="flex justify-between"><h3 className="font-bold">نوع الطلب</h3><Edit to="/requests/new/type" /></div>
          <Row label="الغرض والنوع" value={d.type && d.purpose ? `${typeLabel(d.type)} ${purposeLabel(d.purpose)}` : "—"} /></Card>
        <Card><div className="flex justify-between"><h3 className="font-bold">الموقع</h3><Edit to="/requests/new/location" /></div>
          <Row label="المدينة" value={[d.region, d.city].filter(Boolean).join(" • ") || "—"} />
          <Row label="الأحياء" value={d.allDistricts ? "كل الأحياء" : d.districts.join("، ") || "—"} /></Card>
        <Card><div className="flex justify-between"><h3 className="font-bold">الميزانية والمواصفات</h3><Edit to="/requests/new/specs" /></div>
          <Row label="الميزانية" value={d.min && d.max ? range(d.min, d.max, d.purpose === "rent" ? "yearly" : "once") : "—"} />
          <Row label="المساحة" value={d.areaMin || d.areaMax ? `${d.areaMin ?? "—"} – ${d.areaMax ?? "—"} م²` : "—"} />
          <Row label="الغرف ودورات المياه" value={`${d.rooms ?? 3} غرف • ${d.baths ?? 2} دورات مياه`} />
          <Row label="نوع السكن" value={d.family ?? "عائلي"} /></Card>
        <Card><div className="flex justify-between"><h3 className="font-bold">تفاصيل إضافية</h3><Edit to="/requests/new/details" /></div>
          <Row label="المميزات" value={d.features.join("، ") || "—"} /><Row label="الموعد" value={d.when ?? "—"} />
          {d.notes && <p className="pt-2 text-sm text-muted-foreground">{d.notes}</p>}</Card>
        <label className="flex items-start gap-3 text-sm">
          <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-0.5 size-5 accent-[var(--primary)]" />
          <span>أوافق على إرسال طلبي للمكاتب المعتمدة المطابقة لنطاقه، دون إظهار رقم جوالي.</span>
        </label>
        {err && <p role="alert" className="rounded-[12px] bg-destructive-soft p-3 text-sm text-destructive">{err}</p>}
      </Body>
      <Footer><Btn loading={loading} onClick={submit}>{app.verified ? (d.editingId ? "حفظ التعديلات" : "إرسال الطلب") : "تحقق من جوالك للإرسال"}</Btn></Footer>
    </MobileFrame>
  );
}
