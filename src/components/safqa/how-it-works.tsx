import { BellRing, ClipboardList, PhoneCall } from "lucide-react";
import { useT } from "@/lib/prefs";
import { cn } from "@/lib/utils";

const STEPS = [
  { icon: ClipboardList, title: "قدّم طلبك", desc: "حدد المدينة والحي والميزانية في دقيقة" },
  { icon: BellRing, title: "يصل لمكاتب مدينتك", desc: "تنبيه فوري للمكاتب المعتمدة على واتساب وداخل التطبيق" },
  { icon: PhoneCall, title: "يتواصلون معك مباشرة", desc: "اختر الأنسب، ورقمك لا يظهر إلا بموافقتك" },
];

/** Three-step explanation of how a request reaches offices. */
export function HowItWorks({ className }: { className?: string }) {
  const t = useT();
  return (
    <section aria-labelledby="how-title" className={cn("rounded-[20px] border border-gold/30 bg-card p-4", className)}>
      <h2 id="how-title" className="mb-3 text-sm font-bold text-gold">{t("كيف تعمل صفقة؟")}</h2>
      <ol className="relative space-y-3">
        <span aria-hidden className="absolute bottom-6 start-[19px] top-6 w-px bg-gradient-to-b from-gold via-gold/40 to-transparent" />
        {STEPS.map((s, i) => (
          <li key={s.title} className="anim-fade-up relative flex items-start gap-3" style={{ animationDelay: `${150 + i * 160}ms` }}>
            <span className="relative z-10 grid size-10 shrink-0 place-items-center rounded-full border border-gold/50 bg-gold-soft text-gold">
              <s.icon className="size-5" strokeWidth={1.6} />
              <span className="absolute -end-1 -top-1 grid size-5 place-items-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">{i + 1}</span>
            </span>
            <span className="min-w-0 pt-0.5"><span className="block text-sm font-bold">{t(s.title)}</span><span className="block text-xs leading-relaxed text-muted-foreground">{t(s.desc)}</span></span>
          </li>
        ))}
      </ol>
    </section>
  );
}
