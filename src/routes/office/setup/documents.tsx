import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { CheckCircle2, FileUp, X } from "lucide-react";
import { useRef, useState } from "react";
import { RequireAuth } from "@/components/safqa/guards";
import { Body, Btn, Card, Footer, MobileFrame, Steps, TopBar } from "@/components/safqa/ui";
import { seo } from "@/lib/seo";
import { setState, useApp } from "@/lib/store";

export const Route = createFileRoute("/office/setup/documents")({ head: () => seo("مستندات التحقق", "ارفع السجل التجاري ورخصة فال."), component: () => <RequireAuth role="office"><Docs /></RequireAuth> });
const DOCS = [["cr", "السجل التجاري"], ["fal", "رخصة فال"], ["id", "هوية المفوّض"]] as const;
function Uploader({ k, label }: { k: string; label: string }) {
  const { office } = useApp();
  const ref = useRef<HTMLInputElement>(null);
  const [prog, setProg] = useState<number | null>(null);
  const [err, setErr] = useState("");
  const timer = useRef<ReturnType<typeof setInterval>>(undefined);
  const name = office.docs[k];
  const pick = (f: File) => {
    if (!/pdf|image/.test(f.type)) return setErr("الصيغ المسموحة PDF أو صورة");
    if (f.size > 10e6) return setErr("الحد الأقصى 10 ميجابايت");
    setErr(""); setProg(0);
    timer.current = setInterval(() => setProg((p) => { if (p === null) return null; if (p >= 100) { clearInterval(timer.current); setState((s) => ({ office: { ...s.office, docs: { ...s.office.docs, [k]: f.name } } })); return null; } return p + 20; }), 200);
  };
  return (
    <Card>
      <div className="flex items-center gap-3">
        {name ? <CheckCircle2 className="size-6 text-success" /> : <FileUp className="size-6 text-gold" />}
        <div className="flex-1"><p className="font-semibold">{label}</p><p className="text-xs text-muted-foreground">{name ?? "PDF أو صورة، حتى 10 ميجابايت"}</p></div>
        {prog === null ? <button onClick={() => ref.current?.click()} className="h-11 rounded-[12px] border px-4 text-sm font-semibold">{name ? "استبدال" : "رفع"}</button>
          : <button aria-label="إلغاء الرفع" onClick={() => { clearInterval(timer.current); setProg(null); }} className="grid size-11 place-items-center"><X className="size-5" /></button>}
      </div>
      {prog !== null && <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={prog}><div className="h-full bg-primary transition-all" style={{ width: `${prog}%` }} /></div>}
      {err && <p className="mt-2 text-sm text-destructive">{err}</p>}
      <input ref={ref} type="file" accept="application/pdf,image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) pick(f); e.target.value = ""; }} />
    </Card>
  );
}
function Docs() {
  const { office } = useApp();
  const nav = useNavigate();
  const ready = DOCS.every(([k]) => office.docs[k]);
  return (
    <MobileFrame>
      <TopBar title="مستندات التحقق" backTo="/office/setup/profile" /><Steps step={2} total={3} />
      <Body className="pt-4">
        <p className="text-sm text-muted-foreground">تطّلع إدارة صفقة وحدها على هذه المستندات، ولا تظهر في صفحة مكتبك العامة.</p>
        {DOCS.map(([k, l]) => <Uploader key={k} k={k} label={l} />)}
        <p className="rounded-[12px] border border-dashed border-gold p-3 text-xs text-accent-foreground">تخزين الملفات على الخادم غير مفعّل بعد؛ يُحفظ اسم الملف فقط في هذا الإصدار التجريبي.</p>
      </Body>
      <Footer><Btn disabled={!ready} onClick={() => nav({ to: "/office/setup/coverage" })}>متابعة</Btn></Footer>
    </MobileFrame>
  );
}
