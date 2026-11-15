import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { CreditCard } from "lucide-react";
import { Btn } from "./ui";
import { useApp, grantSubscription } from "@/lib/store";
import { grantPlan } from "@/lib/subscription-terms";
import { cn } from "@/lib/utils";

const input = "h-11 w-full rounded-full border bg-card px-4";
const FREE = [0, 7, 14, 30];
const PAID = [0, 30, 90, 180, 365];

/** Owner enters free days, paid days and amount paid; saving puts the office into subscriptions. */
export function SubscriptionGrant({ contractId, officeId, officeName, plans, onDone }: { contractId?: string | undefined; officeId?: string | undefined; officeName?: string | undefined; plans?: { id: string; name: string }[] | undefined; onDone?: (() => void) | undefined }) {
  const app = useApp();
  const qc = useQueryClient();
  const today = new Date().toISOString().slice(0, 10);
  const [office, setOffice] = useState(officeId ?? "");
  const [starts, setStarts] = useState(today);
  const [free, setFree] = useState("14");
  const [paid, setPaid] = useState("0");
  const [amount, setAmount] = useState("");
  const [plan, setPlan] = useState("");
  const [busy, setBusy] = useState(false);
  const g = grantPlan({ starts, free: Number(free || 0), paid: Number(paid || 0), amount: amount === "" ? null : Number(amount) });
  const save = async () => {
    if (!office) { toast.error("اختر المكتب أولًا"); return; }
    if ("error" in g) { toast.error(g.error); return; }
    setBusy(true);
    try {
      await grantSubscription({ contract: contractId ?? null, office, starts, free: Number(free || 0), paid: Number(paid || 0), amount: amount === "" ? null : Number(amount), plan: plan || null });
      toast.success("حُفظ وأُضيف إلى الاشتراكات");
      void qc.invalidateQueries();
      setFree("14"); setPaid("0"); setAmount("");
      onDone?.();
    } catch (e) { toast.error(e instanceof Error ? e.message : "تعذّر الحفظ"); } finally { setBusy(false); }
  };
  const chips = (vals: number[], v: string, set: (s: string) => void, label: string) => (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-1.5">{vals.map((n) => <button key={n} type="button" role="radio" aria-checked={Number(v || 0) === n} onClick={() => set(String(n))} className={cn("h-9 rounded-full border px-3 text-xs transition-colors", Number(v || 0) === n ? "border-primary bg-accent font-bold text-accent-foreground" : "text-muted-foreground hover:text-foreground")}>{n === 0 ? "بدون" : `${n} يوم`}</button>)}</div>
  );
  return (
    <div className="space-y-4 rounded-[26px] border border-gold/30 p-5">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <label className="space-y-1.5 text-sm">المكتب
          <select aria-label="المكتب" className={input} value={office} onChange={(e) => setOffice(e.target.value)}>
            <option value="">اختر المكتب</option>
            {officeId && !app.adminOffices.some((o) => o.user_id === officeId) && <option value={officeId}>{officeName ?? officeId}</option>}
            {app.adminOffices.map((o) => <option key={o.user_id} value={o.user_id}>{o.name} · {o.city}</option>)}
          </select>
        </label>
        <label className="space-y-1.5 text-sm">تاريخ البداية<input aria-label="تاريخ البداية" type="date" className={input} value={starts} onChange={(e) => setStarts(e.target.value)} /></label>
        <label className="space-y-1.5 text-sm">المبلغ المدفوع (ريال)<input aria-label="المبلغ المدفوع" inputMode="decimal" placeholder={Number(paid || 0) > 0 ? "مثال: 1500" : "لا يوجد دفع"} className={input} value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, "").slice(0, 10))} /></label>
        {plans && plans.length > 0 && <label className="space-y-1.5 text-sm">الباقة (اختياري)<select aria-label="الباقة" className={input} value={plan} onChange={(e) => setPlan(e.target.value)}><option value="">بدون باقة</option>{plans.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label>}
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2 text-sm"><p>أيام مجانية</p>{chips(FREE, free, setFree, "أيام مجانية")}<input aria-label="عدد الأيام المجانية" inputMode="numeric" className={input} value={free} onChange={(e) => setFree(e.target.value.replace(/\D/g, "").slice(0, 4))} /></div>
        <div className="space-y-2 text-sm"><p>أيام مدفوعة</p>{chips(PAID, paid, setPaid, "أيام مدفوعة")}<input aria-label="عدد الأيام المدفوعة" inputMode="numeric" className={input} value={paid} onChange={(e) => setPaid(e.target.value.replace(/\D/g, "").slice(0, 4))} /></div>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Btn disabled={busy} onClick={() => void save()} className="h-11 w-auto px-5"><CreditCard className="size-4" />حفظ وإضافة للاشتراكات</Btn>
        <p className="text-sm text-muted-foreground">{"error" in g ? g.error : <>المجموع <b className="text-foreground">{g.total} يوم</b> · حتى {g.lastDay}{g.source === "trial" ? " · مجاني" : amount ? ` · ${Number(amount).toLocaleString("en-US")} ريال` : ""}</>}</p>
      </div>
      <p className="text-xs text-muted-foreground">تسجيل يدوي من المالك لما تم الاتفاق عليه · لا يحصّل أي دفعة تلقائيًا</p>
    </div>
  );
}
