import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { CheckCircle2, FileUp } from "lucide-react";
import { useRef, useState } from "react";
import { RequireAuth } from "@/components/safqa/guards";
import { Body, Btn, Card, Footer, MobileFrame, Steps, TopBar } from "@/components/safqa/ui";
import { seo } from "@/lib/seo";
import { setState, uploadPrivateAttachment, useApp } from "@/lib/store";

export const Route = createFileRoute("/office/setup/documents")({ head: () => seo("مستندات التحقق", "ارفع رخصة فال للمكتب."), component: () => <RequireAuth role="office"><Docs /></RequireAuth> });
const DOCS = [["fal", "رخصة فال"]] as const;
function Uploader({ k, label }: { k: string; label: string }) {
  const { office } = useApp();
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const name = office.docs[k];
  const { cloudUser } = useApp();
  const pick = async (f: File) => {
    if (!cloudUser) return setErr('سجّل الدخول بحساب حقيقي لرفع المستندات');
    setErr(''); setBusy(true);
    try {
      const path = await uploadPrivateAttachment(f);
      setState(s => ({ office: { ...s.office, docs: { ...s.office.docs, [k]: path } } }));
    } catch (e) { setErr(e instanceof Error ? e.message : 'تعذّر رفع المستند'); }
    finally { setBusy(false); }
  };
  return (
    <Card>
      <div className="flex items-center gap-3">
        {name ? <CheckCircle2 className="size-6 text-success" /> : <FileUp className="size-6 text-gold" />}
        <div className="flex-1"><p className="font-semibold">{label}</p><p className="text-xs text-muted-foreground">{name?.split("/").pop() ?? "PDF أو صورة، حتى 10 ميجابايت"}</p></div>
        <Btn variant="outline" loading={busy} onClick={() => ref.current?.click()}>{name ? 'استبدال' : 'رفع'}</Btn>
      </div>
      {err && <p className="mt-2 text-sm text-destructive">{err}</p>}
      <input ref={ref} type="file" accept="application/pdf,image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) void pick(f); e.target.value = ""; }} />
    </Card>
  );
}
function Docs() {
  const { office } = useApp();
  const nav = useNavigate();
  const ready = DOCS.every(([k]) => office.docs[k]?.includes("/"));
  return (
    <MobileFrame>
      <TopBar title="مستندات التحقق" backTo="/office/setup/profile" /><Steps step={2} total={3} />
      <Body className="pt-4">
        <p className="text-sm text-muted-foreground">تطّلع إدارة صفقة وحدها على هذه المستندات، ولا تظهر في صفحة مكتبك العامة.</p>
        {DOCS.map(([k, l]) => <Uploader key={k} k={k} label={l} />)}
        <p className="rounded-[12px] border border-dashed border-gold p-3 text-xs text-accent-foreground">المستندات محفوظة بشكل خاص، ولا تظهر في ملف المكتب العام.</p>
      </Body>
      <Footer><Btn disabled={!ready} onClick={() => {
        // The authorised-person ID is no longer collected; drop any earlier upload reference.
        setState(s => { const { id: _drop, ...docs } = s.office.docs; return { office: { ...s.office, docs } }; });
        nav({ to: "/office/setup/coverage" });
      }}>متابعة</Btn></Footer>
    </MobileFrame>
  );
}
