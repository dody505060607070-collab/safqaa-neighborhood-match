import { toast } from "sonner";
import { uploadAttachment } from "@/lib/cloud";
import { createFileRoute } from "@tanstack/react-router";
import { CloudUpload, X } from "lucide-react";
import { Chip, Field, TextArea } from "@/components/safqa/ui";
import { WizardShell } from "@/components/safqa/wizard";
import { FEATURES } from "@/lib/data";
import { seo } from "@/lib/seo";
import { setState, useApp } from "@/lib/store";

export const Route = createFileRoute("/requests/new/details")({ head: () => seo("تفاصيل إضافية", "المميزات المفضلة وموعد الانتقال."), component: Step });
function Step() {
  const { draft } = useApp();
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
      <label className="flex h-24 cursor-pointer flex-col items-center justify-center gap-1 rounded-[18px] border border-dashed bg-card text-sm"><CloudUpload className="size-6 text-gold" />إضافة مرفقات<span className="text-xs text-muted-foreground">صور، مستندات أو أي ملفات داعمة</span>
        <input type="file" multiple accept="image/*,application/pdf" className="hidden" onChange={async (e) => { const files = Array.from(e.target.files ?? []).filter((f) => f.size <= 10e6); const names: string[] = []; for (const f of files) { try { await uploadAttachment(f); names.push(f.name); } catch { toast.error("سجّل الدخول بحسابك لرفع المرفقات"); break; } } if (names.length) up({ attachments: [...(draft.attachments ?? []), ...names] }); }} /></label>
      {(draft.attachments ?? []).map((a) => <span key={a} className="inline-flex items-center gap-1 rounded-full bg-muted px-3 py-1 text-sm">{a}<button aria-label={`حذف ${a}`} onClick={() => up({ attachments: (draft.attachments ?? []).filter((x) => x !== a) })} className="grid size-8 place-items-center"><X className="size-4" /></button></span>)}
      <p className="text-xs text-muted-foreground">لا تكتب رقم جوالك هنا؛ رقمك لا يظهر للمكاتب إلا بموافقتك.</p>
    </WizardShell>
  );
}
