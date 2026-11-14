import { createFileRoute } from "@tanstack/react-router";
import { CloudUpload, X } from "lucide-react";
import { Btn, Chip, Field, TextArea } from "@/components/safqa/ui";
import { WizardShell } from "@/components/safqa/wizard";
import { useCatalog } from "@/lib/data";
import { seo } from "@/lib/seo";
import { useRef, useState } from "react";
import { setState, uploadPrivateAttachment, useApp } from "@/lib/store";

export const Route = createFileRoute("/requests/new/details")({ head: () => seo("تفاصيل إضافية", "المميزات المفضلة وموعد الانتقال."), component: Step });
function Step() {
  const { features: FEATURES } = useCatalog();
  const { draft, cloudUser } = useApp();
  const picker = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false); const [error, setError] = useState("");
  const up = (p: Partial<typeof draft>) => setState((s) => ({ draft: { ...s.draft, ...p } }));
  return (
    <WizardShell step={4} title="تفاصيل إضافية" sub="أضف أي تفاصيل تساعدنا في فهم طلبك بشكل أفضل" back="/requests/new/specs" next="/requests/new/review" nextLabel="مراجعة الطلب">
      <Field label="عنوان الطلب" value={draft.title ?? ""} maxLength={60} onChange={(e) => up({ title: e.target.value })} placeholder="شقة عائلية بحي الريان" />
      <h3 className="font-semibold">المزايا المطلوبة</h3>
      <div className="flex flex-wrap gap-2">{FEATURES.map((f) => <Chip key={f} active={draft.features.includes(f)} onClick={() => up({ features: draft.features.includes(f) ? draft.features.filter((x) => x !== f) : [...draft.features, f] })}>{f}</Chip>)}</div>
      <h3 className="font-semibold">الوقت المتوقع للانتقال</h3>
      <div className="flex flex-wrap gap-2">{["فورًا", "خلال شهر", "خلال 3 أشهر", "مرن"].map((w) => <Chip key={w} active={draft.when === w} onClick={() => up({ when: w })}>{w}</Chip>)}</div>
      <TextArea label="وصف إضافي" maxLength={500} value={draft.notes ?? ""} onChange={(e) => up({ notes: e.target.value })} placeholder="مثال: قريب من مدارس، دور أول أو ثاني" />
      <h3 className="font-semibold">مرفقات <span className="text-sm font-normal text-muted-foreground">(اختياري)</span></h3>
      <input ref={picker} type="file" className="hidden" accept="image/jpeg,image/png,image/webp,application/pdf" onChange={async (e) => { const file = e.target.files?.[0]; e.target.value = ""; if (!file) return; setBusy(true); setError(""); try { const path = await uploadPrivateAttachment(file); setState((s) => ({ draft: { ...s.draft, attachments: [...(s.draft.attachments ?? []), path] } })); } catch(e) { setError(e instanceof Error ? e.message : "تعذّر رفع الملف"); } finally { setBusy(false); } }} />
      <Btn variant="outline" loading={busy} disabled={!cloudUser} onClick={() => picker.current?.click()}><CloudUpload className="size-5" />إرفاق صورة أو PDF</Btn>
      {!cloudUser && <p className="text-xs text-muted-foreground">سجّل الدخول بحساب حقيقي لرفع الملفات؛ لا تُرفع في الوضع التجريبي.</p>}
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {(draft.attachments ?? []).map((a) => <span key={a} className="inline-flex max-w-full items-center gap-1 rounded-lg bg-muted px-3 py-1 text-sm"><span className="min-w-0 break-all">{a.split("/").pop()?.replace(/^[\da-f-]{36}-/, "")}</span><Btn variant="ghost" aria-label="إزالة المرفق من الطلب" onClick={() => up({ attachments: (draft.attachments ?? []).filter((x) => x !== a) })} className="size-8 w-8 shrink-0 px-0"><X className="size-4" /></Btn></span>)}
      <p className="text-xs text-muted-foreground">لا تكتب رقم جوالك هنا؛ رقمك لا يظهر للمكاتب إلا بموافقتك.</p>
    </WizardShell>
  );
}
