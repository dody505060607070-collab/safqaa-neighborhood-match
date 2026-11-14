import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { RequireAuth } from "@/components/safqa/guards";
import { Body, Btn, Choice, Footer, MobileFrame, TextArea, Toggle, TopBar } from "@/components/safqa/ui";
import { Flag } from "lucide-react";
import { seo } from "@/lib/seo";
import { createMarketReport, useApp, setState } from "@/lib/store";

export const Route = createFileRoute("/offers/$id/report")({ head: () => seo("بلاغ عن عرض", "أرسل بلاغًا للمراجعة."), component: () => <RequireAuth><Report /></RequireAuth> });
const REASONS = ["معلومات مضللة أو غير صحيحة", "العقار غير متاح", "سعر مختلف عن المعلن", "سلوك غير لائق", "أخرى"];
function Report() {
  const { id } = Route.useParams();
  const nav = useNavigate();
  const app = useApp();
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
      </Body>
      <Footer><Btn loading={loading} disabled={!reason} onClick={async () => { setLoading(true); try { if (!app.cloudUser) { setState(s=>({reports:[...s.reports,{id:`DEMO-${Date.now()}`,offerId:id,reason,at:new Date().toISOString()}]}));toast.info('بيانات تجريبية · لم يُرسل بلاغ حقيقي'); } else { await createMarketReport(id, `${reason}${details.trim()?'\n'+details.trim():''}`);toast.success('تم حفظ البلاغ للمراجعة'); } nav({to:'/offers/$id',params:{id}}); } catch(e) {toast.error(e instanceof Error?e.message:'تعذّر إرسال البلاغ');} finally {setLoading(false);} }}>إرسال البلاغ</Btn></Footer>
    </MobileFrame>
  );
}
