import { createFileRoute } from "@tanstack/react-router";
import { Chip, TextArea } from "@/components/safqa/ui";
import { WizardShell } from "@/components/safqa/wizard";
import { FEATURES } from "@/lib/data";
import { seo } from "@/lib/seo";
import { setState, useApp } from "@/lib/store";

export const Route = createFileRoute("/requests/new/details")({ head: () => seo("تفاصيل إضافية", "المميزات المفضلة وموعد الانتقال."), component: Step });
function Step() {
  const { draft } = useApp();
  const up = (p: Partial<typeof draft>) => setState((s) => ({ draft: { ...s.draft, ...p } }));
  return (
    <WizardShell step={4} title="تفاصيل إضافية" sub="اختيارية وتساعد المكاتب على تقديم عروض أدق" back="/requests/new/specs" next="/requests/new/review">
      <h3 className="font-semibold">مميزات مفضلة</h3>
      <div className="flex flex-wrap gap-2">{FEATURES.map((f) => <Chip key={f} active={draft.features.includes(f)} onClick={() => up({ features: draft.features.includes(f) ? draft.features.filter((x) => x !== f) : [...draft.features, f] })}>{f}</Chip>)}</div>
      <h3 className="font-semibold">متى تحتاج العقار؟</h3>
      <div className="flex flex-wrap gap-2">{["فورًا", "خلال شهر", "خلال 3 أشهر", "مرن"].map((w) => <Chip key={w} active={draft.when === w} onClick={() => up({ when: w })}>{w}</Chip>)}</div>
      <TextArea label="وصف إضافي" maxLength={500} value={draft.notes ?? ""} onChange={(e) => up({ notes: e.target.value })} placeholder="مثال: قريب من مدارس، دور أول أو ثاني" />
      <p className="text-xs text-muted-foreground">لا تكتب رقم جوالك هنا؛ رقمك لا يظهر للمكاتب إلا بموافقتك.</p>
    </WizardShell>
  );
}
