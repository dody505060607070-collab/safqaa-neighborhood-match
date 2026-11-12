import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { RequireAuth } from "@/components/safqa/guards";
import { Body, Btn, Choice, Footer, MobileFrame, TextArea, Toggle, TopBar } from "@/components/safqa/ui";
import { Flag } from "lucide-react";
import { seo } from "@/lib/seo";
import { setState } from "@/lib/store";

export const Route = createFileRoute("/offers/$id/report")({ head: () => seo("بلاغ عن عرض", "أرسل بلاغًا للمراجعة."), component: () => <RequireAuth><Report /></RequireAuth> });
const REASONS = ["معلومات مضللة أو غير صحيحة", "العقار غير متاح", "سعر مختلف عن المعلن", "سلوك غير لائق", "أخرى"];
function Report() {
  const { id } = Route.useParams();
  const nav = useNavigate();
  const [reason, setReason] = useState("");
  const [details, setDetails] = useState("");
  const [block, setBlock] = useState(false);
  const [loading, setLoading] = useState(false);
  return (
    <MobileFrame>
      <TopBar title="بلاغ عن عرض" />
      <Body>
        <p className="text-sm text-muted-foreground">يراجع فريق صفقة البلاغات بسرية، ولن يعرف المكتب هويتك.</p>
        <div role="radiogroup" className="space-y-2">{REASONS.map((r) => <Choice key={r} active={reason === r} onClick={() => setReason(r)} title={r} icon={Flag} />)}</div>
        <TextArea label="تفاصيل إضافية" value={details} onChange={(e) => setDetails(e.target.value)} maxLength={1000} />
        <Toggle checked={block} onChange={setBlock} label="حظر هذا المكتب" desc="لن تصلك عروض أو رسائل منه" />
      </Body>
      <Footer><Btn loading={loading} disabled={!reason} onClick={() => { setLoading(true); setTimeout(() => { setState((s) => ({ reports: [...s.reports, { id: `RP-${Date.now() % 100000}`, offerId: id, reason, at: new Date().toISOString() }] })); toast.success("تم إرسال البلاغ للمراجعة"); nav({ to: "/offers/$id", params: { id } }); }, 500); }}>إرسال البلاغ</Btn></Footer>
    </MobileFrame>
  );
}
